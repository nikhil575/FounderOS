"""add_sync_infrastructure_tables

Revision ID: 934d13ab067a
Revises: 7ee10d3dd1f7
Create Date: 2026-06-16 09:32:00.222929

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = '934d13ab067a'
down_revision: Union[str, Sequence[str], None] = '7ee10d3dd1f7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Create sync_jobs table
    op.create_table(
        'sync_jobs',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('job_type', sa.String(length=50), nullable=False),
        sa.Column('store_account_id', sa.UUID(), nullable=True),
        sa.Column('store_app_id', sa.UUID(), nullable=True),
        sa.Column('status', sa.Enum('pending', 'in_progress', 'success', 'failed', 'retrying', name='synchostatus'), nullable=False),
        sa.Column('priority', sa.Integer(), nullable=False, default=0),
        sa.Column('scheduled_for', sa.DateTime(timezone=True), nullable=False, server_default=sa.text('now()')),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('retry_count', sa.Integer(), nullable=False, default=0),
        sa.Column('max_retries', sa.Integer(), nullable=False, default=3),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.text('now()')),
        sa.ForeignKeyConstraint(['store_account_id'], ['store_accounts.id'], ),
        sa.ForeignKeyConstraint(['store_app_id'], ['store_apps.id'], ),
        sa.PrimaryKeyConstraint('id')
    )

    # Create sync_logs table
    op.create_table(
        'sync_logs',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('sync_job_id', sa.UUID(), nullable=False),
        sa.Column('status', sa.Enum('started', 'success', 'failed', name='synclogstatus'), nullable=False),
        sa.Column('message', sa.Text(), nullable=True),
        sa.Column('error_details', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('data_fetched', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.text('now()')),
        sa.ForeignKeyConstraint(['sync_job_id'], ['sync_jobs.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )

    # Create indexes for better performance
    op.create_index('idx_sync_jobs_status', 'sync_jobs', ['status'])
    op.create_index('idx_sync_jobs_scheduled_for', 'sync_jobs', ['scheduled_for'])
    op.create_index('idx_sync_logs_sync_job_id', 'sync_logs', ['sync_job_id'])


def downgrade() -> None:
    """Downgrade schema."""
    # Drop indexes
    op.drop_index('idx_sync_logs_sync_job_id', table_name='sync_logs')
    op.drop_index('idx_sync_jobs_scheduled_for', table_name='sync_jobs')
    op.drop_index('idx_sync_jobs_status', table_name='sync_jobs')

    # Drop tables
    op.drop_table('sync_logs')
    op.drop_table('sync_jobs')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS synclogstatus')
    op.execute('DROP TYPE IF EXISTS synchostatus')
