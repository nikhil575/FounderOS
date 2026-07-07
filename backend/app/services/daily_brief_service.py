"""Daily Brief Engine — one per-day digest of everything that matters.

The read path is lazy: a brief is served from cache while it is fresh, and
regenerated when it has expired (next UTC midnight) or a newer analysis has
landed since it was created.

Generation reuses the whole intelligence stack (no duplicated logic):

- SummaryService gathers the snapshot and decides health + impact,
- RecommendationEngine selects quick wins and the watchlist,
- GrowthEngine's compact prompt block feeds ONE Gemini call that only
  phrases language (headline, executive summary, recommended focus) —
  with a deterministic template fallback so the brief always generates.
"""

import json
import logging
from datetime import datetime, time, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple
from uuid import UUID

from sqlalchemy.orm import Session

from .. import models
from ..models import DailyBriefStatus
from .gemini_service import gemini_service
from .growth_engine import GrowthEngine
from .recommendation_engine import RecommendationEngine
from .summary_service import BriefSnapshot, SummaryService

logger = logging.getLogger(__name__)

_STATUS_DISPLAY: Dict[DailyBriefStatus, str] = {
    DailyBriefStatus.healthy: "Healthy",
    DailyBriefStatus.needs_attention: "Needs Attention",
    DailyBriefStatus.critical: "Critical",
}

_SUMMARY_KEYS = ("what_happened", "what_changed", "do_first", "why_it_matters", "if_ignored")

_NARRATION_PROMPT = """
You are FounderOS, an AI growth teammate writing today's brief for a founder.
The backend has already decided every status, rank and number below — do NOT
change them. Your only job is language.

{intelligence_block}

TODAY'S DETERMINISTIC BRIEF DATA:
{skeleton}

Respond with ONLY a valid JSON object, no markdown:
{{
  "headline": "<one punchy sentence (max 90 chars) naming today's biggest opportunity>",
  "executive_summary": {{
    "what_happened": "<one sentence>",
    "what_changed": "<one sentence>",
    "do_first": "<one sentence naming the single first action>",
    "why_it_matters": "<one sentence>",
    "if_ignored": "<one sentence on the risk of doing nothing>"
  }},
  "recommended_focus": "<one sentence: the single area to focus on today>"
}}
"""


class DailyBriefService:
    def __init__(self, db: Session):
        self.db = db
        self.summary = SummaryService(db)

    # ------------------------------------------------------------------
    # Read path
    # ------------------------------------------------------------------

    async def get_or_generate(self, app_id: UUID) -> Tuple[models.DailyBrief, bool]:
        """Return (brief, was_cached). Regenerates only when needed."""
        cached = self._valid_cached_brief(app_id)
        if cached is not None:
            return cached, True
        return await self._generate(app_id), False

    def _valid_cached_brief(self, app_id: UUID) -> Optional[models.DailyBrief]:
        """Latest brief that is neither expired nor invalidated by a newer
        analysis. Old briefs are never deleted — history is preserved."""
        now = datetime.now(timezone.utc)
        brief = (
            self.db.query(models.DailyBrief)
            .filter(
                models.DailyBrief.app_id == app_id,
                models.DailyBrief.expires_at > now,
            )
            .order_by(models.DailyBrief.created_at.desc())
            .first()
        )
        if brief is None or brief.created_at is None:
            return None

        latest_analysis_at = (
            self.db.query(models.Analysis.created_at)
            .filter(models.Analysis.app_id == app_id)
            .order_by(models.Analysis.created_at.desc())
            .limit(1)
            .scalar()
        )
        if latest_analysis_at is not None and latest_analysis_at > brief.created_at:
            return None  # a newer analysis invalidates the brief
        return brief

    # ------------------------------------------------------------------
    # Generation
    # ------------------------------------------------------------------

    async def _generate(self, app_id: UUID) -> models.DailyBrief:
        snapshot = self.summary.build_snapshot(app_id)
        skeleton = self._build_skeleton(snapshot)
        narration = await self._narrate(app_id, skeleton)

        now = datetime.now(timezone.utc)
        expires_at = datetime.combine(
            now.date() + timedelta(days=1), time.min, tzinfo=timezone.utc
        )
        executive: Dict[str, str] = narration["executive_summary"]
        brief_json: Dict[str, Any] = {
            **skeleton,
            "headline": narration["headline"],
            "executive_summary": executive,
            "recommended_focus": narration["recommended_focus"],
            "generated_at": now.isoformat(),
            "expires_at": expires_at.isoformat(),
        }

        brief = models.DailyBrief(
            app_id=app_id,
            headline=narration["headline"][:255],
            executive_summary=" ".join(executive[key] for key in _SUMMARY_KEYS),
            overall_status=DailyBriefStatus(skeleton["status_key"]),
            highest_priority=(
                skeleton["highest_priority"]["title"]
                if skeleton["highest_priority"]
                else None
            ),
            estimated_growth_impact=skeleton["estimated_growth"],
            recommended_focus=narration["recommended_focus"],
            brief_json=brief_json,
            expires_at=expires_at,
        )
        try:
            self.db.add(brief)
            self.db.commit()
        except Exception:
            self.db.rollback()
            logger.exception("Daily brief generation failed for app %s", app_id)
            raise
        self.db.refresh(brief)
        logger.info(
            "Daily brief generated for app %s: status=%s, %d quick wins",
            app_id,
            skeleton["status"],
            len(skeleton["quick_wins"]),
        )
        return brief

    def _build_skeleton(self, snapshot: BriefSnapshot) -> Dict[str, Any]:
        """Every decision the brief contains, computed deterministically."""
        status = self.summary.health_status(snapshot)
        top_priorities: List[Dict[str, Any]] = [
            {
                "rank": priority.priority_rank,
                "title": (
                    priority.action_plan.title
                    if priority.action_plan is not None
                    else (priority.category or "General focus")
                ),
                "score": priority.priority_score,
                "category": priority.category,
                "reason": priority.reason,
            }
            for priority in snapshot.top_priorities
        ]
        return {
            "status": _STATUS_DISPLAY[status],
            "status_key": status.value,
            "score": {
                "overall": snapshot.overall_score,
                "delta": snapshot.score_delta,
            },
            "highest_priority": top_priorities[0] if top_priorities else None,
            "top_priorities": top_priorities,
            "quick_wins": RecommendationEngine.quick_wins(snapshot),
            "watchlist": RecommendationEngine.watchlist(snapshot),
            "estimated_growth": self.summary.estimated_growth_impact(snapshot),
            "recent_activity": {
                "analyses_last_7_days": len(snapshot.recent_analyses),
                "events_last_7_days": len(snapshot.recent_events),
                "open_action_plans": len(snapshot.open_plans),
            },
        }

    async def _narrate(self, app_id: UUID, skeleton: Dict[str, Any]) -> Dict[str, Any]:
        """One AI pass for language only; deterministic fallback otherwise."""
        intelligence = GrowthEngine(self.db).build_prompt_intelligence(app_id)
        prompt = _NARRATION_PROMPT.format(
            intelligence_block=intelligence or "No prior knowledge about this app.",
            skeleton=json.dumps(skeleton, default=str),
        )
        narration = await gemini_service.generate_json(prompt)
        if self._is_valid_narration(narration):
            assert narration is not None  # for the type checker
            return narration

        logger.warning(
            "Daily brief narration unavailable for app %s — using template fallback",
            app_id,
        )
        return self._fallback_narration(skeleton)

    @staticmethod
    def _is_valid_narration(narration: Optional[Dict[str, Any]]) -> bool:
        if not isinstance(narration, dict):
            return False
        summary = narration.get("executive_summary")
        return (
            isinstance(narration.get("headline"), str)
            and bool(narration["headline"].strip())
            and isinstance(narration.get("recommended_focus"), str)
            and isinstance(summary, dict)
            and all(
                isinstance(summary.get(key), str) and summary[key].strip()
                for key in _SUMMARY_KEYS
            )
        )

    @staticmethod
    def _fallback_narration(skeleton: Dict[str, Any]) -> Dict[str, Any]:
        """Template narration built purely from the deterministic skeleton."""
        top = skeleton["highest_priority"]
        top_title = top["title"] if top else "keeping your growth momentum"
        activity = skeleton["recent_activity"]
        delta = skeleton["score"]["delta"]
        overall = skeleton["score"]["overall"]

        if delta is None:
            changed = "Not enough history yet to compare against a previous score."
        elif delta > 0:
            changed = f"Your growth score improved by {delta} points to {overall}."
        elif delta < 0:
            changed = f"Your growth score dropped by {abs(delta)} points to {overall}."
        else:
            changed = f"Your growth score held steady at {overall}."

        return {
            "headline": f"Your biggest opportunity today: {top_title}"[:90],
            "executive_summary": {
                "what_happened": (
                    f"{activity['analyses_last_7_days']} analysis run(s) and "
                    f"{activity['events_last_7_days']} growth event(s) were recorded "
                    f"in the last 7 days."
                ),
                "what_changed": changed,
                "do_first": f"Start with: {top_title}.",
                "why_it_matters": (
                    f"It is your top-ranked priority and addressing it is estimated "
                    f"to unlock {skeleton['estimated_growth']} growth."
                ),
                "if_ignored": (
                    f"Status is '{skeleton['status']}' — leaving the top priority "
                    f"unaddressed risks it deteriorating further."
                ),
            },
            "recommended_focus": f"Focus today on: {top_title}.",
        }
