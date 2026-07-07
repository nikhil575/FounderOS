"""Pydantic schemas for the AI Growth Workspace API."""

from datetime import datetime
from enum import Enum as PyEnum
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ActionPlanStatusEnum(str, PyEnum):
    pending = "pending"
    in_progress = "in_progress"
    completed = "completed"
    dismissed = "dismissed"


# ---------------------------------------------------------------------------
# AI Memory
# ---------------------------------------------------------------------------

class AIMemoryRead(BaseModel):
    id: UUID
    app_id: UUID
    app_summary: Optional[str] = None
    target_audience: Optional[str] = None
    category: Optional[str] = None
    positioning: Optional[str] = None
    tone_of_voice: Optional[str] = None
    competitors_summary: Optional[str] = None
    strengths: List[str] = []
    weaknesses: List[str] = []
    opportunities: List[str] = []
    risks: List[str] = []
    current_growth_stage: Optional[str] = None
    confidence_score: float = 0.0
    last_updated: Optional[datetime] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# Action Plans
# ---------------------------------------------------------------------------

class ActionPlanRead(BaseModel):
    id: UUID
    app_id: UUID
    title: str
    description: Optional[str] = None
    category: Optional[str] = None
    priority: str = "medium"
    estimated_impact: Optional[str] = None
    effort: Optional[str] = None
    status: ActionPlanStatusEnum = ActionPlanStatusEnum.pending
    ai_reasoning: Optional[str] = None
    generated_from: Optional[str] = None
    completed_at: Optional[datetime] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class ActionPlanUpdate(BaseModel):
    """PATCH body for /api/v1/actions/{id} — only the status is mutable."""

    status: ActionPlanStatusEnum


# ---------------------------------------------------------------------------
# Growth Scores
# ---------------------------------------------------------------------------

class GrowthScoreRead(BaseModel):
    id: UUID
    app_id: UUID
    launch_score: Optional[int] = None
    visibility_score: Optional[int] = None
    conversion_score: Optional[int] = None
    metadata_score: Optional[int] = None
    reviews_score: Optional[int] = None
    competition_score: Optional[int] = None
    overall_score: int
    ai_summary: Optional[str] = None
    recorded_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class GrowthHistoryResponse(BaseModel):
    app_id: UUID
    scores: List[GrowthScoreRead]
    trend: Optional[str] = None  # improving | declining | stable | insufficient_data


# ---------------------------------------------------------------------------
# Workspace aggregate
# ---------------------------------------------------------------------------

class WorkspaceHistorySummary(BaseModel):
    total_analyses: int = 0
    total_actions: int = 0
    completed_actions: int = 0
    dismissed_actions: int = 0
    score_snapshots: int = 0
    first_analysis_at: Optional[datetime] = None
    last_analysis_at: Optional[datetime] = None


class WorkspaceResponse(BaseModel):
    app_id: UUID
    memory: Optional[AIMemoryRead] = None
    growth_score: Optional[GrowthScoreRead] = None
    open_tasks: List[ActionPlanRead] = Field(default_factory=list)
    completed_tasks: List[ActionPlanRead] = Field(default_factory=list)
    history_summary: WorkspaceHistorySummary = Field(
        default_factory=WorkspaceHistorySummary
    )
