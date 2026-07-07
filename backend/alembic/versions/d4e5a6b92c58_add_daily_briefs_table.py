"""Add daily_briefs table

Revision ID: d4e5a6b92c58
Revises: c3d2f5b81e47
Create Date: 2026-07-04 21:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'd4e5a6b92c58'
down_revision: Union[str, Sequence[str], None] = 'c3d2f5b81e47'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

daily_brief_status = sa.Enum(
    'healthy', 'needs_attention', 'critical', name='daily_brief_status'
)


def upgrade() -> None:
    op.create_table(
        'daily_briefs',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('app_id', sa.UUID(), nullable=False),
        sa.Column('headline', sa.String(length=255), nullable=False),
        sa.Column('executive_summary', sa.Text(), nullable=True),
        sa.Column('overall_status', daily_brief_status, nullable=False),
        sa.Column('highest_priority', sa.Text(), nullable=True),
        sa.Column('estimated_growth_impact', sa.String(length=50), nullable=True),
        sa.Column('recommended_focus', sa.Text(), nullable=True),
        sa.Column('brief_json', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['app_id'], ['apps.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_daily_briefs_app_id'), 'daily_briefs', ['app_id'], unique=False)
    op.create_index('idx_daily_briefs_app_expires', 'daily_briefs', ['app_id', 'expires_at'], unique=False)


def downgrade() -> None:
    op.drop_index('idx_daily_briefs_app_expires', table_name='daily_briefs')
    op.drop_index(op.f('ix_daily_briefs_app_id'), table_name='daily_briefs')
    op.drop_table('daily_briefs')

    daily_brief_status.drop(op.get_bind(), checkfirst=True)
