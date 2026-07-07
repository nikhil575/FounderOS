"""Execution history queries (Phase 4).

Read-only reporting over execution tasks/results/logs. Kept apart from the
orchestrator so the write path (execution_service) and the read path never
entangle — future UI dashboards consume only this module.
"""

from typing import Any, Optional
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from ..models.execution import (
    ExecutionLog,
    ExecutionResult,
    ExecutionStatus,
    ExecutionTask,
)


class ExecutionHistoryService:
    """Query facade for everything the execution engine has done."""

    def __init__(self, db: Session):
        self.db = db

    def list_tasks(
        self,
        *,
        user_id: UUID,
        app_id: Optional[UUID] = None,
        status: Optional[ExecutionStatus] = None,
        execution_type: Optional[str] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> list[ExecutionTask]:
        """Tasks for one user, newest first, with optional filters."""
        stmt = (
            select(ExecutionTask)
            .where(ExecutionTask.user_id == user_id)
            .order_by(ExecutionTask.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        if app_id is not None:
            stmt = stmt.where(ExecutionTask.app_id == app_id)
        if status is not None:
            stmt = stmt.where(ExecutionTask.status == status)
        if execution_type is not None:
            stmt = stmt.where(ExecutionTask.execution_type == execution_type)
        return list(self.db.execute(stmt).scalars().all())

    def get_task(self, task_id: UUID, user_id: UUID) -> Optional[ExecutionTask]:
        """One task with its results eagerly loaded, scoped to its owner."""
        return self.db.execute(
            select(ExecutionTask)
            .options(selectinload(ExecutionTask.results))
            .where(ExecutionTask.id == task_id, ExecutionTask.user_id == user_id)
        ).scalar_one_or_none()

    def latest_result(self, task_id: UUID) -> Optional[ExecutionResult]:
        """The most recent attempt's result for a task."""
        return self.db.execute(
            select(ExecutionResult)
            .where(ExecutionResult.task_id == task_id)
            .order_by(ExecutionResult.attempt.desc())
            .limit(1)
        ).scalar_one_or_none()

    def task_logs(self, task_id: UUID) -> list[ExecutionLog]:
        """Full append-only audit trail for a task, oldest first."""
        return list(
            self.db.execute(
                select(ExecutionLog)
                .where(ExecutionLog.task_id == task_id)
                .order_by(ExecutionLog.created_at.asc())
            ).scalars().all()
        )

    def app_history(self, app_id: UUID, limit: int = 100) -> dict[str, Any]:
        """History summary for one app: recent tasks plus aggregate counts by
        status and by execution type."""
        tasks = list(
            self.db.execute(
                select(ExecutionTask)
                .where(ExecutionTask.app_id == app_id)
                .order_by(ExecutionTask.created_at.desc())
                .limit(limit)
            ).scalars().all()
        )

        by_status = {
            status.value: count
            for status, count in self.db.execute(
                select(ExecutionTask.status, func.count())
                .where(ExecutionTask.app_id == app_id)
                .group_by(ExecutionTask.status)
            ).all()
        }
        by_type = {
            etype: count
            for etype, count in self.db.execute(
                select(ExecutionTask.execution_type, func.count())
                .where(ExecutionTask.app_id == app_id)
                .group_by(ExecutionTask.execution_type)
            ).all()
        }

        return {"tasks": tasks, "by_status": by_status, "by_type": by_type}
