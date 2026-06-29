import psycopg2
from psycopg2.extras import RealDictCursor
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv('.env')

# Database connection parameters
database_url = os.getenv('DATABASE_URL', 'postgresql://postgres:1234@localhost:5433/founderos')
# Remove postgresql://
url_without_scheme = database_url.split('://')[1]
# Split into credentials and host/db
credentials, hostdb = url_without_scheme.split('@')
# Split credentials into user and password
DB_USER, DB_PASSWORD = credentials.split(':')
# Split hostdb into host, port, and db
host_port, DB_NAME = hostdb.split('/')
DB_HOST, DB_PORT = host_port.split(':')

def create_sync_tables():
    """Create sync_jobs and sync_logs tables."""
    conn = None
    try:
        # Connect to the database
        conn = psycopg2.connect(
            host=DB_HOST,
            port=DB_PORT,
            database=DB_NAME,
            user=DB_USER,
            password=DB_PASSWORD
        )
        conn.autocommit = True
        cursor = conn.cursor()

        # Create custom enums first
        cursor.execute("""
            DO $$ BEGIN
                CREATE TYPE synchostatus AS ENUM ('pending', 'in_progress', 'success', 'failed', 'retrying');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        """)

        cursor.execute("""
            DO $$ BEGIN
                CREATE TYPE synclogstatus AS ENUM ('started', 'success', 'failed');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        """)

        # Create sync_jobs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS sync_jobs (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                job_type VARCHAR(50) NOT NULL,
                store_account_id UUID REFERENCES store_accounts(id),
                store_app_id UUID REFERENCES store_apps(id),
                status synchostatus NOT NULL DEFAULT 'pending',
                priority INTEGER NOT NULL DEFAULT 0,
                scheduled_for TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
                started_at TIMESTAMP WITH TIME ZONE,
                completed_at TIMESTAMP WITH TIME ZONE,
                retry_count INTEGER NOT NULL DEFAULT 0,
                max_retries INTEGER NOT NULL DEFAULT 3,
                created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
            );
        """)

        # Create sync_logs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS sync_logs (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                sync_job_id UUID REFERENCES sync_jobs(id) ON DELETE CASCADE,
                status synclogstatus NOT NULL,
                message TEXT,
                error_details JSONB,
                data_fetched JSONB,
                created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
            );
        """)

        # Create indexes
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_sync_jobs_status ON sync_jobs(status);
        """)

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_sync_jobs_scheduled_for ON sync_jobs(scheduled_for);
        """)

        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_sync_logs_sync_job_id ON sync_logs(sync_job_id);
        """)

        print("Sync tables created successfully!")

    except Exception as e:
        print(f"Error creating sync tables: {e}")
        raise
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    create_sync_tables()