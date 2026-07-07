"""Add Growth Engine tables (growth_events, growth_priorities, growth_insights)

Revision ID: c3d2f5b81e47
Revises: b7c1e4a90d21
Create Date: 2026-07-04 16:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'c3d2f5b81e47'
down_revision: Union[str, Sequence[str], None] = 'b7c1e4a90d21'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

growth_event_severity = sa.Enum('info', 'warning', 'critical', name='growth_event_severity')
growth_priority_status = sa.Enum('active', 'resolved', 'superseded', name='growth_priority_status')


def upgrade() -> None:
    op.create_table(
        'growth_events',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('app_id', sa.UUID(), nullable=False),
        sa.Column('event_type', sa.String(length=100), nullable=False),
        sa.Column('severity', growth_event_severity, nullable=False, server_default='info'),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('source', sa.String(length=100), nullable=False),
        sa.Column('structured_payload', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['app_id'], ['apps.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_growth_events_app_id'), 'growth_events', ['app_id'], unique=False)
    op.create_index(op.f('ix_growth_events_severity'), 'growth_events', ['severity'], unique=False)
    op.create_index(op.f('ix_growth_events_created_at'), 'growth_events', ['created_at'], unique=False)
    op.create_index('idx_growth_events_app_created', 'growth_events', ['app_id', 'created_at'], unique=False)

    op.create_table(
        'growth_priorities',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('app_id', sa.UUID(), nullable=False),
        sa.Column('priority_rank', sa.Integer(), nullable=False),
        sa.Column('priority_score', sa.Float(), nullable=False),
        sa.Column('reason', sa.Text(), nullable=True),
        sa.Column('category', sa.String(length=100), nullable=True),
        sa.Column('linked_action_plan', sa.UUID(), nullable=True),
        sa.Column('status', growth_priority_status, nullable=False, server_default='active'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['app_id'], ['apps.id']),
        sa.ForeignKeyConstraint(['linked_action_plan'], ['action_plans.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_growth_priorities_app_id'), 'growth_priorities', ['app_id'], unique=False)
    op.create_index('idx_growth_priorities_app_status', 'growth_priorities', ['app_id', 'status'], unique=False)

    op.create_table(
        'growth_insights',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('app_id', sa.UUID(), nullable=False),
        sa.Column('insight_type', sa.String(length=100), nullable=False),
        sa.Column('summary', sa.Text(), nullable=False),
        sa.Column('confidence', sa.Float(), nullable=False, server_default='0.5'),
        sa.Column('supporting_events', postgresql.JSONB(astext_type=sa.Text()), server_default='[]', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('last_confirmed', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['app_id'], ['apps.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_growth_insights_app_id'), 'growth_insights', ['app_id'], unique=False)
    op.create_index('idx_growth_insights_app_type', 'growth_insights', ['app_id', 'insight_type'], unique=False)


def downgrade() -> None:
    op.drop_index('idx_growth_insights_app_type', table_name='growth_insights')
    op.drop_index(op.f('ix_growth_insights_app_id'), table_name='growth_insights')
    op.drop_table('growth_insights')

    op.drop_index('idx_growth_priorities_app_status', table_name='growth_priorities')
    op.drop_index(op.f('ix_growth_priorities_app_id'), table_name='growth_priorities')
    op.drop_table('growth_priorities')

    op.drop_index('idx_growth_events_app_created', table_name='growth_events')
    op.drop_index(op.f('ix_growth_events_created_at'), table_name='growth_events')
    op.drop_index(op.f('ix_growth_events_severity'), table_name='growth_events')
    op.drop_index(op.f('ix_growth_events_app_id'), table_name='growth_events')
    op.drop_table('growth_events')

    growth_priority_status.drop(op.get_bind(), checkfirst=True)
    growth_event_severity.drop(op.get_bind(), checkfirst=True)
