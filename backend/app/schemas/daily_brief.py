"""Pydantic schemas for the Daily Brief API."""

from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, Field


class ExecutiveSummary(BaseModel):
    what_happened: str
    what_changed: str
    do_first: str
    why_it_matters: str
    if_ignored: str


class ScoreSnapshot(BaseModel):
    overall: Optional[int] = None
    delta: Optional[int] = None


class RecentActivity(BaseModel):
    analyses_last_7_days: int = 0
    events_last_7_days: int = 0
    open_action_plans: int = 0


class DailyBriefResponse(BaseModel):
    """The full structured brief — no markdown, no paragraphs."""

    id: UUID
    app_id: UUID
    headline: str
    status: str  # Healthy | Needs Attention | Critical
    executive_summary: ExecutiveSummary
    highest_priority: Optional[Dict[str, Any]] = None
    top_priorities: List[Dict[str, Any]] = Field(default_factory=list)
    quick_wins: List[Dict[str, Any]] = Field(default_factory=list)
    watchlist: List[Dict[str, Any]] = Field(default_factory=list)
    estimated_growth: Optional[str] = None
    recommended_focus: Optional[str] = None
    score: ScoreSnapshot = Field(default_factory=ScoreSnapshot)
    recent_activity: RecentActivity = Field(default_factory=RecentActivity)
    cached: bool = False
    generated_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
