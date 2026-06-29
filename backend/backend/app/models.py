import uuid
from datetime import datetime
from enum import Enum as PyEnum

from sqlalchemy import (
    Column,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    String,
    Text,
    UnicodeText,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()


class UserRole(PyEnum):
    admin = "admin"
    developer = "developer"
    analyst = "analyst"
    viewer = "viewer"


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
    # For refresh tokens, we'll have a separate table


class App(Base):
    __tablename__ = "apps"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    name = Column(String(255), nullable=False)
    bundle_id_ios = Column(String(255), nullable=True)
    package_name_android = Column(String(255), nullable=True)
    apple_app_id = Column(Integer, nullable=True)
    google_play_developer_account = String(255), nullable=True
    primary_category_ios = String(100), nullable=True
    primary_category_android = String(100), nullable=True
    status = Column(
        Enum("draft", "live", "rejected", "removed", name="app_status"),
        nullable=False,
        default="draft",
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
    reviews = relationship("Review", back_populates="app", cascade="all, delete-orphan")
    store_credentials = relationship(
        "StoreCredential", back_populates="app", cascade="all, delete-orphan"
    )


class Analysis(Base):
    __tablename__ = "analyses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    app_id = Column(UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False)
    triggered_by = Column(
        Enum("manual", "scheduled", "webhook", name="analysis_trigger"),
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


# Additional models for Phase 1? We'll add Keyword, Competitor, Review, StoreCredential in the same file for simplicity.


class Keyword(Base):
    __tablename__ = "keywords"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    app_id = Column(UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False)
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


class Review(Base):
    __tablename__ = "reviews"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    app_id = Column(UUID(as_uuid=True), ForeignKey("apps.id"), nullable=False)
    store = Column(Enum("ios", "android", name="review_store"), nullable=False)
    review_id_store = Column(String(255), nullable=False, unique=True)
    author_name = Column(String(255), nullable=True)
    rating = Column(Integer, nullable=False)
    title = Column(String(255), nullable=True)
    content = Column(UnicodeText, nullable=False)
    version = Column(String(50), nullable=True)
    language = Column(String(10), nullable=True)
    sentiment_score = Column(Integer, nullable=True)  # -100 to 100 for simplicity
    sentiment_label = Column(Enum("positive", "neutral", "negative", name="review_sentiment"), nullable=True)
    detected_issues = Column(UnicodeText, nullable=True)  # JSON array
    feature_requests = Column(UnicodeText, nullable=True)  # JSON array
    helpful_count = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())  # when review was posted
    fetched_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    app = relationship("App", back_populates="reviews")


class StoreCredential(Base):
    __tablename__ = "store_credentials"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    app_id = Column(UUID(as_uuid=True), ForeignKey("apps.id"), nullable=True)
    store = Column(Enum("app_store", "google_play", name="credential_store"), nullable=False)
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
    user = relationship("User")
    app = relationship("App", back_populates="store_credentials")


# We need to import Boolean
from sqlalchemy import Boolean