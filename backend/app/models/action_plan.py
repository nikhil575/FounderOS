"""Structured, trackable tasks generated from AI recommendations."""

import uuid
from datetime import datetime
from enum import Enum as PyEnum
from typing import Optional

from sqlalchemy import DateTime, Enum, ForeignKey, Index, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base


class ActionPlanStatus(PyEnum):
    pending = "pending"
    in_progress = "in_progress"
    completed = "completed"
    dismissed = "dismissed"


class ActionPlan(Base):
    __tablename__ = "action_plans"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    app_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False, index=True
    )

    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    category: Mapped[Optional[str]] = mapped_column(
        String(100), nullable=True
    )  # e.g. metadata, reviews, growth
    priority: Mapped[str] = mapped_column(
        String(20), nullable=False, default="medium"
    )  # low|medium|high|critical
    estimated_impact: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    effort: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)  # low|medium|high
    status: Mapped[ActionPlanStatus] = mapped_column(
        Enum(ActionPlanStatus, name="action_plan_status"),
        nullable=False,
        default=ActionPlanStatus.pending,
    )
    ai_reasoning: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    generated_from: Mapped[Optional[str]] = mapped_column(
        String(100), nullable=True
    )  # e.g. launch_analysis

    completed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    # Relationships
    app = relationship("App")

    __table_args__ = (Index("idx_action_plans_app_status", "app_id", "status"),)
