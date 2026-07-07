"""One continuously evolving priority list per app.

Not duplicate action plans: action plans describe work; priorities decide
what matters MOST right now. Each priority may link to the action plan it
promotes. The list is recomputed deterministically by the Priority Engine
after every analysis — entries are updated in place, resolved when their
work closes, or superseded when they fall out of the top ranks.
"""

import uuid
from datetime import datetime
from enum import Enum as PyEnum
from typing import Optional

from sqlalchemy import DateTime, Enum, Float, ForeignKey, Index, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base


class GrowthPriorityStatus(PyEnum):
    active = "active"
    resolved = "resolved"
    superseded = "superseded"


class GrowthPriority(Base):
    __tablename__ = "growth_priorities"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    app_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False, index=True
    )

    priority_rank: Mapped[int] = mapped_column(Integer, nullable=False)  # 1 = top
    priority_score: Mapped[float] = mapped_column(Float, nullable=False)  # 0-100
    reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    category: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    linked_action_plan: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("action_plans.id"), nullable=True
    )
    status: Mapped[GrowthPriorityStatus] = mapped_column(
        Enum(GrowthPriorityStatus, name="growth_priority_status"),
        nullable=False,
        default=GrowthPriorityStatus.active,
    )

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    app = relationship("App")
    action_plan = relationship("ActionPlan")

    __table_args__ = (Index("idx_growth_priorities_app_status", "app_id", "status"),)
