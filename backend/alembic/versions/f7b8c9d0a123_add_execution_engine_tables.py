"""Add execution engine tables (Phase 4)

Revision ID: f7b8c9d0a123
Revises: d4e5a6b92c58
Create Date: 2026-07-05 14:00:00.000000

Additive only: four new tables (execution_tasks, execution_results,
execution_templates, execution_logs) and one new enum. No existing table,
column, or index is touched.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'f7b8c9d0a123'
down_revision: Union[str, Sequence[str], None] = 'd4e5a6b92c58'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

execution_status = sa.Enum(
    'pending', 'queued', 'running', 'succeeded', 'failed', 'cancelled',
    name='execution_status',
)


def upgrade() -> None:
    op.create_table(
        'execution_tasks',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('app_id', sa.UUID(), nullable=False),
        sa.Column('user_id', sa.UUID(), nullable=False),
        sa.Column('execution_type', sa.String(length=100), nullable=False),
        sa.Column('priority', sa.Integer(), nullable=False),
        sa.Column('status', execution_status, nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('finished_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('input_context', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
        sa.Column('retry_count', sa.Integer(), nullable=False),
        sa.Column('max_retries', sa.Integer(), nullable=False),
        sa.Column('failure_reason', sa.Text(), nullable=True),
        sa.Column('duration_ms', sa.Integer(), nullable=True),
        sa.Column('generated_by', sa.String(length=50), nullable=False),
        sa.Column('template_version', sa.Integer(), nullable=False),
        sa.Column('metadata', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
        sa.ForeignKeyConstraint(['app_id'], ['apps.id']),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_execution_tasks_app_id'), 'execution_tasks', ['app_id'], unique=False)
    op.create_index(op.f('ix_execution_tasks_user_id'), 'execution_tasks', ['user_id'], unique=False)
    op.create_index(op.f('ix_execution_tasks_execution_type'), 'execution_tasks', ['execution_type'], unique=False)
    op.create_index('idx_execution_tasks_queue', 'execution_tasks', ['status', 'priority', 'created_at'], unique=False)
    op.create_index('idx_execution_tasks_app_status', 'execution_tasks', ['app_id', 'status'], unique=False)

    op.create_table(
        'execution_results',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('task_id', sa.UUID(), nullable=False),
        sa.Column('attempt', sa.Integer(), nullable=False),
        sa.Column('succeeded', sa.Boolean(), nullable=False),
        sa.Column('output', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('raw_output', sa.Text(), nullable=True),
        sa.Column('error', sa.Text(), nullable=True),
        sa.Column('engine', sa.String(length=50), nullable=False),
        sa.Column('model_used', sa.String(length=100), nullable=True),
        sa.Column('duration_ms', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['task_id'], ['execution_tasks.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('task_id', 'attempt', name='uq_execution_results_attempt'),
    )
    op.create_index(op.f('ix_execution_results_task_id'), 'execution_results', ['task_id'], unique=False)

    op.create_table(
        'execution_templates',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('execution_type', sa.String(length=100), nullable=False),
        sa.Column('version', sa.Integer(), nullable=False),
        sa.Column('system_prompt', sa.Text(), nullable=False),
        sa.Column('user_prompt', sa.Text(), nullable=False),
        sa.Column('variables', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
        sa.Column('expected_schema', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
        sa.Column('model_preference', sa.String(length=100), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('execution_type', 'version', name='uq_execution_templates_type_version'),
    )
    op.create_index(op.f('ix_execution_templates_execution_type'), 'execution_templates', ['execution_type'], unique=False)

    op.create_table(
        'execution_logs',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('task_id', sa.UUID(), nullable=False),
        sa.Column('level', sa.String(length=20), nullable=False),
        sa.Column('event', sa.String(length=100), nullable=False),
        sa.Column('detail', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['task_id'], ['execution_tasks.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_execution_logs_task_id'), 'execution_logs', ['task_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_execution_logs_task_id'), table_name='execution_logs')
    op.drop_table('execution_logs')

    op.drop_index(op.f('ix_execution_templates_execution_type'), table_name='execution_templates')
    op.drop_table('execution_templates')

    op.drop_index(op.f('ix_execution_results_task_id'), table_name='execution_results')
    op.drop_table('execution_results')

    op.drop_index('idx_execution_tasks_app_status', table_name='execution_tasks')
    op.drop_index('idx_execution_tasks_queue', table_name='execution_tasks')
    op.drop_index(op.f('ix_execution_tasks_execution_type'), table_name='execution_tasks')
    op.drop_index(op.f('ix_execution_tasks_user_id'), table_name='execution_tasks')
    op.drop_index(op.f('ix_execution_tasks_app_id'), table_name='execution_tasks')
    op.drop_table('execution_tasks')

    execution_status.drop(op.get_bind(), checkfirst=True)
