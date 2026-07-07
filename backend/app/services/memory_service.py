"""Persistent AI memory for apps.

Maintains one :class:`~app.models.AppAIMemory` row per app and merges new
intelligence into it after every AI analysis — never overwriting blindly:

- text fields are only replaced when the incoming value is non-empty
- list fields (strengths/weaknesses/opportunities/risks) are unioned,
  deduplicated case-insensitively and capped, newest first
- confidence is blended so one noisy analysis cannot swing it wildly

Also builds the compact memory context block that is injected into every
subsequent AI prompt so the AI "remembers" the app.
"""

import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID

from sqlalchemy.orm import Session

from .. import models

logger = logging.getLogger(__name__)

# Fields merged as plain text: replaced only when the incoming value is non-empty
_TEXT_FIELDS = (
    "app_summary",
    "target_audience",
    "category",
    "positioning",
    "tone_of_voice",
    "competitors_summary",
    "current_growth_stage",
)

# Fields merged as string lists (union + dedupe)
_LIST_FIELDS = ("strengths", "weaknesses", "opportunities", "risks")

_MAX_LIST_ITEMS = 15

# Prompt-context budget: prompts get a compact digest, never the full record
_PROMPT_LIST_ITEMS = 5
_PROMPT_ITEM_CHARS = 100
_PROMPT_TITLES_PER_STATUS = 5


def _shorten(text: str, limit: int = _PROMPT_ITEM_CHARS) -> str:
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def _clean_str(value: Any) -> Optional[str]:
    """Return a stripped string, or None when the value is empty/not a string."""
    if isinstance(value, str) and value.strip():
        return value.strip()
    return None


def _clean_list(value: Any) -> List[str]:
    """Coerce an incoming value into a list of non-empty strings."""
    if not isinstance(value, list):
        return []
    return [item.strip() for item in value if isinstance(item, str) and item.strip()]


def _merge_lists(new_items: List[str], existing: List[str]) -> List[str]:
    """Union with newest items first, deduped case-insensitively, capped."""
    merged: List[str] = []
    seen: set = set()
    for item in new_items + list(existing or []):
        key = item.lower()
        if key not in seen:
            seen.add(key)
            merged.append(item)
    return merged[:_MAX_LIST_ITEMS]


class MemoryService:
    def __init__(self, db: Session):
        self.db = db

    def get_memory(self, app_id: UUID) -> Optional[models.AppAIMemory]:
        return (
            self.db.query(models.AppAIMemory)
            .filter(models.AppAIMemory.app_id == app_id)
            .first()
        )

    def merge_update(self, app_id: UUID, incoming: Dict[str, Any]) -> models.AppAIMemory:
        """Merge new AI intelligence into the app's memory (no commit here —
        the caller owns the transaction)."""
        memory = self.get_memory(app_id)
        if memory is None:
            memory = models.AppAIMemory(app_id=app_id)
            self.db.add(memory)

        for field in _TEXT_FIELDS:
            value = _clean_str(incoming.get(field))
            if value is not None:
                setattr(memory, field, value)

        for field in _LIST_FIELDS:
            new_items = _clean_list(incoming.get(field))
            if new_items:
                setattr(memory, field, _merge_lists(new_items, getattr(memory, field) or []))

        confidence = incoming.get("confidence_score")
        if isinstance(confidence, (int, float)):
            confidence = max(0.0, min(1.0, float(confidence)))
            previous = memory.confidence_score or 0.0
            # Blend so a single analysis moves confidence, but doesn't reset it
            memory.confidence_score = round(
                confidence if previous == 0.0 else 0.7 * confidence + 0.3 * previous, 3
            )

        memory.last_updated = datetime.now(timezone.utc)
        self.db.flush()
        logger.info("AI memory merged for app %s", app_id)
        return memory

    def build_prompt_context(self, app_id: UUID) -> Optional[str]:
        """Compact memory block for inclusion in future AI prompts.

        Includes memory fields, the latest growth score and the app's action
        history (completed and dismissed work) so the AI never re-suggests
        what has already been done or rejected.
        """
        memory = self.get_memory(app_id)
        if memory is None:
            return None

        lines: List[str] = ["KNOWN CONTEXT ABOUT THIS APP (persistent AI memory):"]

        field_labels = (
            ("app_summary", "Summary"),
            ("target_audience", "Target audience"),
            ("category", "Category"),
            ("positioning", "Positioning"),
            ("tone_of_voice", "Tone of voice"),
            ("competitors_summary", "Competitors"),
            ("current_growth_stage", "Growth stage"),
        )
        for field, label in field_labels:
            value = getattr(memory, field)
            if value:
                lines.append(f"- {label}: {_shorten(value, 200)}")
        for field in _LIST_FIELDS:
            items = getattr(memory, field) or []
            if items:
                digest = "; ".join(_shorten(item) for item in items[:_PROMPT_LIST_ITEMS])
                lines.append(f"- {field.capitalize()}: {digest}")

        latest_score = (
            self.db.query(models.GrowthScore)
            .filter(models.GrowthScore.app_id == app_id)
            .order_by(models.GrowthScore.recorded_at.desc())
            .first()
        )
        if latest_score is not None:
            lines.append(f"- Latest overall growth score: {latest_score.overall_score}/100")

        plans = (
            self.db.query(models.ActionPlan)
            .filter(models.ActionPlan.app_id == app_id)
            .order_by(models.ActionPlan.created_at.desc())
            .limit(30)
            .all()
        )
        by_status: Dict[str, List[str]] = {}
        for plan in plans:
            by_status.setdefault(plan.status.value, []).append(plan.title)
        for status_value, label in (
            ("completed", "Work already completed"),
            ("dismissed", "Recommendations the founder dismissed (do not repeat)"),
            ("pending", "Open recommendations already given"),
            ("in_progress", "Work currently in progress"),
        ):
            titles = by_status.get(status_value)
            if titles:
                digest = "; ".join(
                    _shorten(title, 80) for title in titles[:_PROMPT_TITLES_PER_STATUS]
                )
                lines.append(f"- {label}: {digest}")

        return "\n".join(lines) if len(lines) > 1 else None
