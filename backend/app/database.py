from .core.config import settings
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from .models import Base

SQLALCHEMY_DATABASE_URL = settings.DATABASE_URL

engine = create_engine(SQLALCHEMY_DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create tables
# Base.metadata.create_all(bind=engine)  # We'll use Alembic for migrations, so we don't create tables here.

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()