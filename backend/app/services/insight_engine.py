"""Insight Engine — discovers long-term patterns across analyses.

Instead of storing isolated analyses, this engine continuously looks at the
app's growth-event timeline and score history and maintains durable
observations ("screenshots appear to be your largest growth bottleneck").

Insights evolve rather than duplicate: re-detected patterns update
`last_confirmed`, raise `confidence` and extend `supporting_events`.

All detection is deterministic backend logic — templates generate the
language, thresholds generate the decisions.
"""

import logging
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple
from uuid import UUID

from sqlalchemy.orm import Session

from .. import models
from ..models import GrowthEventSeverity

logger = logging.getLogger(__name__)

# Shared growth-theme taxonomy. Also used by the Priority Engine so both
# engines bucket findings identically.
THEME_KEYWORDS: Dict[str, Tuple[str, ...]] = {
    "screenshots": ("screenshot", "screen shot", "app preview", "preview video"),
    "metadata": ("metadata", "subtitle", "short description", "title", "keyword", "app icon", "feature graphic"),
    "description": ("description", "long description", "promotional text"),
    "onboarding": ("onboarding", "first launch", "sign-up", "signup", "tutorial"),
    "privacy": ("privacy", "data safety", "gdpr", "data collection"),
    "reviews": ("review", "rating", "star"),
    "compliance": ("rejection", "policy", "guideline", "compliance", "permission"),
    "conversion": ("conversion", "install rate", "listing visitors"),
    "localization": ("localization", "localisation", "locale", "translation"),
    "notifications": ("notification", "push",),
}

_THEME_LABELS: Dict[str, str] = {
    "screenshots": "Screenshots / visual assets",
    "metadata": "Store metadata",
    "description": "Store description",
    "onboarding": "User onboarding",
    "privacy": "Privacy & data safety",
    "reviews": "Ratings & reviews",
    "compliance": "Store compliance",
    "conversion": "Conversion",
    "localization": "Localization",
    "notifications": "Notifications",
}

# Event types that represent findings worth mining for recurring themes
_FINDING_EVENT_TYPES = ("issue_detected", "compliance_risk_detected")

_MIN_MENTIONS_FOR_INSIGHT = 3
_MIN_SNAPSHOTS_FOR_TREND = 3
_TREND_DELTA_THRESHOLD = 5


def match_themes(text: str) -> List[str]:
    """Deterministically bucket a finding into growth themes."""
    lowered = text.lower()
    return [
        theme
        for theme, keywords in THEME_KEYWORDS.items()
        if any(keyword in lowered for keyword in keywords)
    ]


class InsightEngine:
    def __init__(self, db: Session):
        self.db = db

    def refresh(self, app_id: UUID) -> List[models.GrowthInsight]:
        """Re-run pattern detection for an app (no commit here).

        Returns the insights that were created or re-confirmed in this pass.
        """
        touched: List[models.GrowthInsight] = []
        touched.extend(self._detect_recurring_themes(app_id))
        trend_insight = self._detect_score_trend(app_id)
        if trend_insight is not None:
            touched.append(trend_insight)
        self.db.flush()
        logger.info("Insight refresh for app %s touched %d insight(s)", app_id, len(touched))
        return touched

    def latest(self, app_id: UUID, limit: int = 10) -> List[models.GrowthInsight]:
        """Most recently confirmed insights, strongest signal first."""
        return (
            self.db.query(models.GrowthInsight)
            .filter(models.GrowthInsight.app_id == app_id)
            .order_by(
                models.GrowthInsight.confidence.desc(),
                models.GrowthInsight.last_confirmed.desc(),
            )
            .limit(limit)
            .all()
        )

    # ------------------------------------------------------------------
    # Pattern detectors
    # ------------------------------------------------------------------

    def _detect_recurring_themes(self, app_id: UUID) -> List[models.GrowthInsight]:
        """A theme mentioned across enough findings becomes an insight."""
        events = (
            self.db.query(models.GrowthEvent)
            .filter(
                models.GrowthEvent.app_id == app_id,
                models.GrowthEvent.event_type.in_(_FINDING_EVENT_TYPES),
            )
            .order_by(models.GrowthEvent.created_at.desc())
            .limit(500)
            .all()
        )

        theme_events: Dict[str, List[models.GrowthEvent]] = {}
        for event in events:
            for theme in match_themes(event.title):
                theme_events.setdefault(theme, []).append(event)

        touched: List[models.GrowthInsight] = []
        # Rank themes by evidence so the "largest bottleneck" phrasing is
        # only ever applied to the single most-mentioned theme.
        ranked = sorted(theme_events.items(), key=lambda kv: len(kv[1]), reverse=True)
        for index, (theme, evidence) in enumerate(ranked):
            if len(evidence) < _MIN_MENTIONS_FOR_INSIGHT:
                continue
            label = _THEME_LABELS.get(theme, theme)
            if index == 0:
                summary = (
                    f"{label} appears to be your largest growth bottleneck — "
                    f"flagged {len(evidence)} times across analyses."
                )
            else:
                summary = (
                    f"{label} is repeatedly limiting growth — "
                    f"flagged {len(evidence)} times across analyses."
                )
            touched.append(
                self._upsert(
                    app_id,
                    insight_type=f"recurring_theme.{theme}",
                    summary=summary,
                    confidence=min(0.95, 0.4 + 0.1 * len(evidence)),
                    supporting_event_ids=[str(event.id) for event in evidence],
                )
            )
        return touched

    def _detect_score_trend(self, app_id: UUID) -> Optional[models.GrowthInsight]:
        """Sustained overall-score movement across snapshots becomes an insight."""
        snapshots = (
            self.db.query(models.GrowthScore)
            .filter(models.GrowthScore.app_id == app_id)
            .order_by(models.GrowthScore.recorded_at.desc())
            .limit(6)
            .all()
        )
        if len(snapshots) < _MIN_SNAPSHOTS_FOR_TREND:
            return None

        newest = snapshots[0].overall_score
        oldest = snapshots[-1].overall_score
        delta = newest - oldest
        if delta >= _TREND_DELTA_THRESHOLD:
            direction, summary = "improving", (
                f"Growth score is trending up: {oldest} → {newest} over the "
                f"last {len(snapshots)} analyses."
            )
        elif delta <= -_TREND_DELTA_THRESHOLD:
            direction, summary = "declining", (
                f"Growth score is trending down: {oldest} → {newest} over the "
                f"last {len(snapshots)} analyses."
            )
        else:
            return None

        # Confidence grows with the size of the sustained move
        confidence = min(0.9, 0.5 + abs(delta) / 100)
        return self._upsert(
            app_id,
            insight_type=f"score_trend.{direction}",
            summary=summary,
            confidence=confidence,
            supporting_event_ids=[],
            replaces_prefix="score_trend.",
        )

    # ------------------------------------------------------------------

    def _upsert(
        self,
        app_id: UUID,
        insight_type: str,
        summary: str,
        confidence: float,
        supporting_event_ids: List[str],
        replaces_prefix: Optional[str] = None,
    ) -> models.GrowthInsight:
        """Create the insight or re-confirm/strengthen the existing one.

        `replaces_prefix` lets mutually exclusive insights (e.g. an improving
        vs declining score trend) supersede each other instead of coexisting.
        """
        if replaces_prefix:
            stale = (
                self.db.query(models.GrowthInsight)
                .filter(
                    models.GrowthInsight.app_id == app_id,
                    models.GrowthInsight.insight_type.like(f"{replaces_prefix}%"),
                    models.GrowthInsight.insight_type != insight_type,
                )
                .all()
            )
            for insight in stale:
                self.db.delete(insight)

        existing = (
            self.db.query(models.GrowthInsight)
            .filter(
                models.GrowthInsight.app_id == app_id,
                models.GrowthInsight.insight_type == insight_type,
            )
            .first()
        )
        now = datetime.now(timezone.utc)
        if existing is not None:
            existing.summary = summary
            # Re-confirmation strengthens confidence; never weakens it sharply
            existing.confidence = round(max(existing.confidence * 0.9, confidence), 3)
            merged = list(dict.fromkeys(list(existing.supporting_events or []) + supporting_event_ids))
            existing.supporting_events = merged[-50:]
            existing.last_confirmed = now
            return existing

        insight = models.GrowthInsight(
            app_id=app_id,
            insight_type=insight_type,
            summary=summary,
            confidence=round(confidence, 3),
            supporting_events=supporting_event_ids[-50:],
            last_confirmed=now,
        )
        self.db.add(insight)
        return insight
