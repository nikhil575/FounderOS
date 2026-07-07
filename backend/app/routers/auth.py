import time

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm, OAuth2PasswordBearer
from sqlalchemy.orm import Session
from datetime import timedelta
from jose import JWTError, jwt

from .. import models
from ..auth import (
    authenticate_user,
    create_access_token,
    get_password_hash,
    get_user_by_email,
    ACCESS_TOKEN_EXPIRE_MINUTES,
    SECRET_KEY,
    ALGORITHM,
)
from ..core.config import settings
from ..database import get_db
from ..schemas import UserCreate, UserRead, Token, TokenData

router = APIRouter(
    prefix="/auth",
    tags=["auth"],
    responses={404: {"description": "Not found"}},
)


@router.post("/register", response_model=UserRead)
def register_user(user: UserCreate, db: Session = Depends(get_db)):
    # Check if user already exists
    db_user = get_user_by_email(db, user.email)
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )
    # Create new user
    hashed_password = get_password_hash(user.password)
    db_user = models.User(
        email=user.email,
        hashed_password=hashed_password,
        full_name=user.full_name,
        is_active=True,
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user


@router.post("/login", response_model=Token)
def login_user(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/session", response_model=Token)
def create_service_session(db: Session = Depends(get_db)):
    """
    Issue a session token for the app's single service account.

    Frontend MVP has no per-user login yet, so this lets the client obtain a
    valid token without ever handling a password client-side: the service
    account's credentials live only in backend environment variables. The
    account is auto-provisioned on first call if it doesn't exist yet.
    """
    if not settings.SERVICE_ACCOUNT_EMAIL or not settings.SERVICE_ACCOUNT_PASSWORD:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Service account is not configured on this server.",
        )

    user = get_user_by_email(db, settings.SERVICE_ACCOUNT_EMAIL)
    if not user:
        user = models.User(
            email=settings.SERVICE_ACCOUNT_EMAIL,
            hashed_password=get_password_hash(settings.SERVICE_ACCOUNT_PASSWORD),
            full_name="FounderOS Service Account",
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}


# Short-lived in-process cache for the token-subject → User resolution.
# The JWT signature and expiry are still verified on every request; only the
# "does this user row exist" DB query is reused, so a deleted user keeps access
# for at most _USER_CACHE_TTL_SECONDS after deletion (there is no user-update
# endpoint, and login/register always query the DB directly). Entries are
# detached from their originating session; every consumer only reads column
# attributes (loaded at query time), never relationships.
_USER_CACHE_TTL_SECONDS = 60
_user_cache: dict[str, tuple[float, "models.User"]] = {}


def _get_user_cached(db: Session, email: str):
    entry = _user_cache.get(email)
    if entry and entry[0] > time.monotonic():
        return entry[1]
    user = get_user_by_email(db, email)
    if user is not None:
        db.expunge(user)
        _user_cache[email] = (time.monotonic() + _USER_CACHE_TTL_SECONDS, user)
    else:
        _user_cache.pop(email, None)
    return user


async def get_current_user(token: str = Depends(OAuth2PasswordBearer(tokenUrl="auth/login")), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        token_data = TokenData(email=email)
    except JWTError:
        raise credentials_exception
    user = _get_user_cached(db, email=email)
    if user is None:
        raise credentials_exception
    return user


# Example protected route
@router.get("/users/me", response_model=UserRead)
def read_users_me(current_user: UserRead = Depends(get_current_user)):
    return current_user
