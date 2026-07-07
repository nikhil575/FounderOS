"""Growth score snapshots — append-only history, never overwritten."""

import logging
from typing import Any, Dict, List, Optional
from uuid import UUID

from sqlalchemy.orm import Session

from .. import models

logger = logging.getLogger(__name__)

_SUB_SCORE_FIELDS = (
    "launch_score",
    "visibility_score",
    "conversion_score",
    "metadata_score",
    "reviews_score",
    "competition_score",
)


def _clamp_score(value: Any) -> Optional[int]:
    """Coerce to an int in [0, 100]; None when not numeric."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    return max(0, min(100, int(round(value))))


class GrowthScoreService:
    def __init__(self, db: Session):
        self.db = db

    def record_snapshot(
        self, app_id: UUID, scores: Dict[str, Any], ai_summary: Optional[str] = None
    ) -> models.GrowthScore:
        """Insert a new snapshot (no commit here). History is append-only.

        overall_score is taken from the payload when present, otherwise
        computed as the mean of the provided sub-scores (defaulting to 50
        when the AI returned nothing usable, so history stays continuous).
        """
        clamped = {field: _clamp_score(scores.get(field)) for field in _SUB_SCORE_FIELDS}
        overall = _clamp_score(scores.get("overall_score"))
        if overall is None:
            present = [value for value in clamped.values() if value is not None]
            overall = int(round(sum(present) / len(present))) if present else 50

        snapshot = models.GrowthScore(
            app_id=app_id,
            overall_score=overall,
            ai_summary=ai_summary or scores.get("ai_summary") or None,
            **clamped,
        )
        self.db.add(snapshot)
        self.db.flush()
        logger.info("Growth score %d recorded for app %s", overall, app_id)
        return snapshot

    def latest(self, app_id: UUID) -> Optional[models.GrowthScore]:
        return (
            self.db.query(models.GrowthScore)
            .filter(models.GrowthScore.app_id == app_id)
            .order_by(models.GrowthScore.recorded_at.desc())
            .first()
        )

    def history(self, app_id: UUID, limit: int = 100) -> List[models.GrowthScore]:
        """Snapshots, newest first."""
        return (
            self.db.query(models.GrowthScore)
            .filter(models.GrowthScore.app_id == app_id)
            .order_by(models.GrowthScore.recorded_at.desc())
            .limit(limit)
            .all()
        )

    @staticmethod
    def trend(snapshots: List[models.GrowthScore]) -> str:
        """Direction of the overall score across snapshots (newest first)."""
        if len(snapshots) < 2:
            return "insufficient_data"
        delta = snapshots[0].overall_score - snapshots[-1].overall_score
        if delta > 2:
            return "improving"
        if delta < -2:
            return "declining"
        return "stable"
