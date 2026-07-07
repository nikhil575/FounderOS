"""Historical growth-score snapshots. Append-only — history is never rewritten."""

import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, Index, Integer, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base


class GrowthScore(Base):
    __tablename__ = "growth_scores"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    app_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False, index=True
    )

    # All scores are 0-100
    launch_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    visibility_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    conversion_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    metadata_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    reviews_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    competition_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    overall_score: Mapped[int] = mapped_column(Integer, nullable=False)

    ai_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    recorded_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # Relationships
    app = relationship("App")

    __table_args__ = (Index("idx_growth_scores_app_recorded", "app_id", "recorded_at"),)
