"""Execution engine orchestrator (Phase 4).

Owns the task lifecycle and every transaction boundary:

    create_task ─→ pending ─→ enqueue ─→ queued ─→ run ─→ running
                                                     │
                                    succeeded ◄──────┴──────► failed ─→ retry ─→ queued
                                                                  │
    cancel (from pending/queued/failed) ─→ cancelled ◄────────────┘

Engines are resolved through :func:`execution_registry.get_engine` — the stub
today, Gemini in Phase 5 — so this module never changes when the real AI
arrives. Prompts are resolved template-first: an active row in
``execution_templates`` overrides the code registry.
"""

import logging
import time
from datetime import datetime, timezone
from typing import Any, Optional, cast
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models
from ..models.execution import (
    ExecutionLog,
    ExecutionResult,
    ExecutionStatus,
    ExecutionTask,
    ExecutionTemplate,
)
from .execution_queue import ExecutionQueue
from .execution_registry import (
    PRIORITY_CATEGORY_SUGGESTIONS,
    REGISTRY,
    EngineResult,
    ExecutionType,
    PreparedExecution,
    PromptTemplate,
    get_engine,
    is_valid_type,
)

logger = logging.getLogger(__name__)

#: Statuses a task may be cancelled from.
_CANCELLABLE = {ExecutionStatus.pending, ExecutionStatus.queued, ExecutionStatus.failed}


class ExecutionServiceError(Exception):
    """Domain error with a message safe to surface via the API."""


class ExecutionService:
    """All execution-task use-cases behind one dependency-injectable service."""

    def __init__(self, db: Session, queue: Optional[ExecutionQueue] = None):
        self.db = db
        self.queue = queue or ExecutionQueue(db)

    # -- template resolution -------------------------------------------------

    def resolve_template(self, execution_type: ExecutionType) -> tuple[PromptTemplate, int]:
        """Effective template for a type: the highest-version active DB
        override if one exists, else the code-registry default. Returns
        (template, version)."""
        row = self.db.execute(
            select(ExecutionTemplate)
            .where(
                ExecutionTemplate.execution_type == execution_type.value,
                ExecutionTemplate.is_active.is_(True),
            )
            .order_by(ExecutionTemplate.version.desc())
            .limit(1)
        ).scalar_one_or_none()

        if row is not None:
            return (
                PromptTemplate(
                    system_prompt=row.system_prompt,
                    user_prompt=row.user_prompt,
                    variables=dict(row.variables or {}),
                    expected_schema=dict(row.expected_schema or {}),
                    model_preference=row.model_preference,
                    version=row.version,
                ),
                row.version,
            )
        template = REGISTRY[execution_type]
        return template, template.version

    # -- context assembly ----------------------------------------------------

    def _build_context(self, app: models.App, supplied: dict[str, Any]) -> dict[str, Any]:
        """Merge caller-supplied variables over the standard app context.

        The intelligence digest reuses the Growth Engine's prompt intelligence
        when available so executions are grounded in workspace memory,
        priorities and insights — the same pipeline every analysis feeds.
        """
        intelligence = ""
        try:
            from .growth_engine import GrowthEngine

            # App is a legacy Column-style model, so `app.id` types as
            # Column[UUID] even though it's a plain UUID at runtime.
            app_id = cast(UUID, app.id)
            intelligence = GrowthEngine(self.db).build_prompt_intelligence(app_id) or ""
        except Exception:  # pragma: no cover - intelligence is best-effort
            logger.warning("prompt intelligence unavailable for app %s", app.id)

        base: dict[str, Any] = {
            "app_name": app.name,
            "category": "Uncategorized",
            "description": "",
            "intelligence": intelligence or "(no workspace intelligence yet)",
        }
        return {**base, **supplied}

    # -- lifecycle -----------------------------------------------------------

    def create_task(
        self,
        *,
        app: models.App,
        user: models.User,
        execution_type: str,
        priority: int = 50,
        input_context: Optional[dict[str, Any]] = None,
        metadata: Optional[dict[str, Any]] = None,
        generated_by: str = "user",
        auto_enqueue: bool = True,
    ) -> ExecutionTask:
        """Create (and by default queue) an execution task.

        Validates the type against the registry and that the merged context
        satisfies the template's variables — a task that would fail at
        prompt-render time is rejected here, before it ever queues.
        """
        if not is_valid_type(execution_type):
            raise ExecutionServiceError(f"Unknown execution type: {execution_type}")
        etype = ExecutionType(execution_type)

        template, version = self.resolve_template(etype)
        context = self._build_context(app, input_context or {})
        missing = template.required_variables() - context.keys()
        if missing:
            raise ExecutionServiceError(
                "input_context is missing required variables: "
                + ", ".join(sorted(missing))
            )

        task = ExecutionTask(
            app_id=app.id,
            user_id=user.id,
            execution_type=etype.value,
            priority=max(1, min(100, priority)),
            status=ExecutionStatus.pending,
            input_context=context,
            meta=metadata or {},
            generated_by=generated_by,
            template_version=version,
        )
        self.db.add(task)
        self.db.flush()  # assign id for logging
        self._log(task, "created", {"generated_by": generated_by,
                                    "template_version": version})

        if auto_enqueue:
            self.queue.enqueue(task)
            self._log(task, "queued", {"priority": task.priority})

        self.db.commit()
        self.db.refresh(task)
        return task

    def run_task(self, task_id: UUID) -> ExecutionTask:
        """Claim one queued task and execute a single attempt through the
        active engine. The claim + attempt + result write is one transaction:
        a crash rolls everything back to 'queued'."""
        task = self.queue.claim_task(task_id)
        if task is None:
            raise ExecutionServiceError(
                "Task is not in the queue (already running, finished, or cancelled)"
            )
        return self._execute_claimed(task)

    def run_next(self, app_id: Optional[UUID] = None) -> Optional[ExecutionTask]:
        """Claim and execute the highest-priority queued task, if any."""
        task = self.queue.claim_next(app_id)
        if task is None:
            return None
        return self._execute_claimed(task)

    def _execute_claimed(self, task: ExecutionTask) -> ExecutionTask:
        """Run one attempt for a task already marked running."""
        etype = ExecutionType(task.execution_type)
        template, _ = self.resolve_template(etype)

        task.started_at = datetime.now(timezone.utc)
        attempt = task.retry_count + 1
        self._log(task, "attempt_started", {"attempt": attempt,
                                            "engine": type(get_engine()).__name__})

        started = time.perf_counter()
        try:
            prepared = PreparedExecution(
                execution_type=etype,
                system_prompt=template.system_prompt,
                user_prompt=template.render(dict(task.input_context)),
                expected_schema=template.expected_schema,
                model_preference=template.model_preference,
            )
            result = get_engine().execute(prepared)
        except Exception as exc:  # engine or render blew up — a failed attempt
            logger.exception("execution attempt crashed for task %s", task.id)
            result = EngineResult(succeeded=False, error=str(exc))
        duration_ms = int((time.perf_counter() - started) * 1000)

        self.db.add(
            ExecutionResult(
                task_id=task.id,
                attempt=attempt,
                succeeded=result.succeeded,
                output=result.output,
                raw_output=result.raw_output,
                error=result.error,
                engine=result.engine,
                model_used=result.model_used,
                duration_ms=duration_ms,
            )
        )
        if result.usage:
            # Token/latency/cost metadata per attempt. Lives in the task's
            # metadata JSON because execution_results carries no metadata
            # column and the Phase 4 schema is frozen (additive-only rule).
            task.meta = {
                **task.meta,
                "usage": {**task.meta.get("usage", {}), str(attempt): result.usage},
            }

        task.finished_at = datetime.now(timezone.utc)
        task.duration_ms = duration_ms
        if result.succeeded:
            task.status = ExecutionStatus.succeeded
            task.failure_reason = None
            self._log(task, "attempt_succeeded", {"attempt": attempt,
                                                  "duration_ms": duration_ms})
        else:
            task.status = ExecutionStatus.failed
            task.failure_reason = result.error
            self._log(task, "attempt_failed",
                      {"attempt": attempt, "error": result.error or "unknown"},
                      level="error")

        self.db.commit()
        self.db.refresh(task)
        return task

    def retry_task(self, task: ExecutionTask) -> ExecutionTask:
        """Re-queue a failed task, consuming one retry."""
        if task.status != ExecutionStatus.failed:
            raise ExecutionServiceError("Only failed tasks can be retried")
        if task.retry_count >= task.max_retries:
            raise ExecutionServiceError(
                f"Retry limit reached ({task.max_retries})"
            )
        task.retry_count += 1
        task.failure_reason = None
        task.started_at = None
        task.finished_at = None
        self.queue.enqueue(task)
        self._log(task, "retried", {"retry_count": task.retry_count})
        self.db.commit()
        self.db.refresh(task)
        return task

    def cancel_task(self, task: ExecutionTask) -> ExecutionTask:
        """Cancel a task that hasn't produced a final successful result."""
        if task.status not in _CANCELLABLE:
            raise ExecutionServiceError(
                f"Cannot cancel a task in status '{task.status.value}'"
            )
        task.status = ExecutionStatus.cancelled
        task.finished_at = datetime.now(timezone.utc)
        self._log(task, "cancelled", {})
        self.db.commit()
        self.db.refresh(task)
        return task

    # -- candidates (priority engine → execution pipeline) --------------------

    def suggest_candidates(self, app: models.App) -> list[dict[str, Any]]:
        """Execution candidates derived from the app's active growth
        priorities — the bridge from the intelligence pipeline into the
        execution pipeline. Read-only: nothing is created until a caller
        POSTs one of these as a task."""
        priorities = self.db.execute(
            select(models.GrowthPriority)
            .where(
                models.GrowthPriority.app_id == app.id,
                models.GrowthPriority.status
                == models.GrowthPriorityStatus.active,
            )
            .order_by(models.GrowthPriority.priority_rank.asc())
        ).scalars().all()

        candidates: list[dict[str, Any]] = []
        seen: set[ExecutionType] = set()
        for prio in priorities:
            category = (prio.category or "").lower()
            for etype in PRIORITY_CATEGORY_SUGGESTIONS.get(category, []):
                if etype in seen:
                    continue
                seen.add(etype)
                candidates.append(
                    {
                        "execution_type": etype.value,
                        # Map rank 1..N onto queue priority: top rank = 90.
                        "suggested_priority": max(10, 90 - (prio.priority_rank - 1) * 10),
                        "source_priority_id": str(prio.id),
                        "source_priority_rank": prio.priority_rank,
                        "reason": prio.reason or f"Active growth priority: {category}",
                    }
                )
        return candidates

    # -- internals -------------------------------------------------------------

    def _log(self, task: ExecutionTask, event: str,
             detail: dict[str, Any], level: str = "info") -> None:
        """Append one audit row inside the current transaction."""
        self.db.add(
            ExecutionLog(task_id=task.id, level=level, event=event, detail=detail)
        )
