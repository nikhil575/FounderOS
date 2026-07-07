"""Daily Brief — the founder's "what matters today" digest, one per day.

Each brief is a cached snapshot assembled from the Growth Engine's
intelligence (memory, score, events, priorities, insights, action plans).
A brief is valid until `expires_at` unless a newer analysis lands first —
the read path regenerates it lazily in either case.
"""

import uuid
from datetime import datetime
from enum import Enum as PyEnum
from typing import Any, Dict, Optional

from sqlalchemy import DateTime, Enum, ForeignKey, Index, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base


class DailyBriefStatus(PyEnum):
    healthy = "healthy"
    needs_attention = "needs_attention"
    critical = "critical"


class DailyBrief(Base):
    __tablename__ = "daily_briefs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    app_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False, index=True
    )

    headline: Mapped[str] = mapped_column(String(255), nullable=False)
    executive_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    overall_status: Mapped[DailyBriefStatus] = mapped_column(
        Enum(DailyBriefStatus, name="daily_brief_status"), nullable=False
    )
    highest_priority: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    estimated_growth_impact: Mapped[Optional[str]] = mapped_column(
        String(50), nullable=True
    )
    recommended_focus: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    # The full structured brief returned to clients
    brief_json: Mapped[Dict[str, Any]] = mapped_column(
        JSONB, nullable=False, default=dict, server_default="{}"
    )

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    # Relationships
    app = relationship("App")

    __table_args__ = (Index("idx_daily_briefs_app_expires", "app_id", "expires_at"),)
