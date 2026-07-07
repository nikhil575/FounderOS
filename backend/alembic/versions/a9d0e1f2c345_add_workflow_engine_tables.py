"""Add workflow engine tables (Phase 5)

Revision ID: a9d0e1f2c345
Revises: f7b8c9d0a123
Create Date: 2026-07-05 18:00:00.000000

Additive only: four new tables (workflow_templates, workflow_instances,
workflow_steps, workflow_history) and three new enums. workflow_steps
references execution_tasks instead of duplicating any execution data.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'a9d0e1f2c345'
down_revision: Union[str, Sequence[str], None] = 'f7b8c9d0a123'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

workflow_status = sa.Enum(
    'pending', 'running', 'waiting_approval', 'completed', 'rejected',
    'failed', 'cancelled', name='workflow_status',
)
workflow_step_status = sa.Enum(
    'pending', 'running', 'succeeded', 'failed', 'skipped', 'waiting',
    name='workflow_step_status',
)
workflow_node_type = sa.Enum(
    'analysis', 'generation', 'validation', 'scoring', 'decision',
    'approval', 'notification', 'wait', name='workflow_node_type',
)


def upgrade() -> None:
    op.create_table(
        'workflow_templates',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('workflow_type', sa.String(length=100), nullable=False),
        sa.Column('version', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('definition', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('workflow_type', 'version', name='uq_workflow_templates_type_version'),
    )
    op.create_index(op.f('ix_workflow_templates_workflow_type'), 'workflow_templates', ['workflow_type'], unique=False)

    op.create_table(
        'workflow_instances',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('app_id', sa.UUID(), nullable=False),
        sa.Column('user_id', sa.UUID(), nullable=False),
        sa.Column('workflow_type', sa.String(length=100), nullable=False),
        sa.Column('template_version', sa.Integer(), nullable=False),
        sa.Column('status', workflow_status, nullable=False),
        sa.Column('context', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
        sa.Column('approval_package', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('decision_note', sa.Text(), nullable=True),
        sa.Column('decided_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failure_reason', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('finished_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['app_id'], ['apps.id']),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_workflow_instances_app_id'), 'workflow_instances', ['app_id'], unique=False)
    op.create_index(op.f('ix_workflow_instances_user_id'), 'workflow_instances', ['user_id'], unique=False)
    op.create_index(op.f('ix_workflow_instances_workflow_type'), 'workflow_instances', ['workflow_type'], unique=False)
    op.create_index('idx_workflow_instances_app_status', 'workflow_instances', ['app_id', 'status'], unique=False)

    op.create_table(
        'workflow_steps',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('instance_id', sa.UUID(), nullable=False),
        sa.Column('step_index', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('node_type', workflow_node_type, nullable=False),
        sa.Column('status', workflow_step_status, nullable=False),
        sa.Column('input', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
        sa.Column('output', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('execution_task_id', sa.UUID(), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('retry_count', sa.Integer(), nullable=False),
        sa.Column('error', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['instance_id'], ['workflow_instances.id']),
        sa.ForeignKeyConstraint(['execution_task_id'], ['execution_tasks.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('instance_id', 'step_index', name='uq_workflow_steps_index'),
    )
    op.create_index(op.f('ix_workflow_steps_instance_id'), 'workflow_steps', ['instance_id'], unique=False)

    op.create_table(
        'workflow_history',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('instance_id', sa.UUID(), nullable=False),
        sa.Column('event', sa.String(length=100), nullable=False),
        sa.Column('detail', postgresql.JSONB(astext_type=sa.Text()), server_default='{}', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['instance_id'], ['workflow_instances.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_workflow_history_instance_id'), 'workflow_history', ['instance_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_workflow_history_instance_id'), table_name='workflow_history')
    op.drop_table('workflow_history')

    op.drop_index(op.f('ix_workflow_steps_instance_id'), table_name='workflow_steps')
    op.drop_table('workflow_steps')

    op.drop_index('idx_workflow_instances_app_status', table_name='workflow_instances')
    op.drop_index(op.f('ix_workflow_instances_workflow_type'), table_name='workflow_instances')
    op.drop_index(op.f('ix_workflow_instances_user_id'), table_name='workflow_instances')
    op.drop_index(op.f('ix_workflow_instances_app_id'), table_name='workflow_instances')
    op.drop_table('workflow_instances')

    op.drop_index(op.f('ix_workflow_templates_workflow_type'), table_name='workflow_templates')
    op.drop_table('workflow_templates')

    workflow_node_type.drop(op.get_bind(), checkfirst=True)
    workflow_step_status.drop(op.get_bind(), checkfirst=True)
    workflow_status.drop(op.get_bind(), checkfirst=True)
