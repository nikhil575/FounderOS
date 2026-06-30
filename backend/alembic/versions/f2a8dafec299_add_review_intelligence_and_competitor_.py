"""add review intelligence and competitor snapshot tables

Revision ID: f2a8dafec299
Revises: a1b2c3d4e5f6
Create Date: 2026-06-30 22:53:39.861902
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "f2a8dafec299"
down_revision: Union[str, Sequence[str], None] = "a1b2c3d4e5f6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""

    op.create_table(
        "review_intelligence",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("app_id", sa.UUID(), nullable=False),
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("top_complaints", sa.UnicodeText(), nullable=True),
        sa.Column("top_requested_features", sa.UnicodeText(), nullable=True),
        sa.Column("positive_themes", sa.UnicodeText(), nullable=True),
        sa.Column("sentiment_summary", sa.UnicodeText(), nullable=True),
        sa.Column("raw_analysis", sa.UnicodeText(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=True,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=True,
        ),
        sa.ForeignKeyConstraint(["app_id"], ["apps.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "competitor_snapshots",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("competitor_id", sa.UUID(), nullable=False),
        sa.Column("app_name", sa.String(length=255), nullable=True),
        sa.Column("developer_name", sa.String(length=255), nullable=True),
        sa.Column("version", sa.String(length=50), nullable=True),
        sa.Column("rating", sa.Float(), nullable=True),
        sa.Column("review_count", sa.Integer(), nullable=True),
        sa.Column("description", sa.UnicodeText(), nullable=True),
        sa.Column("release_notes", sa.UnicodeText(), nullable=True),
        sa.Column("screenshots_metadata", sa.UnicodeText(), nullable=True),
        sa.Column("last_updated", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "fetched_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=True,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=True,
        ),
        sa.ForeignKeyConstraint(["competitor_id"], ["competitors.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index(
        "idx_competitor_snapshots_fetched_at",
        "competitor_snapshots",
        ["fetched_at"],
        unique=False,
    )


def downgrade() -> None:
    """Downgrade schema."""

    op.drop_index(
        "idx_competitor_snapshots_fetched_at",
        table_name="competitor_snapshots",
    )
    op.drop_table("competitor_snapshots")
    op.drop_table("review_intelligence")