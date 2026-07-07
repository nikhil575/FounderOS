import uuid
from datetime import datetime
from enum import Enum as PyEnum

from sqlalchemy import (
    Column,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UnicodeText,
    UniqueConstraint,
    func,
    Boolean,
    Float,
    Date,
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship

from .base import Base


class UserRole(PyEnum):
    admin = "admin"
    developer = "developer"
    analyst = "analyst"
    viewer = "viewer"


class Store(PyEnum):
    app_store = "app_store"
    google_play = "google_play"


class AnalysisTrigger(PyEnum):
    manual = "manual"
    scheduled = "scheduled"
    webhook = "webhook"


class AppStatus(PyEnum):
    draft = "draft"
    live = "live"
    rejected = "rejected"
    removed = "removed"


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), nullable=False, default=UserRole.developer)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
    last_login_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    apps = relationship("App", back_populates="owner")
    analyses = relationship("Analysis", back_populates="user")
    store_accounts = relationship("StoreAccount", back_populates="user")


class App(Base):
    __tablename__ = "apps"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    name = Column(String(255), nullable=False)
    status = Column(
        Enum(AppStatus),
        nullable=False,
        default=AppStatus.draft,
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    owner = relationship("User", back_populates="apps")
    analyses = relationship("Analysis", back_populates="app")
    keywords = relationship("Keyword", back_populates="app", cascade="all, delete-orphan")
    competitors = relationship(
        "Competitor", back_populates="app", cascade="all, delete-orphan"
    )
    store_apps = relationship("StoreApp", back_populates="app")


class StoreAccount(Base):
    __tablename__ = "store_accounts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    store = Column(Enum(Store), nullable=False)
    credential_name = Column(String(255), nullable=False)
    # Encrypted credential data; we'll store as JSON text (encrypted at app level)
    credential_data = Column(UnicodeText, nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)
    last_used_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    user = relationship("User", back_populates="store_accounts")
    store_apps = relationship("StoreApp", back_populates="account")


class StoreApp(Base):
    __tablename__ = "store_apps"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    account_id = Column(UUID(as_uuid=True), ForeignKey("store_accounts.id"), nullable=False)
    app_id = Column(UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False)
    store = Column(Enum(Store), nullable=False)
    external_app_id = Column(String(255), nullable=False)  # e.g., package name or Apple App ID
    name_in_store = Column(String(255), nullable=True)
    primary_category = Column(String(100), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    account = relationship("StoreAccount", back_populates="store_apps")
    app = relationship("App", back_populates="store_apps")
    reviews = relationship("StoreReview", back_populates="store_app")
    rating_snapshots = relationship(
        "StoreRatingSnapshot", back_populates="store_app", cascade="all, delete-orphan"
    )


class StoreReview(Base):
    __tablename__ = "store_reviews"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    store_app_id = Column(UUID(as_uuid=True), ForeignKey("store_apps.id"), nullable=False)
    # We keep store for denormalization and easier querying
    store = Column(Enum(Store), nullable=False)
    review_id_store = Column(String(255), nullable=False, unique=True)
    author_name = Column(String(255), nullable=True)
    rating = Column(Integer, nullable=False)
    title = Column(String(255), nullable=True)
    content = Column(UnicodeText, nullable=False)
    version = Column(String(50), nullable=True)
    language = Column(String(10), nullable=True)
    sentiment_score = Column(Integer, nullable=True)  # -100 to 100 for simplicity
    sentiment_label = Column(
        Enum("positive", "neutral", "negative", name="review_sentiment"), nullable=True
    )
    detected_issues = Column(UnicodeText, nullable=True)  # JSON array
    feature_requests = Column(UnicodeText, nullable=True)  # JSON array
    helpful_count = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())  # when review was posted
    fetched_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    store_app = relationship("StoreApp", back_populates="reviews")


class StoreRatingSnapshot(Base):
    __tablename__ = "store_rating_snapshots"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    store_app_id = Column(UUID(as_uuid=True), ForeignKey("store_apps.id"), nullable=False)
    rating_average = Column(Float, nullable=False)
    rating_count = Column(Integer, nullable=False)
    date = Column(Date, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    store_app = relationship("StoreApp", back_populates="rating_snapshots")

    __table_args__ = (UniqueConstraint("store_app_id", "date", name="_store_app_date_uc"),)


class Analysis(Base):
    __tablename__ = "analyses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    app_id = Column(UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    triggered_by = Column(
        Enum(AnalysisTrigger, name="analysis_trigger"),
        nullable=False,
    )
    launch_score = Column(Integer, nullable=True)
    issues_found = Column(UnicodeText, nullable=True)  # JSON array as text
    recommendations = Column(UnicodeText, nullable=True)  # JSON array as text
    compliance_risks = Column(UnicodeText, nullable=True)  # JSON array as text
    optimization_opportunities = Column(UnicodeText, nullable=True)  # JSON array as text
    raw_ai_response = Column(UnicodeText, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    app = relationship("App", back_populates="analyses")
    user = relationship("User", back_populates="analyses")


class Keyword(Base):
    __tablename__ = "keywords"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    app_id = Column(UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    keyword = Column(String(100), nullable=False)
    locale = Column(String(10), nullable=False, default="en-US")
    rank_ios = Column(Integer, nullable=True)
    rank_android = Column(Integer, nullable=True)
    rank_ios_previous = Column(Integer, nullable=True)
    rank_android_previous = Column(Integer, nullable=True)
    traffic_score_ios = Column(Integer, nullable=True)
    traffic_score_android = Column(Integer, nullable=True)
    difficulty_score = Column(Integer, nullable=True)
    last_checked_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    __table_args__ = (UniqueConstraint("app_id", "keyword", "locale", name="_app_keyword_locale_uc"),)

    app = relationship("App", back_populates="keywords")


class Competitor(Base):
    __tablename__ = "competitors"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    app_id = Column(UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    competitor_bundle_id_ios = Column(String(255), nullable=True)
    competitor_package_name_android = Column(String(255), nullable=True)
    competitor_name = Column(String(255), nullable=False)
    primary_category_ios = Column(String(100), nullable=True)
    primary_category_android = Column(String(100), nullable=True)
    # We'll store a snapshot of the competitor's data as JSON
    # For simplicity, we'll add a column for latest data
    latest_data = Column(UnicodeText, nullable=True)  # JSON text

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    app = relationship("App", back_populates="competitors")
    snapshots = relationship("CompetitorSnapshot", back_populates="competitor", cascade="all, delete-orphan")


class CompetitorSnapshot(Base):
    __tablename__ = "competitor_snapshots"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    competitor_id = Column(UUID(as_uuid=True), ForeignKey("competitors.id"), nullable=False)

    # Snapshot data
    app_name = Column(String(255), nullable=True)
    developer_name = Column(String(255), nullable=True)
    version = Column(String(50), nullable=True)
    rating = Column(Float, nullable=True)
    review_count = Column(Integer, nullable=True)
    description = Column(UnicodeText, nullable=True)
    release_notes = Column(UnicodeText, nullable=True)
    screenshots_metadata = Column(UnicodeText, nullable=True)  # JSON text
    last_updated = Column(DateTime(timezone=True), nullable=True)
    fetched_at = Column(DateTime(timezone=True), server_default=func.now())

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    competitor = relationship("Competitor", back_populates="snapshots")

    __table_args__ = (Index("idx_competitor_snapshots_fetched_at", "fetched_at"),)


class ReviewIntelligence(Base):
    __tablename__ = "review_intelligence"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    app_id = Column(UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    # Analysis results
    top_complaints = Column(UnicodeText, nullable=True)  # JSON array
    top_requested_features = Column(UnicodeText, nullable=True)  # JSON array
    positive_themes = Column(UnicodeText, nullable=True)  # JSON array
    sentiment_summary = Column(UnicodeText, nullable=True)  # JSON object
    raw_analysis = Column(UnicodeText, nullable=True)  # Store raw Gemini response

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    app = relationship("App")
    user = relationship("User")


# Enums for Submission Copilot
class SubmissionAuditStatus(PyEnum):
    pending = "pending"
    in_progress = "in_progress"
    completed = "completed"
    failed = "failed"


class StoreType(PyEnum):
    app_store = "app_store"
    google_play = "google_play"


class AuditType(PyEnum):
    initial = "initial"
    update = "update"
    compliance = "compliance"


class CheckCategory(PyEnum):
    privacy = "privacy"
    permissions = "permissions"
    metadata = "metadata"
    screenshots = "screenshots"
    content_rating = "content_rating"
    data_safety = "data_safety"
    tracking = "tracking"
    store_listing = "store_listing"
    technical = "technical"
    policy = "policy"


class AuditResultSeverity(PyEnum):
    blocker = "blocker"
    warning = "warning"
    info = "info"


# Tables for Submission Copilot
class SubmissionAudit(Base):
    __tablename__ = "submission_audits"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    app_id = Column(UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False)
    store_version = Column(String(20))
    store_type = Column(Enum(StoreType), nullable=False)
    audit_type = Column(Enum(AuditType), nullable=False, default=AuditType.initial)
    status = Column(Enum(SubmissionAuditStatus), nullable=False, default=SubmissionAuditStatus.pending)
    readiness_score = Column(Integer, default=0)
    rejection_risk = Column(Integer, default=0)
    blocker_count = Column(Integer, default=0)
    warning_count = Column(Integer, default=0)
    started_at = Column(DateTime(timezone=True))
    completed_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    app = relationship("App")
    audit_results = relationship("AuditResult", back_populates="submission_audit", cascade="all, delete-orphan")
    checklist_results = relationship("ChecklistResult", back_populates="submission_audit", cascade="all, delete-orphan")


class AuditResult(Base):
    __tablename__ = "audit_results"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    submission_audit_id = Column(UUID(as_uuid=True), ForeignKey("submission_audits.id"), nullable=False)
    check_category = Column(Enum(CheckCategory), nullable=False)
    check_name = Column(String(100), nullable=False)
    check_description = Column(Text)
    is_passed = Column(Boolean, nullable=False)
    severity = Column(Enum(AuditResultSeverity), nullable=False)
    actual_value = Column(Text)
    expected_value = Column(Text)
    recommendation = Column(Text)
    fix_priority = Column(Integer)  # 1 = highest priority
    evidence = Column(JSONB)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    submission_audit = relationship("SubmissionAudit", back_populates="audit_results")


class ChecklistResult(Base):
    __tablename__ = "checklist_results"

    id = Column(UUID(as_uuid=True), primary_key=uuid.uuid4)
    submission_audit_id = Column(UUID(as_uuid=True), ForeignKey("submission_audits.id"), nullable=False)
    checklist_item_name = Column(String(200), nullable=False)
    checklist_category = Column(String(50), nullable=False)
    is_passed = Column(Boolean, nullable=False)
    notes = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    submission_audit = relationship("SubmissionAudit", back_populates="checklist_results")


class AppUpload(Base):
    __tablename__ = "app_uploads"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    app_id = Column(UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    filename = Column(String(255), nullable=False)
    file_type = Column(String(10), nullable=False)  # e.g., .apk, .aab, .ipa
    storage_path = Column(String(512), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    app = relationship("App")
    user = relationship("User")


# AI Growth Workspace models live in dedicated modules; re-exported here so
# `from app import models` / `models.AppAIMemory` keep working everywhere.
from .app_ai_memory import AppAIMemory  # noqa: E402
from .action_plan import ActionPlan, ActionPlanStatus  # noqa: E402
from .growth_score import GrowthScore  # noqa: E402

# Growth Engine models (Phase 2)
from .growth_event import GrowthEvent, GrowthEventSeverity  # noqa: E402
from .growth_priority import GrowthPriority, GrowthPriorityStatus  # noqa: E402
from .growth_insight import GrowthInsight  # noqa: E402

# Daily Brief models (Phase 3)
from .daily_brief import DailyBrief, DailyBriefStatus  # noqa: E402

# Execution Engine models (Phase 4)
from .execution import (  # noqa: E402
    ExecutionLog,
    ExecutionResult,
    ExecutionStatus,
    ExecutionTask,
    ExecutionTemplate,
)

# Workflow Automation models (Phase 5)
from .workflow import (  # noqa: E402
    WorkflowHistory,
    WorkflowInstance,
    WorkflowNodeType,
    WorkflowStatus,
    WorkflowStep,
    WorkflowStepStatus,
    WorkflowTemplate,
)