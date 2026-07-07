"""Autonomous Execution Engine — persistence layer (Phase 4).

The execution engine turns intelligence (analyses, workspace memory, growth
priorities) into *executable tasks*. This module owns the four tables that
power it:

- ``execution_tasks``      — one row per requested execution (the lifecycle).
- ``execution_results``    — append-only: one row per execution *attempt*.
- ``execution_templates``  — optional DB overrides of the code prompt registry.
- ``execution_logs``       — append-only transition/audit trail per task.

Execution *types* (e.g. "generate_app_store_description") are deliberately
stored as strings, not a PG enum: new types are added by registering them in
``services/execution_registry.py`` without a migration. Validation against the
registry happens at the service boundary.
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


class ExecutionStatus(PyEnum):
    """Task lifecycle. pending → queued → running → succeeded | failed;
    cancelled may be entered from pending/queued/failed."""

    pending = "pending"      # created, not yet eligible for the queue
    queued = "queued"        # waiting to be claimed by a runner
    running = "running"      # claimed; an attempt is in flight
    succeeded = "succeeded"  # latest attempt produced a stored result
    failed = "failed"        # attempts exhausted (retry re-queues)
    cancelled = "cancelled"  # terminal; excluded from the queue


class ExecutionTask(Base):
    """One requested execution: what to generate, for which app, and where it
    is in its lifecycle. AI output lives in :class:`ExecutionResult` rows
    (append-only, one per attempt); the task carries lifecycle + context."""

    __tablename__ = "execution_tasks"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    app_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False, index=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True
    )

    execution_type: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    # Higher = more important. The queue serves priority DESC, created_at ASC.
    priority: Mapped[int] = mapped_column(Integer, nullable=False, default=50)
    status: Mapped[ExecutionStatus] = mapped_column(
        Enum(ExecutionStatus, name="execution_status"),
        nullable=False,
        default=ExecutionStatus.pending,
    )

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    started_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    finished_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Caller-supplied variables + engine-assembled context for the prompt.
    input_context: Mapped[dict[str, Any]] = mapped_column(
        JSONB, nullable=False, server_default="{}"
    )

    retry_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    max_retries: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    failure_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    # Wall-clock duration of the latest attempt.
    duration_ms: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Who created the task: "user" | "priority_engine" | "system" | ...
    generated_by: Mapped[str] = mapped_column(
        String(50), nullable=False, default="user"
    )
    # Version of the prompt template that was resolved for this task.
    template_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    # Free-form annotations. Attribute is `meta` because `metadata` is
    # reserved on SQLAlchemy declarative classes; the column keeps the
    # spec name.
    meta: Mapped[dict[str, Any]] = mapped_column(
        "metadata", JSONB, nullable=False, server_default="{}"
    )

    # Relationships
    app = relationship("App")
    user = relationship("User")
    results = relationship(
        "ExecutionResult",
        back_populates="task",
        order_by="ExecutionResult.attempt",
        cascade="all, delete-orphan",
    )
    logs = relationship(
        "ExecutionLog",
        back_populates="task",
        order_by="ExecutionLog.created_at",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        # The queue's claim query: queued tasks by priority/age.
        Index("idx_execution_tasks_queue", "status", "priority", "created_at"),
        Index("idx_execution_tasks_app_status", "app_id", "status"),
    )


class ExecutionResult(Base):
    """Append-only output of one execution attempt. Retries create new rows;
    nothing here is ever updated, so history is fully reconstructable."""

    __tablename__ = "execution_results"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    task_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("execution_tasks.id"), nullable=False, index=True
    )
    attempt: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    succeeded: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    # Structured output conforming to the template's expected_schema.
    output: Mapped[Optional[dict[str, Any]]] = mapped_column(JSONB, nullable=True)
    # Unparsed engine text, kept for debugging/replay.
    raw_output: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    error: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Which engine/model produced this attempt ("stub" until Phase 5).
    engine: Mapped[str] = mapped_column(String(50), nullable=False, default="stub")
    model_used: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    duration_ms: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    task = relationship("ExecutionTask", back_populates="results")

    __table_args__ = (
        UniqueConstraint("task_id", "attempt", name="uq_execution_results_attempt"),
    )


class ExecutionTemplate(Base):
    """DB-level override of a code-registry prompt template.

    The code registry (``execution_registry.REGISTRY``) always provides a
    default for every execution type; an *active* row here shadows it, which
    lets prompts be tuned at runtime without a deploy. Highest ``version``
    with ``is_active`` wins.
    """

    __tablename__ = "execution_templates"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    execution_type: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    system_prompt: Mapped[str] = mapped_column(Text, nullable=False)
    user_prompt: Mapped[str] = mapped_column(Text, nullable=False)
    # Declared variable names the user_prompt interpolates, with descriptions.
    variables: Mapped[dict[str, Any]] = mapped_column(
        JSONB, nullable=False, server_default="{}"
    )
    # JSON schema the engine output must conform to.
    expected_schema: Mapped[dict[str, Any]] = mapped_column(
        JSONB, nullable=False, server_default="{}"
    )
    # Future model selection (e.g. "gemini-2.5-flash"); engines may ignore.
    model_preference: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    __table_args__ = (
        UniqueConstraint(
            "execution_type", "version", name="uq_execution_templates_type_version"
        ),
    )


class ExecutionLog(Base):
    """Append-only audit trail: every lifecycle transition and every attempt
    writes one row. Never updated, never deleted (except via task cascade)."""

    __tablename__ = "execution_logs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    task_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("execution_tasks.id"), nullable=False, index=True
    )
    level: Mapped[str] = mapped_column(String(20), nullable=False, default="info")
    # Machine-readable event name: "created", "queued", "claimed",
    # "attempt_started", "attempt_succeeded", "attempt_failed", "retried",
    # "cancelled", ...
    event: Mapped[str] = mapped_column(String(100), nullable=False)
    detail: Mapped[dict[str, Any]] = mapped_column(
        JSONB, nullable=False, server_default="{}"
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    task = relationship("ExecutionTask", back_populates="logs")
