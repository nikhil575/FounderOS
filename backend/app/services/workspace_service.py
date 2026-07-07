"""AI Growth Workspace orchestrator.

The workspace is the permanent intelligence layer for every app. After each
AI operation (currently Launch Analysis) this service:

1. converts the raw AI output into structured JSON ({memory, growth_score,
   tasks}) — via a dedicated Gemini pass, with a deterministic fallback so
   the pipeline still works when the AI is unavailable,
2. merges the result into the app's persistent AI memory,
3. creates structured action plans from the recommendations,
4. records an append-only growth score snapshot,

all inside a single database transaction.
"""

import json
import logging
from typing import Any, Dict, List, Optional
from uuid import UUID

from sqlalchemy.orm import Session

from .. import models
from ..models import ActionPlanStatus
from .action_plan_service import ActionPlanService
from .gemini_service import gemini_service
from .growth_score_service import GrowthScoreService
from .memory_service import MemoryService

logger = logging.getLogger(__name__)

_SYNTHESIS_PROMPT = """
You are the growth intelligence engine of FounderOS, an AI App Growth
Operating System. A launch-readiness analysis just completed for a mobile
app. Convert it into a structured workspace update.

{memory_block}

APP DATA:
{app_data}

LAUNCH ANALYSIS RESULT:
{analysis_result}

Respond with ONLY a valid JSON object, no markdown, in exactly this shape:
{{
  "memory": {{
    "app_summary": "<1-2 sentence summary of what the app is>",
    "target_audience": "<who the app is for>",
    "category": "<app category>",
    "positioning": "<how the app is positioned in its market>",
    "tone_of_voice": "<brand tone>",
    "competitors_summary": "<known competitive landscape, or empty string>",
    "strengths": ["<strength>", ...],
    "weaknesses": ["<weakness>", ...],
    "opportunities": ["<opportunity>", ...],
    "risks": ["<risk>", ...],
    "current_growth_stage": "<pre-launch|launch|early-traction|growth|mature>",
    "confidence_score": <0.0-1.0, how confident you are in this profile>
  }},
  "growth_score": {{
    "launch_score": <0-100>,
    "visibility_score": <0-100>,
    "conversion_score": <0-100>,
    "metadata_score": <0-100>,
    "reviews_score": <0-100>,
    "competition_score": <0-100>,
    "overall_score": <0-100>,
    "ai_summary": "<2-3 sentence executive summary of the app's growth state>"
  }},
  "tasks": [
    {{
      "title": "<short imperative task title>",
      "description": "<what to do and how>",
      "category": "<metadata|compliance|visibility|conversion|reviews|growth>",
      "priority": "<low|medium|high|critical>",
      "estimated_impact": "<expected impact in one sentence>",
      "effort": "<low|medium|high>",
      "ai_reasoning": "<why this task matters now>"
    }}
  ]
}}

Rules:
- Produce between 5 and 10 tasks, ordered by priority.
- Base everything strictly on the data provided; do not invent metrics.
- Respect the known context: never repeat work already completed or
  recommendations the founder dismissed.
"""


def _as_list_of_str(value: Any) -> List[str]:
    if not isinstance(value, list):
        return []
    return [item for item in value if isinstance(item, str) and item.strip()]


class WorkspaceService:
    def __init__(self, db: Session):
        self.db = db
        self.memory = MemoryService(db)
        self.actions = ActionPlanService(db)
        self.scores = GrowthScoreService(db)

    # ------------------------------------------------------------------
    # Ingestion: called after every AI analysis
    # ------------------------------------------------------------------

    async def process_launch_analysis(
        self,
        app_id: UUID,
        app_data: Dict[str, Any],
        analysis_result: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Feed a completed Launch Analysis into the workspace.

        Commits on success, rolls back on failure and re-raises so the
        caller can decide whether the failure is fatal.
        """
        structured = await self.synthesize(app_id, app_data, analysis_result)
        try:
            memory, plans, snapshot = self.apply_structured_update(app_id, structured)
            self.db.commit()
        except Exception:
            self.db.rollback()
            logger.exception("Workspace update failed for app %s", app_id)
            raise

        return {
            "memory_id": str(memory.id),
            "action_plans_created": len(plans),
            "overall_score": snapshot.overall_score,
            "growth_score_id": str(snapshot.id),
        }

    def apply_structured_update(
        self, app_id: UUID, structured: Dict[str, Any]
    ) -> tuple:
        """Apply a structured {memory, growth_score, tasks} payload to the
        workspace (no commit here — the caller owns the transaction).

        Returns (memory, created_plans, growth_snapshot).
        """
        memory = self.memory.merge_update(app_id, structured.get("memory") or {})
        plans = self.actions.create_from_tasks(
            app_id, structured.get("tasks") or [], generated_from="launch_analysis"
        )
        snapshot = self.scores.record_snapshot(
            app_id, structured.get("growth_score") or {}
        )
        logger.info(
            "Workspace updated for app %s: memory merged, %d plans, score %d",
            app_id,
            len(plans),
            snapshot.overall_score,
        )
        return memory, plans, snapshot

    async def synthesize(
        self,
        app_id: UUID,
        app_data: Dict[str, Any],
        analysis_result: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Convert raw analysis output into the structured workspace payload.

        Tries a dedicated Gemini structuring pass first (including the app's
        persistent memory so the AI builds on what it already knows); falls
        back to a deterministic derivation when the AI is unavailable or
        returns an unusable payload.
        """
        memory_context = self.memory.build_prompt_context(app_id)
        prompt = _SYNTHESIS_PROMPT.format(
            memory_block=memory_context or "No prior knowledge about this app yet.",
            app_data=json.dumps(app_data, default=str),
            analysis_result=json.dumps(analysis_result, default=str),
        )

        structured = await gemini_service.generate_json(prompt)
        if self._is_valid_payload(structured):
            return structured  # type: ignore[return-value]

        logger.warning(
            "AI synthesis unavailable/invalid for app %s — using deterministic fallback",
            app_id,
        )
        return self._fallback_payload(app_data, analysis_result)

    @staticmethod
    def _is_valid_payload(payload: Optional[Dict[str, Any]]) -> bool:
        return (
            isinstance(payload, dict)
            and isinstance(payload.get("memory"), dict)
            and isinstance(payload.get("growth_score"), dict)
            and isinstance(payload.get("tasks"), list)
            and any(
                isinstance(task, dict) and task.get("title")
                for task in payload["tasks"]
            )
        )

    @staticmethod
    def _fallback_payload(
        app_data: Dict[str, Any], analysis_result: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Derive a structured payload directly from the launch analysis."""
        issues = _as_list_of_str(
            analysis_result.get("issues_found") or analysis_result.get("issues")
        )
        recommendations = _as_list_of_str(analysis_result.get("recommendations"))
        risks = _as_list_of_str(analysis_result.get("compliance_risks"))
        opportunities = _as_list_of_str(
            analysis_result.get("optimization_opportunities")
        )
        launch_score = analysis_result.get("launch_score")
        if not isinstance(launch_score, (int, float)):
            launch_score = 50

        name = app_data.get("app_name") or "This app"
        description = app_data.get("description")
        memory: Dict[str, Any] = {
            "app_summary": f"{name}: {description}" if description else str(name),
            "category": app_data.get("category"),
            "weaknesses": issues[:15],
            "risks": risks[:15],
            "opportunities": opportunities[:15],
            "current_growth_stage": "pre-launch",
            # Low confidence: derived heuristically, not by the AI
            "confidence_score": 0.3,
        }

        tasks: List[Dict[str, Any]] = [
            {
                "title": issue[:255],
                "description": issue,
                "category": "compliance",
                "priority": "high",
                "ai_reasoning": "Flagged as an issue by launch analysis.",
            }
            for issue in issues
        ] + [
            {
                "title": rec[:255],
                "description": rec,
                "category": "growth",
                "priority": "medium",
                "ai_reasoning": "Recommended by launch analysis.",
            }
            for rec in recommendations
        ]

        # Simple deterministic heuristics; each finding drags its area down
        base = int(launch_score)
        growth_score = {
            "launch_score": base,
            "metadata_score": max(0, base - 5 * len(issues)),
            "conversion_score": max(0, base - 3 * len(opportunities)),
            "competition_score": max(0, base - 5 * len(risks)),
            "ai_summary": (
                f"Launch analysis scored {base}/100 with {len(issues)} issue(s), "
                f"{len(risks)} compliance risk(s) and {len(recommendations)} "
                f"recommendation(s). (Derived without AI synthesis.)"
            ),
        }
        return {"memory": memory, "growth_score": growth_score, "tasks": tasks}

    # ------------------------------------------------------------------
    # Read side: workspace aggregate
    # ------------------------------------------------------------------

    def get_workspace(self, app_id: UUID) -> Dict[str, Any]:
        """Everything the workspace view needs, as ORM objects + counters."""
        all_plans = self.actions.list_for_app(app_id)
        open_tasks = [
            plan
            for plan in all_plans
            if plan.status in (ActionPlanStatus.pending, ActionPlanStatus.in_progress)
        ]
        completed_tasks = [
            plan for plan in all_plans if plan.status == ActionPlanStatus.completed
        ]
        dismissed_count = sum(
            1 for plan in all_plans if plan.status == ActionPlanStatus.dismissed
        )

        analyses = (
            self.db.query(models.Analysis.created_at)
            .filter(models.Analysis.app_id == app_id)
            .order_by(models.Analysis.created_at.asc())
            .all()
        )
        history = self.scores.history(app_id)

        return {
            "memory": self.memory.get_memory(app_id),
            "growth_score": history[0] if history else None,
            "open_tasks": open_tasks,
            "completed_tasks": completed_tasks,
            "history_summary": {
                "total_analyses": len(analyses),
                "total_actions": len(all_plans),
                "completed_actions": len(completed_tasks),
                "dismissed_actions": dismissed_count,
                "score_snapshots": len(history),
                "first_analysis_at": analyses[0][0] if analyses else None,
                "last_analysis_at": analyses[-1][0] if analyses else None,
            },
        }
