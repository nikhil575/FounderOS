"""Growth Engine — the central decision layer of FounderOS.

Every AI service produces facts; this engine decides what changed, what
matters, and what should happen next. Nothing is executed automatically yet
— this layer only builds intelligence that future automations act on.

For every completed Launch Analysis the engine produces, in ONE transaction:

1. Workspace memory update            (MemoryService, via WorkspaceService)
2. Action plans                       (ActionPlanService, via WorkspaceService)
3. Growth score snapshot (append-only)(GrowthScoreService, via WorkspaceService)
4. Growth events                      (EventEngine)
5. Recomputed priority list           (PriorityEngine — deterministic scoring)
6. Refreshed long-term insights       (InsightEngine — deterministic patterns)

Future producers (Review Intelligence, Competitor Intelligence, Store
Assets, Submission Copilot, Founder Advisor) plug in by adding their own
`process_*` entry point that emits events and reuses steps 4-6 unchanged.
"""

import logging
from typing import Any, Dict, List, Optional
from uuid import UUID

from sqlalchemy.orm import Session

from .. import models
from .event_engine import EventEngine
from .insight_engine import InsightEngine
from .memory_service import MemoryService
from .priority_engine import PriorityEngine
from .workspace_service import WorkspaceService

logger = logging.getLogger(__name__)

_PROMPT_TOP_PRIORITIES = 5
_PROMPT_LATEST_INSIGHTS = 5


class GrowthEngine:
    def __init__(self, db: Session):
        self.db = db
        self.workspace = WorkspaceService(db)
        self.events = EventEngine(db)
        self.priorities = PriorityEngine(db)
        self.insights = InsightEngine(db)

    # ------------------------------------------------------------------
    # Producers feed the engine here
    # ------------------------------------------------------------------

    async def process_launch_analysis(
        self,
        app_id: UUID,
        app_data: Dict[str, Any],
        analysis_result: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Ingest a completed Launch Analysis.

        The analysis only provides facts; every decision about importance
        happens here. Commits on success, rolls back and re-raises on
        failure so the caller decides whether that is fatal.
        """
        previous = self.workspace.scores.latest(app_id)
        previous_overall: Optional[int] = previous.overall_score if previous else None

        structured = await self.workspace.synthesize(app_id, app_data, analysis_result)
        try:
            memory, plans, snapshot = self.workspace.apply_structured_update(
                app_id, structured
            )
            events = self.events.emit_launch_analysis_events(
                app_id,
                analysis_result,
                new_overall_score=snapshot.overall_score,
                previous_overall_score=previous_overall,
                action_plans_created=len(plans),
            )
            priorities = self.priorities.recompute(app_id)
            insights = self.insights.refresh(app_id)
            self.db.commit()
        except Exception:
            self.db.rollback()
            logger.exception("Growth Engine run failed for app %s", app_id)
            raise

        summary = {
            "memory_id": str(memory.id),
            "action_plans_created": len(plans),
            "overall_score": snapshot.overall_score,
            "growth_score_id": str(snapshot.id),
            "events_recorded": len(events),
            "active_priorities": len(priorities),
            "insights_touched": len(insights),
        }
        logger.info("Growth Engine run complete for app %s: %s", app_id, summary)
        return summary

    # ------------------------------------------------------------------
    # Prompt memory: compact intelligence block for future AI prompts
    # ------------------------------------------------------------------

    def build_prompt_intelligence(self, app_id: UUID) -> Optional[str]:
        """Summarized memory + latest growth score + top priorities + latest
        insights — deliberately compact, never the full database."""
        sections: List[str] = []

        memory_block = MemoryService(self.db).build_prompt_context(app_id)
        if memory_block:
            sections.append(memory_block)

        top = self.priorities.top(app_id, limit=_PROMPT_TOP_PRIORITIES)
        if top:
            lines = ["CURRENT TOP PRIORITIES (backend-ranked, most important first):"]
            for priority in top:
                title = (
                    priority.action_plan.title
                    if priority.action_plan is not None
                    else (priority.category or "General")
                )
                lines.append(
                    f"{priority.priority_rank}. {title[:80]} "
                    f"(score {priority.priority_score:.0f})"
                )
            sections.append("\n".join(lines))

        insights = self.insights.latest(app_id, limit=_PROMPT_LATEST_INSIGHTS)
        if insights:
            lines = ["LONG-TERM INSIGHTS (patterns observed across analyses):"]
            lines.extend(
                f"- {insight.summary[:140]} (confidence {insight.confidence:.0%})"
                for insight in insights
            )
            sections.append("\n".join(lines))

        return "\n\n".join(sections) if sections else None
