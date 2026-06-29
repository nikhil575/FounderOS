from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID

from app import models
from app.api import deps
from app.schemas import (
    AppCreate,
    AppRead,
    AppUpdate,
    AnalysisRead
)

router = APIRouter(
    prefix="/api/v1/apps",
    tags=["apps"],
    responses={404: {"description": "Not found"}},
)


@router.post("/", response_model=AppRead, status_code=status.HTTP_201_CREATED)
def create_app(
    *,
    db: Session = Depends(deps.get_db),
    app_in: AppCreate,
    current_user: models.User = Depends(deps.get_current_user)
):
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
    search: Optional[str] = Query(None, description="Search by app name")
):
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
    current_user: models.User = Depends(deps.get_current_user)
):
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
    current_user: models.User = Depends(deps.get_current_user)
):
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
    current_user: models.User = Depends(deps.get_current_user)
):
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


@router.get("/{app_id}/analyses", response_model=list[schemas.AnalysisRead])
def read_app_analyses(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Retrieve analyses for a specific app with pagination.
    """
    # Verify app ownership
    app = db.query(models.App).filter(
        models.App.id == app_id,
        models.App.user_id == current_user.id,
        models.App.status != "removed"
    ).first()

    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="App not found"
        )

    analyses = db.query(models.Analysis).filter(
        models.Analysis.app_id == app_id
    ).order_by(models.Analysis.created_at.desc()).offset(skip).limit(limit).all()

    return analyses


@router.get("/{app_id}/analyses/{analysis_id}", response_model=schemas.AnalysisRead)
def read_analysis(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    analysis_id: UUID,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Get a specific analysis by ID for an app.
    """
    # Verify app ownership
    app = db.query(models.App).filter(
        models.App.id == app_id,
        models.App.user_id == current_user.id,
        models.App.status != "removed"
    ).first()

    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="App not found"
        )

    analysis = db.query(models.Analysis).filter(
        models.Analysis.id == analysis_id,
        models.Analysis.app_id == app_id
    ).first()

    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found"
        )

    return analysis