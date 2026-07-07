"""Workflow orchestrator (Phase 5).

Runs workflow instances node by node:

    create_instance ─→ pending
    advance ─→ running: analysis → decision → generation* → validation
                        → scoring → approval(package) → notification → wait
    wait node parks the instance as waiting_approval; the founder resumes it:
        approve ─→ completed        reject ─→ rejected
    cancel is allowed from any non-terminal state; any node failure marks the
    instance failed with the reason preserved.

Transaction model: every step transition commits (checkpointing) — a crash
resumes exactly at the current step via ``advance``. Generation steps
delegate to the Phase 4 :class:`ExecutionService`, which owns its own
transactions and all prompt logic; no prompt or execution state is duplicated
here.

Honesty invariant: the terminal state of every workflow is a founder decision
about *prepared content*. Nothing in this engine can publish to a store, and
no status, package or history event ever says otherwise.
"""

import logging
from datetime import datetime, timezone
from typing import Any, Callable, Optional, cast
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .. import models
from ..models.execution import ExecutionStatus
from ..models.workflow import (
    WorkflowHistory,
    WorkflowInstance,
    WorkflowNodeType,
    WorkflowStatus,
    WorkflowStep,
    WorkflowStepStatus,
    WorkflowTemplate,
)
from .execution_service import ExecutionService, ExecutionServiceError
from .workflow_registry import (
    WORKFLOW_REGISTRY,
    NodeSpec,
    WorkflowDefinition,
    WorkflowType,
    definition_from_json,
    is_valid_workflow_type,
)
from .workflow_validation import validate_output

logger = logging.getLogger(__name__)

_TERMINAL = {
    WorkflowStatus.completed,
    WorkflowStatus.rejected,
    WorkflowStatus.failed,
    WorkflowStatus.cancelled,
}


class WorkflowEngineError(Exception):
    """Domain error with a message safe to surface via the API."""


class WorkflowEngine:
    """All workflow use-cases behind one dependency-injectable service."""

    def __init__(self, db: Session):
        self.db = db
        self._runners: dict[WorkflowNodeType, Callable[..., dict[str, Any]]] = {
            WorkflowNodeType.analysis: self._run_analysis,
            WorkflowNodeType.generation: self._run_generation,
            WorkflowNodeType.validation: self._run_validation,
            WorkflowNodeType.scoring: self._run_scoring,
            WorkflowNodeType.decision: self._run_decision,
            WorkflowNodeType.approval: self._run_approval,
            WorkflowNodeType.notification: self._run_notification,
            WorkflowNodeType.wait: self._run_wait,
        }

    # -- template resolution ---------------------------------------------------

    def resolve_definition(self, workflow_type: WorkflowType) -> tuple[WorkflowDefinition, int]:
        """Effective definition: highest-version active DB template override
        if present, else the code registry default."""
        row = self.db.execute(
            select(WorkflowTemplate)
            .where(
                WorkflowTemplate.workflow_type == workflow_type.value,
                WorkflowTemplate.is_active.is_(True),
            )
            .order_by(WorkflowTemplate.version.desc())
            .limit(1)
        ).scalar_one_or_none()
        if row is not None:
            return (
                definition_from_json(
                    workflow_type, row.name, row.description or "",
                    dict(row.definition or {}), row.version,
                ),
                row.version,
            )
        definition = WORKFLOW_REGISTRY[workflow_type]
        return definition, definition.version

    # -- lifecycle ---------------------------------------------------------------

    def create_instance(
        self,
        *,
        app: models.App,
        user: models.User,
        workflow_type: str,
        inputs: Optional[dict[str, Any]] = None,
    ) -> WorkflowInstance:
        """Instantiate a workflow (steps materialized, nothing run yet)."""
        if not is_valid_workflow_type(workflow_type):
            raise WorkflowEngineError(f"Unknown workflow type: {workflow_type}")
        wtype = WorkflowType(workflow_type)
        definition, version = self.resolve_definition(wtype)

        instance = WorkflowInstance(
            app_id=app.id,
            user_id=user.id,
            workflow_type=wtype.value,
            template_version=version,
            status=WorkflowStatus.pending,
            context={"inputs": inputs or {}},
        )
        self.db.add(instance)
        self.db.flush()

        for index, node in enumerate(definition.nodes):
            self.db.add(
                WorkflowStep(
                    instance_id=instance.id,
                    step_index=index,
                    name=node.name,
                    node_type=node.node_type,
                    status=WorkflowStepStatus.pending,
                    input=node.config,
                )
            )
        self._record(instance, "created", {
            "workflow_type": wtype.value,
            "template_version": version,
            "steps": len(definition.nodes),
        })
        self.db.commit()
        self.db.refresh(instance)
        return instance

    def advance(self, instance: WorkflowInstance) -> WorkflowInstance:
        """Run nodes in order until the workflow parks (wait), fails, or ends.
        Each completed step commits, so progress is crash-safe."""
        if instance.status in _TERMINAL:
            raise WorkflowEngineError(
                f"Workflow is already {instance.status.value}"
            )
        if instance.status == WorkflowStatus.waiting_approval:
            raise WorkflowEngineError(
                "Workflow is waiting for a founder decision (approve/reject)"
            )

        if instance.status == WorkflowStatus.pending:
            instance.status = WorkflowStatus.running
            instance.started_at = datetime.now(timezone.utc)
            self._record(instance, "started", {})
            self.db.commit()

        for step in self._ordered_steps(instance):
            if step.status in (
                WorkflowStepStatus.succeeded,
                WorkflowStepStatus.skipped,
            ):
                continue
            parked = self._run_step(instance, step)
            if parked or instance.status in _TERMINAL:
                break

        self.db.refresh(instance)
        return instance

    def approve(self, instance: WorkflowInstance, note: Optional[str]) -> WorkflowInstance:
        """Founder approves the prepared package → workflow completed.

        Completion means "outputs approved and stored". Applying them to App
        Store Connect / Google Play remains a manual founder action — recorded
        as such in history so the audit trail never overstates what happened.
        """
        return self._decide(instance, approved=True, note=note)

    def reject(self, instance: WorkflowInstance, note: Optional[str]) -> WorkflowInstance:
        """Founder rejects the prepared package → workflow rejected."""
        return self._decide(instance, approved=False, note=note)

    def cancel(self, instance: WorkflowInstance) -> WorkflowInstance:
        if instance.status in _TERMINAL:
            raise WorkflowEngineError(
                f"Cannot cancel a workflow that is already {instance.status.value}"
            )
        instance.status = WorkflowStatus.cancelled
        instance.finished_at = datetime.now(timezone.utc)
        self._record(instance, "cancelled", {})
        self.db.commit()
        self.db.refresh(instance)
        return instance

    # -- step execution ------------------------------------------------------------

    def _ordered_steps(self, instance: WorkflowInstance) -> list[WorkflowStep]:
        return list(
            self.db.execute(
                select(WorkflowStep)
                .where(WorkflowStep.instance_id == instance.id)
                .order_by(WorkflowStep.step_index)
            ).scalars().all()
        )

    def _run_step(self, instance: WorkflowInstance, step: WorkflowStep) -> bool:
        """Execute one node. Returns True when the workflow parked (wait)."""
        step.status = WorkflowStepStatus.running
        step.started_at = datetime.now(timezone.utc)
        self._record(instance, "step_started",
                     {"step": step.name, "index": step.step_index})
        try:
            output = self._runners[step.node_type](instance, step)
        except WorkflowEngineError as exc:
            self._fail_step(instance, step, str(exc))
            return False
        except Exception as exc:  # unexpected — still a clean failure
            logger.exception("workflow step crashed: %s", step.name)
            self._fail_step(instance, step, f"internal error: {exc}")
            return False

        if step.status == WorkflowStepStatus.running:  # runner didn't park/skip
            step.status = WorkflowStepStatus.succeeded
        step.output = output
        step.completed_at = datetime.now(timezone.utc)
        parked = step.status == WorkflowStepStatus.waiting
        self._record(
            instance,
            "step_waiting" if parked else "step_completed",
            {"step": step.name, "index": step.step_index,
             "status": step.status.value},
        )
        self.db.commit()
        return parked

    def _fail_step(self, instance: WorkflowInstance, step: WorkflowStep,
                   reason: str) -> None:
        step.status = WorkflowStepStatus.failed
        step.error = reason
        step.completed_at = datetime.now(timezone.utc)
        instance.status = WorkflowStatus.failed
        instance.failure_reason = f"{step.name}: {reason}"
        instance.finished_at = datetime.now(timezone.utc)
        self._record(instance, "step_failed",
                     {"step": step.name, "reason": reason})
        self.db.commit()

    # -- node runners ------------------------------------------------------------
    # Each returns the step output dict. Runners may set step.status to
    # waiting (park) or skipped; anything else resolves to succeeded.

    def _run_analysis(self, instance: WorkflowInstance,
                      step: WorkflowStep) -> dict[str, Any]:
        """Read existing workspace intelligence — no AI call, just the data
        FounderOS already holds."""
        from .growth_engine import GrowthEngine

        app_id = cast(UUID, instance.app_id)
        intelligence = GrowthEngine(self.db).build_prompt_intelligence(app_id) or ""
        priorities = self.db.execute(
            select(models.GrowthPriority)
            .where(
                models.GrowthPriority.app_id == app_id,
                models.GrowthPriority.status == models.GrowthPriorityStatus.active,
            )
            .order_by(models.GrowthPriority.priority_rank)
        ).scalars().all()

        summary = {
            "intelligence_available": bool(intelligence),
            "active_priorities": [
                {"rank": p.priority_rank, "category": p.category,
                 "reason": p.reason}
                for p in priorities
            ],
        }
        instance.context = {**instance.context, "analysis": summary}
        return summary

    def _run_decision(self, instance: WorkflowInstance,
                      step: WorkflowStep) -> dict[str, Any]:
        """Select which generation nodes to run, driven by active growth
        priorities. Falls back to all defined targets when priorities don't
        indicate a subset — the rationale is always recorded."""
        app = self.db.get(models.App, instance.app_id)
        if app is None:  # pragma: no cover - FK guarantees existence
            raise WorkflowEngineError("App not found")

        defined = [
            s.input.get("execution_type")
            for s in self._ordered_steps(instance)
            if s.node_type == WorkflowNodeType.generation
        ]
        candidates = ExecutionService(self.db).suggest_candidates(app)
        suggested = {c["execution_type"] for c in candidates}
        selected = [t for t in defined if t in suggested]

        if selected:
            rationale = "narrowed to targets suggested by active growth priorities"
            for s in self._ordered_steps(instance):
                if (
                    s.node_type == WorkflowNodeType.generation
                    and s.input.get("execution_type") not in selected
                ):
                    s.status = WorkflowStepStatus.skipped
                    s.output = {"skipped_by": step.name}
                    s.completed_at = datetime.now(timezone.utc)
        else:
            selected = [t for t in defined if t]
            rationale = (
                "no active priority maps to the defined targets; "
                "running all targets defined by the workflow"
            )

        decision = {"selected": selected, "rationale": rationale,
                    "candidates_considered": len(candidates)}
        instance.context = {**instance.context, "decision": decision}
        return decision

    def _run_generation(self, instance: WorkflowInstance,
                        step: WorkflowStep) -> dict[str, Any]:
        """Create + run one execution task through the Phase 4 engine and
        link it. All prompt logic lives in the execution registry."""
        execution_type = str(step.input.get("execution_type") or "")
        app = self.db.get(models.App, instance.app_id)
        user = self.db.get(models.User, instance.user_id)
        if app is None or user is None:  # pragma: no cover - FK guaranteed
            raise WorkflowEngineError("App or user not found")

        service = ExecutionService(self.db)
        inputs = dict(instance.context.get("inputs", {}))
        try:
            task = service.create_task(
                app=app,
                user=user,
                execution_type=execution_type,
                priority=70,
                input_context=inputs,
                metadata={
                    "workflow_instance_id": str(instance.id),
                    "workflow_step_id": str(step.id),
                },
                generated_by="workflow",
            )
            task = service.run_task(cast(UUID, task.id))
        except ExecutionServiceError as exc:
            raise WorkflowEngineError(str(exc))

        step.execution_task_id = task.id
        if task.status != ExecutionStatus.succeeded:
            raise WorkflowEngineError(
                f"execution task failed: {task.failure_reason or 'unknown'}"
            )

        result = task.results[-1] if task.results else None
        return {
            "execution_type": execution_type,
            "execution_task_id": str(task.id),
            "output": result.output if result else None,
        }

    def _run_validation(self, instance: WorkflowInstance,
                        step: WorkflowStep) -> dict[str, Any]:
        """Gate: every generated output must pass deterministic validation.
        A single invalid output fails the workflow here — invalid AI content
        never reaches the approval package."""
        reports = []
        for s in self._ordered_steps(instance):
            if (
                s.node_type == WorkflowNodeType.generation
                and s.status == WorkflowStepStatus.succeeded
                and s.output is not None
            ):
                reports.append(
                    validate_output(
                        str(s.output.get("execution_type")),
                        s.output.get("output"),
                    )
                )
        if not reports:
            raise WorkflowEngineError("nothing to validate: no generated outputs")

        invalid = [r for r in reports if not r.valid]
        output = {"reports": [r.as_dict() for r in reports],
                  "checked": len(reports), "invalid": len(invalid)}
        if invalid:
            issues = "; ".join(
                f"{r.execution_type}: {', '.join(r.issues)}" for r in invalid
            )
            step.output = output  # keep the report even on failure
            raise WorkflowEngineError(f"validation failed — {issues}")
        return output

    def _run_scoring(self, instance: WorkflowInstance,
                     step: WorkflowStep) -> dict[str, Any]:
        """Deterministic readiness score: share of defined targets that were
        generated and validated (skipped targets excluded)."""
        steps = self._ordered_steps(instance)
        gen = [s for s in steps if s.node_type == WorkflowNodeType.generation]
        ran = [s for s in gen if s.status == WorkflowStepStatus.succeeded]
        skipped = [s for s in gen if s.status == WorkflowStepStatus.skipped]
        score = int(100 * len(ran) / max(1, len(gen) - len(skipped)))
        return {"score": score, "generated": len(ran),
                "skipped": len(skipped), "defined": len(gen)}

    def _run_approval(self, instance: WorkflowInstance,
                      step: WorkflowStep) -> dict[str, Any]:
        """Assemble the founder-facing approval package from earlier step
        outputs. Explicitly states that nothing has been applied anywhere."""
        steps = self._ordered_steps(instance)

        def find(node_type: WorkflowNodeType) -> Optional[dict[str, Any]]:
            for s in steps:
                if s.node_type == node_type and s.output is not None:
                    return dict(s.output)
            return None

        generated = [
            dict(s.output)
            for s in steps
            if s.node_type == WorkflowNodeType.generation
            and s.status == WorkflowStepStatus.succeeded
            and s.output is not None
        ]
        package: dict[str, Any] = {
            "workflow_type": instance.workflow_type,
            "app_id": str(instance.app_id),
            "generated": generated,
            "validation": find(WorkflowNodeType.validation),
            "score": find(WorkflowNodeType.scoring),
            "decision_basis": instance.context.get("decision"),
            "disclaimer": (
                "Nothing has been published or changed in any store. "
                "Approving marks these outputs as reviewed and ready; applying "
                "them in App Store Connect / Google Play Console is a manual "
                "founder action."
            ),
        }
        instance.approval_package = package
        return {"package_ready": True, "generated_count": len(generated)}

    def _run_notification(self, instance: WorkflowInstance,
                          step: WorkflowStep) -> dict[str, Any]:
        """Record that the founder should review — an in-app history event.
        FounderOS has no email/push channel, so none is claimed."""
        self._record(instance, "founder_notified",
                     {"channel": "in_app_history",
                      "message": "Approval package ready for review"})
        return {"channel": "in_app_history", "delivered": "recorded_in_history"}

    def _run_wait(self, instance: WorkflowInstance,
                  step: WorkflowStep) -> dict[str, Any]:
        """Park the workflow for the founder's decision."""
        step.status = WorkflowStepStatus.waiting
        instance.status = WorkflowStatus.waiting_approval
        return {"waiting_for": "founder decision",
                "resumes_via": ["approve", "reject"]}

    # -- internals ---------------------------------------------------------------

    def _decide(self, instance: WorkflowInstance, *, approved: bool,
                note: Optional[str]) -> WorkflowInstance:
        if instance.status != WorkflowStatus.waiting_approval:
            raise WorkflowEngineError(
                "Workflow is not waiting for approval "
                f"(status: {instance.status.value})"
            )
        wait_step = next(
            (s for s in self._ordered_steps(instance)
             if s.status == WorkflowStepStatus.waiting),
            None,
        )
        if wait_step is not None:
            wait_step.status = WorkflowStepStatus.succeeded
            wait_step.completed_at = datetime.now(timezone.utc)
            wait_step.output = {
                **(wait_step.output or {}),
                "decision": "approved" if approved else "rejected",
            }

        instance.status = (
            WorkflowStatus.completed if approved else WorkflowStatus.rejected
        )
        instance.decision_note = note
        instance.decided_at = datetime.now(timezone.utc)
        instance.finished_at = datetime.now(timezone.utc)
        self._record(
            instance,
            "approved" if approved else "rejected",
            {
                "note": note or "",
                "effect": (
                    "outputs marked reviewed and ready; store changes remain "
                    "a manual founder action" if approved
                    else "outputs discarded from the approval flow"
                ),
            },
        )
        self.db.commit()
        self.db.refresh(instance)
        return instance

    def _record(self, instance: WorkflowInstance, event: str,
                detail: dict[str, Any]) -> None:
        """Append one history row inside the current transaction."""
        self.db.add(
            WorkflowHistory(instance_id=instance.id, event=event, detail=detail)
        )


class WorkflowQueryService:
    """Read side: listings, details, progress — consumed by the API and the
    future UI, kept apart from the write path."""

    def __init__(self, db: Session):
        self.db = db

    def list_for_app(self, app_id: UUID, limit: int = 50) -> list[WorkflowInstance]:
        return list(
            self.db.execute(
                select(WorkflowInstance)
                .where(WorkflowInstance.app_id == app_id)
                .order_by(WorkflowInstance.created_at.desc())
                .limit(limit)
            ).scalars().all()
        )

    def get_owned(self, instance_id: UUID, user_id: UUID) -> Optional[WorkflowInstance]:
        return self.db.execute(
            select(WorkflowInstance)
            .options(selectinload(WorkflowInstance.steps))
            .where(
                WorkflowInstance.id == instance_id,
                WorkflowInstance.user_id == user_id,
            )
        ).scalar_one_or_none()

    def history(self, instance_id: UUID) -> list[WorkflowHistory]:
        return list(
            self.db.execute(
                select(WorkflowHistory)
                .where(WorkflowHistory.instance_id == instance_id)
                .order_by(WorkflowHistory.created_at)
            ).scalars().all()
        )

    def progress(self, instance: WorkflowInstance) -> dict[str, Any]:
        steps = list(instance.steps)
        done = [s for s in steps if s.status in
                (WorkflowStepStatus.succeeded, WorkflowStepStatus.skipped)]
        current = next(
            (s for s in steps if s.status in
             (WorkflowStepStatus.running, WorkflowStepStatus.waiting,
              WorkflowStepStatus.pending, WorkflowStepStatus.failed)),
            None,
        )
        return {
            "status": instance.status.value,
            "steps_total": len(steps),
            "steps_done": len(done),
            "percent": int(100 * len(done) / max(1, len(steps))),
            "current_step": current.name if current else None,
            "current_step_status": current.status.value if current else None,
        }
