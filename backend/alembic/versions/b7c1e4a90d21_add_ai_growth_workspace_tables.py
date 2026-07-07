"""Add AI Growth Workspace tables (app_ai_memory, action_plans, growth_scores)

Revision ID: b7c1e4a90d21
Revises: f2a8dafec299
Create Date: 2026-07-04 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'b7c1e4a90d21'
down_revision: Union[str, Sequence[str], None] = 'f2a8dafec299'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

action_plan_status = sa.Enum(
    'pending', 'in_progress', 'completed', 'dismissed', name='action_plan_status'
)


def upgrade() -> None:
    op.create_table(
        'app_ai_memory',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('app_id', sa.UUID(), nullable=False),
        sa.Column('app_summary', sa.Text(), nullable=True),
        sa.Column('target_audience', sa.Text(), nullable=True),
        sa.Column('category', sa.String(length=100), nullable=True),
        sa.Column('positioning', sa.Text(), nullable=True),
        sa.Column('tone_of_voice', sa.String(length=255), nullable=True),
        sa.Column('competitors_summary', sa.Text(), nullable=True),
        sa.Column('strengths', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=False),
        sa.Column('weaknesses', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=False),
        sa.Column('opportunities', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=False),
        sa.Column('risks', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=False),
        sa.Column('current_growth_stage', sa.String(length=50), nullable=True),
        sa.Column('confidence_score', sa.Float(), server_default='0', nullable=False),
        sa.Column('last_updated', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['app_id'], ['apps.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(
        op.f('ix_app_ai_memory_app_id'), 'app_ai_memory', ['app_id'], unique=True
    )

    op.create_table(
        'action_plans',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('app_id', sa.UUID(), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('category', sa.String(length=100), nullable=True),
        sa.Column('priority', sa.String(length=20), nullable=False, server_default='medium'),
        sa.Column('estimated_impact', sa.String(length=255), nullable=True),
        sa.Column('effort', sa.String(length=20), nullable=True),
        sa.Column('status', action_plan_status, nullable=False, server_default='pending'),
        sa.Column('ai_reasoning', sa.Text(), nullable=True),
        sa.Column('generated_from', sa.String(length=100), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['app_id'], ['apps.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_action_plans_app_id'), 'action_plans', ['app_id'], unique=False)
    op.create_index('idx_action_plans_app_status', 'action_plans', ['app_id', 'status'], unique=False)

    op.create_table(
        'growth_scores',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('app_id', sa.UUID(), nullable=False),
        sa.Column('launch_score', sa.Integer(), nullable=True),
        sa.Column('visibility_score', sa.Integer(), nullable=True),
        sa.Column('conversion_score', sa.Integer(), nullable=True),
        sa.Column('metadata_score', sa.Integer(), nullable=True),
        sa.Column('reviews_score', sa.Integer(), nullable=True),
        sa.Column('competition_score', sa.Integer(), nullable=True),
        sa.Column('overall_score', sa.Integer(), nullable=False),
        sa.Column('ai_summary', sa.Text(), nullable=True),
        sa.Column('recorded_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['app_id'], ['apps.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_growth_scores_app_id'), 'growth_scores', ['app_id'], unique=False)
    op.create_index('idx_growth_scores_app_recorded', 'growth_scores', ['app_id', 'recorded_at'], unique=False)


def downgrade() -> None:
    op.drop_index('idx_growth_scores_app_recorded', table_name='growth_scores')
    op.drop_index(op.f('ix_growth_scores_app_id'), table_name='growth_scores')
    op.drop_table('growth_scores')

    op.drop_index('idx_action_plans_app_status', table_name='action_plans')
    op.drop_index(op.f('ix_action_plans_app_id'), table_name='action_plans')
    op.drop_table('action_plans')

    op.drop_index(op.f('ix_app_ai_memory_app_id'), table_name='app_ai_memory')
    op.drop_table('app_ai_memory')

    action_plan_status.drop(op.get_bind(), checkfirst=True)
