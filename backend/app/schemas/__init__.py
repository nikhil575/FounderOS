from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum as PyEnum
from uuid import UUID

from .. import models

# Store Enums
class StoreEnum(str, PyEnum):
    app_store = "app_store"
    google_play = "google_play"

# User Schemas
class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    full_name: str
    role: Optional[models.UserRole] = models.UserRole.developer

class UserRead(BaseModel):
    id: UUID
    email: EmailStr
    full_name: str
    role: models.UserRole
    is_active: bool
    created_at: datetime
    updated_at: datetime
    last_login_at: Optional[datetime]

    class Config:
        orm_mode = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# StoreAccount Schemas
class StoreAccountBase(BaseModel):
    store: StoreEnum
    credential_name: str

class StoreAccountCreate(StoreAccountBase):
    pass

class StoreAccountRead(StoreAccountBase):
    id: UUID
    user_id: UUID
    is_active: bool
    last_used_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True

# StoreApp Schemas
class StoreAppBase(BaseModel):
    store: StoreEnum
    external_app_id: str
    name_in_store: Optional[str] = None
    primary_category: Optional[str] = None

class StoreAppCreate(StoreAppBase):
    account_id: UUID
    app_id: UUID

class StoreAppRead(StoreAppBase):
    id: UUID
    account_id: UUID
    app_id: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True

# StoreReview Schemas
class StoreReviewBase(BaseModel):
    store: StoreEnum
    review_id_store: str
    author_name: Optional[str] = None
    rating: int = Field(..., ge=1, le=5)
    title: Optional[str] = None
    content: str
    version: Optional[str] = None
    language: Optional[str] = None
    sentiment_score: Optional[int] = None
    sentiment_label: Optional[str] = None
    detected_issues: Optional[List[str]] = None
    feature_requests: Optional[List[str]] = None
    helpful_count: Optional[int] = None
    created_at: datetime  # when the review was posted

class StoreReviewRead(StoreReviewBase):
    id: UUID
    store_app_id: UUID
    fetched_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True

# StoreRatingSnapshot Schemas
class StoreRatingSnapshotBase(BaseModel):
    rating_average: float
    rating_count: int
    date: datetime  # We'll store as date, but for simplicity we'll use datetime and then convert to date in the model

class StoreRatingSnapshotRead(StoreRatingSnapshotBase):
    id: UUID
    store_app_id: UUID
    created_at: datetime

    class Config:
        orm_mode = True

# Additional schemas for API responses (if needed)
class AppMetadataResponse(BaseModel):
    store: StoreEnum
    external_app_id: str
    name: Optional[str] = None
    version: Optional[str] = None
    # Add other metadata fields as needed

class ReviewResponse(BaseModel):
    id: UUID
    store_app_id: UUID
    review_id: str
    author_name: Optional[str] = None
    rating: int
    title: Optional[str] = None
    content: str
    version: Optional[str] = None
    language: Optional[str] = None
    created_at: datetime  # when the review was posted
    fetched_at: datetime

class RatingSnapshotResponse(BaseModel):
    id: UUID
    store_app_id: UUID
    rating_average: float
    rating_count: int
    date: datetime
    created_at: datetime

    class Config:
        orm_mode = True


# Submission Copilot Schemas
class SubmissionAuditBase(BaseModel):
    app_id: UUID
    store_version: Optional[str] = None
    store_type: models.StoreType
    audit_type: models.AuditType = models.AuditType.initial
    status: models.SubmissionAuditStatus = models.SubmissionAuditStatus.pending
    readiness_score: Optional[int] = None
    rejection_risk: Optional[int] = None
    blocker_count: Optional[int] = None
    warning_count: Optional[int] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


class SubmissionAuditCreate(SubmissionAuditBase):
    pass


class SubmissionAuditRead(SubmissionAuditBase):
    id: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True


class AuditResultBase(BaseModel):
    submission_audit_id: UUID
    check_category: models.CheckCategory
    check_name: str
    check_description: Optional[str] = None
    is_passed: bool
    severity: models.AuditResultSeverity
    actual_value: Optional[str] = None
    expected_value: Optional[str] = None
    recommendation: Optional[str] = None
    fix_priority: Optional[int] = None
    evidence: Optional[dict] = None  # JSONB as dict


class AuditResultCreate(AuditResultBase):
    pass


class AuditResultRead(AuditResultBase):
    id: UUID
    created_at: datetime

    class Config:
        orm_mode = True


class ChecklistResultBase(BaseModel):
    submission_audit_id: UUID
    checklist_item_name: str
    checklist_category: str
    is_passed: bool
    notes: Optional[str] = None


class ChecklistResultCreate(ChecklistResultBase):
    pass


class ChecklistResultRead(ChecklistResultBase):
    id: UUID
    created_at: datetime

    class Config:
        orm_mode = True


# App Schemas
class AppBase(BaseModel):
    name: str
    status: Optional[models.AppStatus] = None

class AppCreate(AppBase):
    name: str
    status: Optional[models.AppStatus] = models.AppStatus.draft

class AppRead(AppBase):
    id: UUID
    user_id: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True

class AppUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[models.AppStatus] = None


# Analysis Schemas
class AnalysisBase(BaseModel):
    launch_score: Optional[int] = None
    issues_found: Optional[str] = None
    recommendations: Optional[str] = None
    compliance_risks: Optional[str] = None
    optimization_opportunities: Optional[str] = None
    raw_ai_response: Optional[str] = None
    triggered_by: Optional[models.AnalysisTrigger] = None
    completed_at: Optional[datetime] = None


class AnalysisRead(AnalysisBase):
    id: UUID
    app_id: UUID
    user_id: UUID
    created_at: datetime

    class Config:
        orm_mode = True


# Request/Response schemas for Submission Copilot API
class SubmissionAnalysisRequest(BaseModel):
    app_id: UUID
    store_version: Optional[str] = None
    store_type: models.StoreType
    audit_type: models.AuditType = models.AuditType.initial


class SubmissionAnalysisResponse(BaseModel):
    audit_id: UUID
    readiness_score: int
    rejection_risk: int
    blocker_count: int
    warning_count: int
    status: models.SubmissionAuditStatus
    results: List[AuditResultRead]
    checklist_results: List[ChecklistResultRead]
    recommendations: List[dict]  # Will be populated by FixRecommendationEngine

    class Config:
        orm_mode = True


# Competitor Schemas
class CompetitorBase(BaseModel):
    competitor_name: str
    competitor_bundle_id_ios: Optional[str] = None
    competitor_package_name_android: Optional[str] = None
    primary_category_ios: Optional[str] = None
    primary_category_android: Optional[str] = None
    latest_data: Optional[str] = None  # JSON text


class CompetitorCreate(CompetitorBase):
    app_id: UUID


class CompetitorRead(CompetitorBase):
    id: UUID
    app_id: UUID
    user_id: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True


class CompetitorUpdate(BaseModel):
    competitor_name: Optional[str] = None
    competitor_bundle_id_ios: Optional[str] = None
    competitor_package_name_android: Optional[str] = None
    primary_category_ios: Optional[str] = None
    primary_category_android: Optional[str] = None
    latest_data: Optional[str] = None


# Review Intelligence Schemas
class ReviewIntelligenceBase(BaseModel):
    top_complaints: Optional[str] = None  # JSON array as text
    top_requested_features: Optional[str] = None  # JSON array as text
    positive_themes: Optional[str] = None  # JSON array as text
    sentiment_summary: Optional[str] = None  # JSON object as text
    raw_analysis: Optional[str] = None  # JSON text


class ReviewIntelligenceCreate(ReviewIntelligenceBase):
    app_id: UUID


class ReviewIntelligenceRead(ReviewIntelligenceBase):
    id: UUID
    app_id: UUID
    user_id: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True


# Founder Advisor Schemas
class FounderAdvisorCreate(BaseModel):
    app_id: UUID

class FounderAdviceResponse(BaseModel):
    top_priority: str
    reasoning: str
    recommended_actions: List[str]
    growth_opportunities: List[str]
    launch_improvements: List[str]

    class Config:
        orm_mode = True


# Founder Advisor Schemas
class FounderAdvisorCreate(BaseModel):
    app_id: UUID

class FounderAdviceResponse(BaseModel):
    top_priority: str
    reasoning: List[str]
    recommended_actions: List[str]
    identified_opportunities: List[str]
    confidence_score: int  # 0-100

    class Config:
        orm_mode = True


# Action Engine Schemas
class ActionEngineBase(BaseModel):
    app_id: UUID


class StoreAssetsRequest(ActionEngineBase):
    pass


class StoreAssetsResponse(BaseModel):
    app_store: Dict[str, Any]  # Asset suggestions for App Store
    google_play: Dict[str, Any]  # Asset suggestions for Google Play
    reasoning: List[str]  # Explainable reasoning based on data


class ReleaseNotesRequest(ActionEngineBase):
    version: Optional[str] = None
    release_type: Optional[str] = None  # e.g., "feature", "bugfix", "security"


class ReleaseNotesResponse(BaseModel):
    release_notes: str
    reasoning: List[str]  # Explainable reasoning based on data
    key_changes: List[str]  # Changes highlighted in release notes


class ReviewResponsesRequest(ActionEngineBase):
    review_ids: Optional[List[str]] = None  # Specific review IDs to respond to, if None then process recent negative reviews
    max_responses: Optional[int] = 5


class ReviewResponsesResponse(BaseModel):
    responses: List[Dict[str, Any]]  # Array of {review_id, response_text}
    reasoning: List[str]  # Explainable reasoning based on data


class LaunchPlanRequest(ActionEngineBase):
    launch_type: Optional[str] = None  # e.g., "initial", "update", "major"


class LaunchPlanResponse(BaseModel):
    launch_plan: Dict[str, Any]  # Comprehensive launch plan
    reasoning: List[str]  # Explainable reasoning based on data
    timeline: List[Dict[str, Any]]  # Timeline with phases and activities
