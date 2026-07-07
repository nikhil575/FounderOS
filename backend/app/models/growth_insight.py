"""Long-term observations discovered across many analyses.

Insights are patterns, not snapshots: recurring themes ("screenshots appear
to be your largest growth bottleneck"), trends ("growth score improving").
Each insight is confirmed and strengthened over time rather than duplicated
— `last_confirmed` and `confidence` evolve as evidence accumulates.
"""

import uuid
from datetime import datetime
from typing import List, Optional

from sqlalchemy import DateTime, Float, ForeignKey, Index, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base


class GrowthInsight(Base):
    __tablename__ = "growth_insights"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    app_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False, index=True
    )

    # Hierarchical type, e.g. "recurring_theme.screenshots", "score_trend.improving"
    insight_type: Mapped[str] = mapped_column(String(100), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.5)  # 0-1
    # IDs of the growth_events supporting this insight
    supporting_events: Mapped[List[str]] = mapped_column(
        JSONB, nullable=False, default=list, server_default="[]"
    )

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    last_confirmed: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # Relationships
    app = relationship("App")

    __table_args__ = (Index("idx_growth_insights_app_type", "app_id", "insight_type"),)
