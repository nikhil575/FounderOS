"""Turns structured AI recommendations into trackable action plans."""

import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID

from sqlalchemy.orm import Session

from .. import models
from ..models import ActionPlanStatus

logger = logging.getLogger(__name__)

_VALID_PRIORITIES = ("low", "medium", "high", "critical")
_VALID_EFFORTS = ("low", "medium", "high")
_MAX_PLANS_PER_RUN = 10

# Statuses that count as "open" — used both for the workspace view and for
# deduplication so the same recommendation is never created twice.
_OPEN_STATUSES = (ActionPlanStatus.pending, ActionPlanStatus.in_progress)


def _normalize_choice(value: Any, allowed: tuple, default: Optional[str]) -> Optional[str]:
    if isinstance(value, str) and value.strip().lower() in allowed:
        return value.strip().lower()
    return default


class ActionPlanService:
    def __init__(self, db: Session):
        self.db = db

    def create_from_tasks(
        self,
        app_id: UUID,
        tasks: List[Dict[str, Any]],
        generated_from: str,
    ) -> List[models.ActionPlan]:
        """Persist structured AI tasks as action plans (no commit here).

        Tasks without a title are skipped; tasks whose title matches an
        existing open or already-dismissed plan are skipped so repeated
        analyses don't spam duplicates or resurface rejected advice.
        """
        existing_titles = {
            title.strip().lower()
            for (title,) in self.db.query(models.ActionPlan.title)
            .filter(
                models.ActionPlan.app_id == app_id,
                models.ActionPlan.status.in_(
                    (*_OPEN_STATUSES, ActionPlanStatus.dismissed)
                ),
            )
            .all()
        }

        created: List[models.ActionPlan] = []
        for task in tasks[:_MAX_PLANS_PER_RUN]:
            if not isinstance(task, dict):
                continue
            title = task.get("title")
            if not isinstance(title, str) or not title.strip():
                continue
            title = title.strip()[:255]
            if title.lower() in existing_titles:
                continue
            existing_titles.add(title.lower())

            plan = models.ActionPlan(
                app_id=app_id,
                title=title,
                description=task.get("description") or None,
                category=(task.get("category") or None),
                priority=_normalize_choice(task.get("priority"), _VALID_PRIORITIES, "medium"),
                estimated_impact=(task.get("estimated_impact") or None),
                effort=_normalize_choice(task.get("effort"), _VALID_EFFORTS, None),
                status=ActionPlanStatus.pending,
                ai_reasoning=task.get("ai_reasoning") or task.get("reasoning") or None,
                generated_from=generated_from,
            )
            self.db.add(plan)
            created.append(plan)

        if created:
            self.db.flush()
        logger.info("Created %d action plans for app %s", len(created), app_id)
        return created

    def list_for_app(
        self, app_id: UUID, status: Optional[ActionPlanStatus] = None
    ) -> List[models.ActionPlan]:
        query = self.db.query(models.ActionPlan).filter(models.ActionPlan.app_id == app_id)
        if status is not None:
            query = query.filter(models.ActionPlan.status == status)
        return query.order_by(models.ActionPlan.created_at.desc()).all()

    def get(self, action_id: UUID) -> Optional[models.ActionPlan]:
        return (
            self.db.query(models.ActionPlan)
            .filter(models.ActionPlan.id == action_id)
            .first()
        )

    def update_status(
        self, plan: models.ActionPlan, status: ActionPlanStatus
    ) -> models.ActionPlan:
        """Transition a plan's status (no commit here)."""
        plan.status = status
        plan.completed_at = (
            datetime.now(timezone.utc) if status == ActionPlanStatus.completed else None
        )
        self.db.flush()
        return plan
