"""Recommendation Engine — deterministic selection for the Daily Brief.

Chooses quick wins and the watchlist from intelligence the Growth Engine
already produced. No new scoring is invented here: quick wins reuse the
stored priority scores; watchlist items are recent non-urgent signals not
already covered by a top priority.
"""

import logging
from typing import Any, Dict, List, Optional
from uuid import UUID

from .. import models
from .insight_engine import match_themes
from .summary_service import BriefSnapshot

logger = logging.getLogger(__name__)

_QUICK_WIN_COUNT = 3
_WATCHLIST_CAP = 5

# Fallback ordering for plans that have no ranked priority yet
_PRIORITY_LABEL_ORDER = {"critical": 0, "high": 1, "medium": 2, "low": 3}
_EFFORT_ORDER = {"low": 0, None: 1, "medium": 2, "high": 3}


def _plan_score(plan: models.ActionPlan, snapshot: BriefSnapshot) -> float:
    """Stored priority score when the plan is ranked; label-based fallback."""
    for priority in snapshot.top_priorities:
        if priority.linked_action_plan == plan.id:
            return priority.priority_score
    # Unranked plans sort below ranked ones, ordered by their label
    return 30.0 - 5.0 * _PRIORITY_LABEL_ORDER.get(plan.priority or "medium", 2)


class RecommendationEngine:
    @staticmethod
    def quick_wins(snapshot: BriefSnapshot) -> List[Dict[str, Any]]:
        """The 3 highest-impact, lowest-effort open recommendations."""
        ranked = sorted(
            snapshot.open_plans,
            key=lambda plan: (
                _EFFORT_ORDER.get(plan.effort, 1),  # lowest effort first
                -_plan_score(plan, snapshot),  # then highest impact
            ),
        )
        return [
            {
                "title": plan.title,
                "category": plan.category,
                "effort": plan.effort or "medium",
                "priority": plan.priority,
                "estimated_impact": plan.estimated_impact,
                "action_plan_id": str(plan.id),
                "reason": plan.ai_reasoning,
            }
            for plan in ranked[:_QUICK_WIN_COUNT]
        ]

    @staticmethod
    def watchlist(snapshot: BriefSnapshot) -> List[Dict[str, Any]]:
        """Not-urgent-yet signals: warning events whose theme no top priority
        covers, plus trend/low-confidence insights worth keeping an eye on."""
        covered_themes = set()
        for priority in snapshot.top_priorities:
            plan = priority.action_plan
            text = plan.title if plan is not None else (priority.category or "")
            covered_themes.update(match_themes(text))
            if priority.category:
                covered_themes.add(priority.category.lower())

        items: List[Dict[str, Any]] = []
        seen_themes: set = set()
        seen_titles: set = set()
        for event in snapshot.recent_events:
            if event.severity != models.GrowthEventSeverity.warning:
                continue
            title_key = event.title.strip().lower()
            if title_key in seen_titles:
                continue
            themes = set(match_themes(event.title))
            uncovered = themes - covered_themes - seen_themes
            if not themes or uncovered:
                seen_themes.update(uncovered)
                seen_titles.add(title_key)
                items.append(
                    {
                        "type": "event",
                        "title": event.title,
                        "detail": f"{event.event_type} ({event.source})",
                        "observed_at": event.created_at.isoformat()
                        if event.created_at
                        else None,
                    }
                )
            if len(items) >= _WATCHLIST_CAP:
                return items

        for insight in snapshot.insights:
            if len(items) >= _WATCHLIST_CAP:
                break
            is_trend = insight.insight_type.startswith("score_trend.declining")
            is_emerging = insight.confidence < 0.6
            if is_trend or is_emerging:
                items.append(
                    {
                        "type": "insight",
                        "title": insight.summary,
                        "detail": f"{insight.insight_type} "
                        f"(confidence {insight.confidence:.0%})",
                        "observed_at": insight.last_confirmed.isoformat()
                        if insight.last_confirmed
                        else None,
                    }
                )
        return items[:_WATCHLIST_CAP]
