"""
Apps API endpoints.
"""

from typing import Any, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app import models
from app.api import deps
from app.routers import auth
from app.schemas import AppRead, AppCreate, AppUpdate
# 
router = APIRouter()


@router.post("/", response_model=AppRead, status_code=status.HTTP_201_CREATED)
def create_app(
    *,
    db: Session = Depends(deps.get_db),
    app_in: AppCreate,
    current_user: models.User = Depends(auth.get_current_user),
) -> Any:
    """
    Create new app.
    """
    app = models.App(
        **app_in.model_dump(),
        user_id=current_user.id
    )
    db.add(app)
    db.commit()
    db.refresh(app)
    return app


@router.get("/", response_model=List[AppRead])
def read_apps(
    *,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    search: Optional[str] = Query(None, description="Search by app name"),
) -> Any:
    """
    Retrieve apps with pagination and search.
    """
    query = db.query(models.App).filter(models.App.user_id == current_user.id)

    if search:
        query = query.filter(models.App.name.ilike(f"%{search}%"))

    apps = query.offset(skip).limit(limit).all()
    return apps


@router.get("/{app_id}", response_model=AppRead)
def read_app(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    current_user: models.User = Depends(deps.get_current_user),
) -> Any:
    """
    Get app by ID.
    """
    app = db.query(models.App).filter(
        models.App.id == app_id,
        models.App.user_id == current_user.id
    ).first()

    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="App not found"
        )
    return app


@router.put("/{app_id}", response_model=AppRead)
def update_app(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    app_in: AppUpdate,
    current_user: models.User = Depends(deps.get_current_user),
) -> Any:
    """
    Update app.
    """
    app = db.query(models.App).filter(
        models.App.id == app_id,
        models.App.user_id == current_user.id
    ).first()

    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="App not found"
        )

    update_data = app_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(app, field, value)

    db.add(app)
    db.commit()
    db.refresh(app)
    return app


@router.delete("/{app_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_app(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    current_user: models.User = Depends(deps.get_current_user),
) -> None:
    """
    Delete app (soft delete by setting status to 'removed').
    """
    app = db.query(models.App).filter(
        models.App.id == app_id,
        models.App.user_id == current_user.id
    ).first()

    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="App not found"
        )

    # Soft delete
    app.status = "removed"
    db.add(app)
    db.commit()

    return None