"""Event Engine — the single intake for app timeline events.

Every AI service (launch analysis today; review intelligence, competitor
intelligence, store assets, submission copilot, founder advisor tomorrow)
reports what it observed through :meth:`EventEngine.record`. Events are
append-only facts; deciding what they *mean* is the Growth Engine's job.
"""

import logging
from typing import Any, Dict, List, Optional
from uuid import UUID

from sqlalchemy.orm import Session

from .. import models
from ..models import GrowthEventSeverity

logger = logging.getLogger(__name__)

# Keywords that escalate a finding from warning to critical
_CRITICAL_MARKERS = ("rejection", "high risk", "reject", "violation", "ban")

_MAX_FINDING_EVENTS_PER_RUN = 10


class EventEngine:
    def __init__(self, db: Session):
        self.db = db

    def record(
        self,
        app_id: UUID,
        event_type: str,
        title: str,
        source: str,
        severity: GrowthEventSeverity = GrowthEventSeverity.info,
        description: Optional[str] = None,
        structured_payload: Optional[Dict[str, Any]] = None,
    ) -> models.GrowthEvent:
        """Append one event to the app's permanent timeline (no commit here)."""
        event = models.GrowthEvent(
            app_id=app_id,
            event_type=event_type,
            severity=severity,
            title=title[:255],
            description=description,
            source=source,
            structured_payload=structured_payload or {},
        )
        self.db.add(event)
        return event

    def recent(
        self,
        app_id: UUID,
        limit: int = 100,
        min_severity: Optional[GrowthEventSeverity] = None,
    ) -> List[models.GrowthEvent]:
        """Latest events, newest first."""
        query = self.db.query(models.GrowthEvent).filter(
            models.GrowthEvent.app_id == app_id
        )
        if min_severity == GrowthEventSeverity.warning:
            query = query.filter(
                models.GrowthEvent.severity.in_(
                    (GrowthEventSeverity.warning, GrowthEventSeverity.critical)
                )
            )
        elif min_severity == GrowthEventSeverity.critical:
            query = query.filter(
                models.GrowthEvent.severity == GrowthEventSeverity.critical
            )
        return query.order_by(models.GrowthEvent.created_at.desc()).limit(limit).all()

    # ------------------------------------------------------------------
    # Launch Analysis event derivation
    # ------------------------------------------------------------------

    def emit_launch_analysis_events(
        self,
        app_id: UUID,
        analysis_result: Dict[str, Any],
        new_overall_score: int,
        previous_overall_score: Optional[int],
        action_plans_created: int,
    ) -> List[models.GrowthEvent]:
        """Translate a completed launch analysis into timeline events.

        The analysis provides facts only — severity and event selection are
        decided here, deterministically (no commit; caller owns the txn).
        """
        source = "launch_analysis"
        events: List[models.GrowthEvent] = []

        launch_score = analysis_result.get("launch_score")
        events.append(
            self.record(
                app_id,
                event_type="launch_analysis_completed",
                title="Launch analysis completed",
                source=source,
                severity=GrowthEventSeverity.info,
                description=(
                    f"Launch score {launch_score}, {action_plans_created} new "
                    f"action plan(s) generated."
                ),
                structured_payload={
                    "launch_score": launch_score,
                    "action_plans_created": action_plans_created,
                },
            )
        )

        for kind, event_type, items in (
            ("issue", "issue_detected", analysis_result.get("issues_found")),
            ("compliance_risk", "compliance_risk_detected", analysis_result.get("compliance_risks")),
        ):
            for text in self._string_items(items)[:_MAX_FINDING_EVENTS_PER_RUN]:
                severity = (
                    GrowthEventSeverity.critical
                    if any(marker in text.lower() for marker in _CRITICAL_MARKERS)
                    else GrowthEventSeverity.warning
                )
                events.append(
                    self.record(
                        app_id,
                        event_type=event_type,
                        title=text,
                        source=source,
                        severity=severity,
                        description=text,
                        structured_payload={"kind": kind, "text": text},
                    )
                )

        if previous_overall_score is not None:
            delta = new_overall_score - previous_overall_score
            if delta > 2:
                events.append(
                    self.record(
                        app_id,
                        event_type="growth_score_increased",
                        title=f"Growth score increased to {new_overall_score} (+{delta})",
                        source=source,
                        severity=GrowthEventSeverity.info,
                        structured_payload={"from": previous_overall_score, "to": new_overall_score},
                    )
                )
            elif delta < -2:
                events.append(
                    self.record(
                        app_id,
                        event_type="growth_score_declined",
                        title=f"Growth score declined to {new_overall_score} ({delta})",
                        source=source,
                        severity=GrowthEventSeverity.warning,
                        structured_payload={"from": previous_overall_score, "to": new_overall_score},
                    )
                )

        self.db.flush()
        logger.info("Recorded %d growth events for app %s", len(events), app_id)
        return events

    @staticmethod
    def _string_items(value: Any) -> List[str]:
        if not isinstance(value, list):
            return []
        return [item.strip() for item in value if isinstance(item, str) and item.strip()]
