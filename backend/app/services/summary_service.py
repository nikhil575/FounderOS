"""Summary Service — assembles the intelligence snapshot for the Daily Brief.

Pulls everything the brief consumes (memory, score history, recent events,
top priorities, insights, open action plans, recent analyses) through the
existing Phase 1/2 services, and owns the deterministic classifications:
health status and estimated growth impact. AI never decides these — it only
phrases them.
"""

import logging
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from uuid import UUID

from sqlalchemy.orm import Session

from .. import models
from ..models import DailyBriefStatus, GrowthEventSeverity
from .action_plan_service import ActionPlanService
from .event_engine import EventEngine
from .growth_score_service import GrowthScoreService
from .insight_engine import InsightEngine
from .memory_service import MemoryService
from .priority_engine import PriorityEngine

logger = logging.getLogger(__name__)

_EVENT_WINDOW_DAYS = 7

# Health thresholds (deterministic)
_CRITICAL_SCORE_BELOW = 40
_ATTENTION_SCORE_BELOW = 65
_ATTENTION_WARNING_EVENTS = 3

# Growth-impact heuristic weights (deterministic, documented):
# a fraction of the score headroom (100 - overall), scaled by how much
# ranked, actionable work exists right now, capped to stay credible.
_IMPACT_HEADROOM_FRACTION = 0.35
_IMPACT_PER_PRIORITY = 0.04
_IMPACT_CAP_PERCENT = 25


@dataclass
class BriefSnapshot:
    """Everything the Daily Brief needs, gathered in one pass."""

    app_id: UUID
    memory: Optional[models.AppAIMemory]
    latest_score: Optional[models.GrowthScore]
    previous_score: Optional[models.GrowthScore]
    recent_events: List[models.GrowthEvent] = field(default_factory=list)
    top_priorities: List[models.GrowthPriority] = field(default_factory=list)
    insights: List[models.GrowthInsight] = field(default_factory=list)
    open_plans: List[models.ActionPlan] = field(default_factory=list)
    recent_analyses: List[models.Analysis] = field(default_factory=list)

    @property
    def overall_score(self) -> Optional[int]:
        return self.latest_score.overall_score if self.latest_score else None

    @property
    def score_delta(self) -> Optional[int]:
        if self.latest_score and self.previous_score:
            return self.latest_score.overall_score - self.previous_score.overall_score
        return None


class SummaryService:
    def __init__(self, db: Session):
        self.db = db

    def build_snapshot(self, app_id: UUID) -> BriefSnapshot:
        scores = GrowthScoreService(self.db).history(app_id, limit=2)
        open_plans = [
            plan
            for plan in ActionPlanService(self.db).list_for_app(app_id)
            if plan.status
            in (models.ActionPlanStatus.pending, models.ActionPlanStatus.in_progress)
        ]
        cutoff = datetime.now(timezone.utc) - timedelta(days=_EVENT_WINDOW_DAYS)
        recent_analyses = (
            self.db.query(models.Analysis)
            .filter(
                models.Analysis.app_id == app_id,
                models.Analysis.created_at >= cutoff,
            )
            .order_by(models.Analysis.created_at.desc())
            .limit(10)
            .all()
        )
        recent_events = [
            event
            for event in EventEngine(self.db).recent(app_id, limit=100)
            if event.created_at is not None and event.created_at >= cutoff
        ]

        return BriefSnapshot(
            app_id=app_id,
            memory=MemoryService(self.db).get_memory(app_id),
            latest_score=scores[0] if scores else None,
            previous_score=scores[1] if len(scores) > 1 else None,
            recent_events=recent_events,
            top_priorities=PriorityEngine(self.db).top(app_id),
            insights=InsightEngine(self.db).latest(app_id, limit=10),
            open_plans=open_plans,
            recent_analyses=recent_analyses,
        )

    # ------------------------------------------------------------------
    # Deterministic classifications
    # ------------------------------------------------------------------

    @staticmethod
    def health_status(snapshot: BriefSnapshot) -> DailyBriefStatus:
        """Backend-determined health. AI may explain it, never decide it."""
        overall = snapshot.overall_score
        has_critical_event = any(
            event.severity == GrowthEventSeverity.critical
            for event in snapshot.recent_events
        )
        if has_critical_event or (overall is not None and overall < _CRITICAL_SCORE_BELOW):
            return DailyBriefStatus.critical

        warning_count = sum(
            1
            for event in snapshot.recent_events
            if event.severity == GrowthEventSeverity.warning
        )
        declining = any(
            insight.insight_type.startswith("score_trend.declining")
            for insight in snapshot.insights
        )
        if (
            (overall is not None and overall < _ATTENTION_SCORE_BELOW)
            or warning_count >= _ATTENTION_WARNING_EVENTS
            or declining
        ):
            return DailyBriefStatus.needs_attention

        return DailyBriefStatus.healthy

    @staticmethod
    def estimated_growth_impact(snapshot: BriefSnapshot) -> str:
        """Deterministic potential-upside estimate, e.g. "+18%".

        Heuristic: a fraction of the score headroom, scaled up by how much
        ranked actionable work is on the table, capped at
        {cap}%.""".format(cap=_IMPACT_CAP_PERCENT)
        overall = snapshot.overall_score if snapshot.overall_score is not None else 50
        headroom = max(0, 100 - overall)
        work_scale = 1.0 + _IMPACT_PER_PRIORITY * (
            len(snapshot.top_priorities) + len(snapshot.open_plans)
        )
        percent = min(
            _IMPACT_CAP_PERCENT, round(headroom * _IMPACT_HEADROOM_FRACTION * work_scale)
        )
        return f"+{max(1, percent)}%"
