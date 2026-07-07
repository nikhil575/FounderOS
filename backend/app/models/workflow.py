"""Workflow Automation Engine — persistence layer (Phase 5).

A *workflow* is an ordered sequence of nodes (analysis → generation →
validation → scoring → approval → …) instantiated from a template. Steps that
generate AI content do so through the Phase 4 execution engine and reference
their ``execution_tasks`` row — nothing from that layer is duplicated here.

Honesty invariant: no table in this module can represent an external
publication. Workflows end at founder approval; "completed" means "outputs
approved and stored", never "published". Publishing to App Store Connect /
Google Play is not a capability FounderOS has, so no schema pretends it is.

Tables:
- ``workflow_templates`` — optional DB overrides of the code workflow registry.
- ``workflow_instances`` — one row per started workflow.
- ``workflow_steps``     — the instantiated nodes of one instance.
- ``workflow_history``   — append-only event trail per instance.
"""

import uuid
from datetime import datetime
from enum import Enum as PyEnum
from typing import Any, Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base


class WorkflowStatus(PyEnum):
    """Instance lifecycle. There is deliberately no 'published' state."""

    pending = "pending"                    # created, not yet advanced
    running = "running"                    # nodes executing
    waiting_approval = "waiting_approval"  # stopped at the approval gate
    completed = "completed"                # founder approved the package
    rejected = "rejected"                  # founder rejected the package
    failed = "failed"                      # a node failed (validation, etc.)
    cancelled = "cancelled"                # explicitly cancelled


class WorkflowStepStatus(PyEnum):
    pending = "pending"
    running = "running"
    succeeded = "succeeded"
    failed = "failed"
    skipped = "skipped"    # e.g. generation target not selected by a decision node
    waiting = "waiting"    # approval/wait nodes parked for human input


class WorkflowNodeType(PyEnum):
    analysis = "analysis"          # read existing backend data (memory, priorities)
    generation = "generation"      # create + run an execution task (Phase 4)
    validation = "validation"      # gate: AI output must pass before continuing
    scoring = "scoring"            # deterministic quality/readiness score
    decision = "decision"          # select which downstream nodes apply
    approval = "approval"          # build approval package, park for founder
    notification = "notification"  # append an in-app notification event (no external send)
    wait = "wait"                  # generic pause point


class WorkflowTemplate(Base):
    """DB override of a code-registry workflow definition (same pattern as
    ``execution_templates``): highest active version shadows the code default,
    so node sequences can be tuned without a deploy."""

    __tablename__ = "workflow_templates"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    workflow_type: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    # Serialized list of node specs (see workflow_registry.NodeSpec).
    definition: Mapped[dict[str, Any]] = mapped_column(
        JSONB, nullable=False, server_default="{}"
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    __table_args__ = (
        UniqueConstraint(
            "workflow_type", "version", name="uq_workflow_templates_type_version"
        ),
    )


class WorkflowInstance(Base):
    """One started workflow for one app."""

    __tablename__ = "workflow_instances"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    app_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False, index=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True
    )

    workflow_type: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    template_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    status: Mapped[WorkflowStatus] = mapped_column(
        Enum(WorkflowStatus, name="workflow_status"),
        nullable=False,
        default=WorkflowStatus.pending,
    )

    # Accumulated cross-step context (analysis digests, decision selections…).
    context: Mapped[dict[str, Any]] = mapped_column(
        JSONB, nullable=False, server_default="{}"
    )
    # The founder-facing package built by the approval node. Its presence
    # never implies anything was published.
    approval_package: Mapped[Optional[dict[str, Any]]] = mapped_column(
        JSONB, nullable=True
    )
    decision_note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    decided_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    failure_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    started_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    finished_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    app = relationship("App")
    user = relationship("User")
    steps = relationship(
        "WorkflowStep",
        back_populates="instance",
        order_by="WorkflowStep.step_index",
        cascade="all, delete-orphan",
    )
    history = relationship(
        "WorkflowHistory",
        back_populates="instance",
        order_by="WorkflowHistory.created_at",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        Index("idx_workflow_instances_app_status", "app_id", "status"),
    )


class WorkflowStep(Base):
    """One instantiated node of one workflow instance. Generation steps link
    the execution task they created instead of duplicating its data."""

    __tablename__ = "workflow_steps"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    instance_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workflow_instances.id"),
        nullable=False,
        index=True,
    )
    step_index: Mapped[int] = mapped_column(Integer, nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    node_type: Mapped[WorkflowNodeType] = mapped_column(
        Enum(WorkflowNodeType, name="workflow_node_type"), nullable=False
    )
    status: Mapped[WorkflowStepStatus] = mapped_column(
        Enum(WorkflowStepStatus, name="workflow_step_status"),
        nullable=False,
        default=WorkflowStepStatus.pending,
    )

    input: Mapped[dict[str, Any]] = mapped_column(
        JSONB, nullable=False, server_default="{}"
    )
    output: Mapped[Optional[dict[str, Any]]] = mapped_column(JSONB, nullable=True)
    # Set only by generation nodes: the Phase 4 task that produced the output.
    execution_task_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("execution_tasks.id"), nullable=True
    )

    started_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    completed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    retry_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    error: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    instance = relationship("WorkflowInstance", back_populates="steps")
    execution_task = relationship("ExecutionTask")

    __table_args__ = (
        UniqueConstraint("instance_id", "step_index", name="uq_workflow_steps_index"),
    )


class WorkflowHistory(Base):
    """Append-only event trail: created, step transitions, approval decisions.
    Never updated, never deleted (except via instance cascade)."""

    __tablename__ = "workflow_history"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    instance_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workflow_instances.id"),
        nullable=False,
        index=True,
    )
    event: Mapped[str] = mapped_column(String(100), nullable=False)
    detail: Mapped[dict[str, Any]] = mapped_column(
        JSONB, nullable=False, server_default="{}"
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    instance = relationship("WorkflowInstance", back_populates="history")
