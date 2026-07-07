"""DB-backed execution queue (Phase 4).

The queue is the ``execution_tasks`` table itself — no broker, no extra
process. Claiming uses ``SELECT ... FOR UPDATE SKIP LOCKED`` so multiple
runners (Phase 5 background workers, manual API runs) can drain the queue
concurrently without double-claiming, and a crashed claimer's row lock simply
releases with its transaction.

Ordering contract: highest ``priority`` first, then oldest ``created_at``.
"""

import logging
from typing import Optional
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models.execution import ExecutionStatus, ExecutionTask

logger = logging.getLogger(__name__)


class ExecutionQueue:
    """Queue semantics over execution_tasks. All methods operate inside the
    caller's transaction; nothing here commits — the service layer owns
    transaction boundaries."""

    def __init__(self, db: Session):
        self.db = db

    def enqueue(self, task: ExecutionTask) -> ExecutionTask:
        """Move a pending task into the queue."""
        task.status = ExecutionStatus.queued
        self.db.add(task)
        return task

    def claim_next(self, app_id: Optional[UUID] = None) -> Optional[ExecutionTask]:
        """Atomically claim the highest-priority queued task (optionally
        scoped to one app) and mark it running. Returns None when the queue
        is empty. Safe under concurrency via SKIP LOCKED."""
        stmt = (
            select(ExecutionTask)
            .where(ExecutionTask.status == ExecutionStatus.queued)
            .order_by(ExecutionTask.priority.desc(), ExecutionTask.created_at.asc())
            .limit(1)
            .with_for_update(skip_locked=True)
        )
        if app_id is not None:
            stmt = stmt.where(ExecutionTask.app_id == app_id)

        task = self.db.execute(stmt).scalar_one_or_none()
        if task is not None:
            task.status = ExecutionStatus.running
        return task

    def claim_task(self, task_id: UUID) -> Optional[ExecutionTask]:
        """Claim one specific queued task by id (the API's explicit
        'run this task now' path). Returns None if it isn't claimable."""
        stmt = (
            select(ExecutionTask)
            .where(
                ExecutionTask.id == task_id,
                ExecutionTask.status == ExecutionStatus.queued,
            )
            .with_for_update(skip_locked=True)
        )
        task = self.db.execute(stmt).scalar_one_or_none()
        if task is not None:
            task.status = ExecutionStatus.running
        return task

    def depth(self, app_id: Optional[UUID] = None) -> int:
        """Number of tasks currently waiting in the queue."""
        stmt = select(ExecutionTask.id).where(
            ExecutionTask.status == ExecutionStatus.queued
        )
        if app_id is not None:
            stmt = stmt.where(ExecutionTask.app_id == app_id)
        return len(self.db.execute(stmt).scalars().all())
