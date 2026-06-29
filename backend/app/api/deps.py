from sqlalchemy.orm import Session
from ..database import SessionLocal
from ..routers.auth import get_current_user


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()