"""Priority Engine — decides WHAT matters MOST, deterministically.

Action plans describe work; priorities rank it. After every analysis the
engine rescopes the app's single evolving priority list from:

- the open action plans (base score from priority/effort), and
- recent warning/critical timeline events whose theme reinforces a plan.

The score is pure backend logic — AI may phrase reasoning elsewhere, but it
never decides these numbers. The list evolves in place: entries are updated,
resolved when their work closes, or superseded when they drop out of the
top ranks.
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional, Set
from uuid import UUID

from sqlalchemy.orm import Session

from .. import models
from ..models import ActionPlanStatus, GrowthEventSeverity, GrowthPriorityStatus
from .insight_engine import match_themes

logger = logging.getLogger(__name__)

_TOP_N = 5

_BASE_SCORE_BY_PRIORITY: Dict[str, float] = {
    "critical": 90.0,
    "high": 75.0,
    "medium": 55.0,
    "low": 35.0,
}
_EFFORT_ADJUSTMENT: Dict[str, float] = {"low": 8.0, "medium": 0.0, "high": -8.0}

_EVENT_BOOST_PER_MATCH = 5.0
_EVENT_BOOST_CAP = 15.0
_EVENT_LOOKBACK_DAYS = 14

_OPEN_PLAN_STATUSES = (ActionPlanStatus.pending, ActionPlanStatus.in_progress)


class PriorityEngine:
    def __init__(self, db: Session):
        self.db = db

    def recompute(self, app_id: UUID) -> List[models.GrowthPriority]:
        """Rebuild the app's active priority list (no commit here).

        Returns the active priorities, rank 1 first.
        """
        plans = (
            self.db.query(models.ActionPlan)
            .filter(
                models.ActionPlan.app_id == app_id,
                models.ActionPlan.status.in_(_OPEN_PLAN_STATUSES),
            )
            .all()
        )
        recent_signal_events = self._recent_signal_events(app_id)

        scored = sorted(
            (
                (self._score_plan(plan, recent_signal_events), plan)
                for plan in plans
            ),
            key=lambda pair: pair[0][0],
            reverse=True,
        )[:_TOP_N]

        existing = (
            self.db.query(models.GrowthPriority)
            .filter(
                models.GrowthPriority.app_id == app_id,
                models.GrowthPriority.status == GrowthPriorityStatus.active,
            )
            .all()
        )
        by_plan_id: Dict[Optional[UUID], models.GrowthPriority] = {
            priority.linked_action_plan: priority for priority in existing
        }

        now = datetime.now(timezone.utc)
        active: List[models.GrowthPriority] = []
        kept_plan_ids: Set[Optional[UUID]] = set()

        for rank, ((score, reason), plan) in enumerate(scored, start=1):
            priority = by_plan_id.get(plan.id)
            if priority is None:
                priority = models.GrowthPriority(
                    app_id=app_id,
                    linked_action_plan=plan.id,
                    status=GrowthPriorityStatus.active,
                    priority_rank=rank,
                    priority_score=score,
                )
                self.db.add(priority)
            priority.priority_rank = rank
            priority.priority_score = score
            priority.reason = reason
            priority.category = plan.category
            priority.updated_at = now
            kept_plan_ids.add(plan.id)
            active.append(priority)

        # Evolve the rest of the list instead of deleting history:
        # closed work -> resolved, still-open-but-outranked -> superseded.
        open_plan_ids = {plan.id for plan in plans}
        for priority in existing:
            if priority.linked_action_plan in kept_plan_ids:
                continue
            if priority.linked_action_plan in open_plan_ids:
                priority.status = GrowthPriorityStatus.superseded
            else:
                priority.status = GrowthPriorityStatus.resolved
            priority.updated_at = now

        self.db.flush()
        logger.info(
            "Priority list recomputed for app %s: %d active", app_id, len(active)
        )
        return active

    def top(self, app_id: UUID, limit: int = _TOP_N) -> List[models.GrowthPriority]:
        return (
            self.db.query(models.GrowthPriority)
            .filter(
                models.GrowthPriority.app_id == app_id,
                models.GrowthPriority.status == GrowthPriorityStatus.active,
            )
            .order_by(models.GrowthPriority.priority_rank.asc())
            .limit(limit)
            .all()
        )

    # ------------------------------------------------------------------

    def _recent_signal_events(self, app_id: UUID) -> List[models.GrowthEvent]:
        cutoff = datetime.now(timezone.utc) - timedelta(days=_EVENT_LOOKBACK_DAYS)
        return (
            self.db.query(models.GrowthEvent)
            .filter(
                models.GrowthEvent.app_id == app_id,
                models.GrowthEvent.created_at >= cutoff,
                models.GrowthEvent.severity.in_(
                    (GrowthEventSeverity.warning, GrowthEventSeverity.critical)
                ),
            )
            .all()
        )

    @staticmethod
    def _score_plan(
        plan: models.ActionPlan, signal_events: List[models.GrowthEvent]
    ) -> tuple:
        """Deterministic 0-100 score plus a human-readable reason."""
        reasons: List[str] = []

        base = _BASE_SCORE_BY_PRIORITY.get(plan.priority or "medium", 55.0)
        reasons.append(f"{plan.priority or 'medium'}-priority task (base {base:.0f})")

        effort_adj = _EFFORT_ADJUSTMENT.get(plan.effort or "", 0.0)
        if effort_adj:
            base += effort_adj
            direction = "quick win" if effort_adj > 0 else "high effort"
            reasons.append(f"{direction} ({effort_adj:+.0f})")

        plan_themes = set(match_themes(f"{plan.title} {plan.description or ''}"))
        if plan.category:
            plan_themes.add(plan.category.lower())
        matches = sum(
            1
            for event in signal_events
            if plan_themes & set(match_themes(event.title))
        )
        if matches:
            boost = min(_EVENT_BOOST_CAP, _EVENT_BOOST_PER_MATCH * matches)
            base += boost
            reasons.append(
                f"reinforced by {matches} recent warning/critical event(s) (+{boost:.0f})"
            )

        score = max(0.0, min(100.0, round(base, 1)))
        return (score, f"Score {score:.0f}: " + "; ".join(reasons) + ".")
