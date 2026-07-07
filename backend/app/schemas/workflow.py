"""Pydantic schemas for the Workflow Automation API (Phase 5)."""

from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class WorkflowCreate(BaseModel):
    """Request body for starting a workflow."""

    workflow_type: str = Field(
        description="One of the registered workflow types (see GET /workflows/types)"
    )
    inputs: Dict[str, Any] = Field(
        default_factory=dict,
        description=(
            "Workflow inputs forwarded to generation steps, e.g. "
            "version_label/changes for release_preparation"
        ),
    )
    auto_advance: bool = Field(
        default=True,
        description="Run nodes immediately until the approval gate",
    )


class WorkflowDecision(BaseModel):
    """Founder approve/reject body."""

    note: Optional[str] = Field(default=None, max_length=2000)


class WorkflowStepRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    step_index: int
    name: str
    node_type: str
    status: str
    input: Dict[str, Any]
    output: Optional[Dict[str, Any]] = None
    execution_task_id: Optional[UUID] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    retry_count: int
    error: Optional[str] = None


class WorkflowInstanceRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    app_id: UUID
    user_id: UUID
    workflow_type: str
    template_version: int
    status: str
    context: Dict[str, Any]
    approval_package: Optional[Dict[str, Any]] = None
    decision_note: Optional[str] = None
    decided_at: Optional[datetime] = None
    failure_reason: Optional[str] = None
    created_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None


class WorkflowInstanceDetail(WorkflowInstanceRead):
    """Instance plus its full step list."""

    steps: List[WorkflowStepRead] = Field(default_factory=list)


class WorkflowHistoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    instance_id: UUID
    event: str
    detail: Dict[str, Any]
    created_at: Optional[datetime] = None


class WorkflowProgress(BaseModel):
    """Compact progress view for polling UIs."""

    instance_id: UUID
    status: str
    steps_total: int
    steps_done: int
    percent: int
    current_step: Optional[str] = None
    current_step_status: Optional[str] = None


class WorkflowNodeInfo(BaseModel):
    name: str
    node_type: str
    config: Dict[str, Any]


class WorkflowTypeInfo(BaseModel):
    """Registry listing entry."""

    workflow_type: str
    name: str
    description: str
    version: int
    template_source: str  # "registry" | "database"
    nodes: List[WorkflowNodeInfo]
