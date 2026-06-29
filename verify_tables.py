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

def verify_tables():
    """Verify that sync tables exist."""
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
        cursor = conn.cursor(cursor_factory=RealDictCursor)

        # Check if sync_jobs table exists
        cursor.execute("""
            SELECT EXISTS (
                SELECT FROM information_schema.tables
                WHERE table_name = 'sync_jobs'
            );
        """)
        sync_jobs_exists = cursor.fetchone()['exists']

        # Check if sync_logs table exists
        cursor.execute("""
            SELECT EXISTS (
                SELECT FROM information_schema.tables
                WHERE table_name = 'sync_logs'
            );
        """)
        sync_logs_exists = cursor.fetchone()['exists']

        print(f"sync_jobs table exists: {sync_jobs_exists}")
        print(f"sync_logs table exists: {sync_logs_exists}")

        if sync_jobs_exists and sync_logs_exists:
            print("All sync tables created successfully!")
        else:
            print("Some tables are missing!")

        # Show table structures
        if sync_jobs_exists:
            print("\nsync_jobs table structure:")
            cursor.execute("""
                SELECT column_name, data_type, is_nullable, column_default
                FROM information_schema.columns
                WHERE table_name = 'sync_jobs'
                ORDER BY ordinal_position;
            """)
            for row in cursor.fetchall():
                print(f"  {row['column_name']}: {row['data_type']} ({'NULL' if row['is_nullable'] == 'YES' else 'NOT NULL'})")

        if sync_logs_exists:
            print("\nsync_logs table structure:")
            cursor.execute("""
                SELECT column_name, data_type, is_nullable, column_default
                FROM information_schema.columns
                WHERE table_name = 'sync_logs'
                ORDER BY ordinal_position;
            """)
            for row in cursor.fetchall():
                print(f"  {row['column_name']}: {row['data_type']} ({'NULL' if row['is_nullable'] == 'YES' else 'NOT NULL'})")

    except Exception as e:
        print(f"Error verifying tables: {e}")
        raise
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    verify_tables()