"""Pydantic schemas for the Execution Engine API (Phase 4)."""

from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ExecutionTaskCreate(BaseModel):
    """Request body for creating an execution task."""

    execution_type: str = Field(
        description="One of the registered execution types (see GET /executions/types)"
    )
    priority: int = Field(
        default=50, ge=1, le=100,
        description="Queue priority; higher runs first",
    )
    input_context: Dict[str, Any] = Field(
        default_factory=dict,
        description="Template variables (merged over the standard app context)",
    )
    metadata: Dict[str, Any] = Field(
        default_factory=dict, description="Free-form annotations stored on the task"
    )
    generated_by: str = Field(
        default="user", max_length=50,
        description="Origin of the task: user | priority_engine | system",
    )
    auto_enqueue: bool = Field(
        default=True, description="Queue immediately (false = create as pending)"
    )


class ExecutionResultRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    task_id: UUID
    attempt: int
    succeeded: bool
    output: Optional[Dict[str, Any]] = None
    raw_output: Optional[str] = None
    error: Optional[str] = None
    engine: str
    model_used: Optional[str] = None
    duration_ms: Optional[int] = None
    created_at: Optional[datetime] = None


class ExecutionTaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    app_id: UUID
    user_id: UUID
    execution_type: str
    priority: int
    status: str
    created_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None
    input_context: Dict[str, Any]
    retry_count: int
    max_retries: int
    failure_reason: Optional[str] = None
    duration_ms: Optional[int] = None
    generated_by: str
    template_version: int
    meta: Dict[str, Any] = Field(
        serialization_alias="metadata",
        validation_alias="meta",
        description="Task metadata JSON",
    )


class ExecutionTaskDetail(ExecutionTaskRead):
    """Task plus its full attempt history."""

    results: List[ExecutionResultRead] = Field(default_factory=list)


class ExecutionLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    task_id: UUID
    level: str
    event: str
    detail: Dict[str, Any]
    created_at: Optional[datetime] = None


class ExecutionTypeInfo(BaseModel):
    """Registry listing entry: what a type does and what it needs."""

    execution_type: str
    variables: Dict[str, str]
    required_variables: List[str]
    expected_schema: Dict[str, Any]
    model_preference: Optional[str] = None
    template_version: int
    template_source: str  # "registry" | "database"


class ExecutionCandidate(BaseModel):
    """A suggested execution derived from an active growth priority."""

    execution_type: str
    suggested_priority: int
    source_priority_id: str
    source_priority_rank: int
    reason: str


class AppExecutionHistory(BaseModel):
    """Per-app execution history with aggregates."""

    app_id: UUID
    tasks: List[ExecutionTaskRead]
    by_status: Dict[str, int]
    by_type: Dict[str, int]
