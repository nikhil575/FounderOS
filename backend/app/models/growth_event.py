"""Permanent app timeline: every important occurrence becomes an event.

Events are append-only facts produced by AI services (launch analysis today;
review/competitor intelligence, store assets, submission copilot, founder
advisor tomorrow). The Growth Engine — not the producing service — decides
what the events mean.
"""

import uuid
from datetime import datetime
from enum import Enum as PyEnum
from typing import Any, Dict, Optional

from sqlalchemy import DateTime, Enum, ForeignKey, Index, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base


class GrowthEventSeverity(PyEnum):
    info = "info"
    warning = "warning"
    critical = "critical"


class GrowthEvent(Base):
    __tablename__ = "growth_events"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    app_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False, index=True
    )

    event_type: Mapped[str] = mapped_column(String(100), nullable=False)
    severity: Mapped[GrowthEventSeverity] = mapped_column(
        Enum(GrowthEventSeverity, name="growth_event_severity"),
        nullable=False,
        default=GrowthEventSeverity.info,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    source: Mapped[str] = mapped_column(String(100), nullable=False)  # producing service
    structured_payload: Mapped[Dict[str, Any]] = mapped_column(
        JSONB, nullable=False, default=dict, server_default="{}"
    )

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )

    # Relationships
    app = relationship("App")

    __table_args__ = (Index("idx_growth_events_app_created", "app_id", "created_at"),)
