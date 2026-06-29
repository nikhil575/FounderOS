from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID
import asyncio

from .. import models
from ..api import deps
from ..schemas import (
    CompetitorCreate,
    CompetitorRead,
    CompetitorUpdate
)
from ..services.competitor_service import CompetitorService

router = APIRouter(
    prefix="/competitors",
    tags=["competitors"],
    responses={404: {"description": "Not found"}},
)


@router.post("/", response_model=CompetitorRead, status_code=status.HTTP_201_CREATED)
def create_competitor(
    *,
    db: Session = Depends(deps.get_db),
    competitor_in: CompetitorCreate,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Create a new competitor.
    """

    app = db.query(models.App).filter(
        models.App.id == competitor_in.app_id,
        models.App.user_id == current_user.id,
        models.App.status != "removed"
    ).first()

    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="App not found"
        )

    competitor = models.Competitor(
        **competitor_in.model_dump(),
        user_id=current_user.id
    )

    db.add(competitor)
    db.commit()
    db.refresh(competitor)

    return competitor


@router.get("/", response_model=List[CompetitorRead])
def read_competitors(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Get all competitors for an app.
    """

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

    competitors = (
        db.query(models.Competitor)
        .filter(models.Competitor.app_id == app_id)
        .offset(skip)
        .limit(limit)
        .all()
    )

    return competitors


@router.get("/{competitor_id}", response_model=CompetitorRead)
def read_competitor(
    *,
    db: Session = Depends(deps.get_db),
    competitor_id: UUID,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Get a competitor by ID.
    """

    competitor = db.query(models.Competitor).filter(
        models.Competitor.id == competitor_id,
        models.Competitor.user_id == current_user.id
    ).first()

    if not competitor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Competitor not found"
        )

    return competitor


@router.put("/{competitor_id}", response_model=CompetitorRead)
def update_competitor(
    *,
    db: Session = Depends(deps.get_db),
    competitor_id: UUID,
    competitor_in: CompetitorUpdate,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Update competitor.
    """

    competitor = db.query(models.Competitor).filter(
        models.Competitor.id == competitor_id,
        models.Competitor.user_id == current_user.id
    ).first()

    if not competitor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Competitor not found"
        )

    update_data = competitor_in.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(competitor, field, value)

    db.commit()
    db.refresh(competitor)

    return competitor


@router.delete("/{competitor_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_competitor(
    *,
    db: Session = Depends(deps.get_db),
    competitor_id: UUID,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Delete competitor.
    """

    competitor = db.query(models.Competitor).filter(
        models.Competitor.id == competitor_id,
        models.Competitor.user_id == current_user.id
    ).first()

    if not competitor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Competitor not found"
        )

    db.delete(competitor)
    db.commit()

    return None


@router.post("/{competitor_id}/snapshot")
def fetch_competitor_snapshot(
    *,
    db: Session = Depends(deps.get_db),
    competitor_id: UUID,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Fetch and store competitor snapshot.
    """

    competitor = db.query(models.Competitor).filter(
        models.Competitor.id == competitor_id,
        models.Competitor.user_id == current_user.id
    ).first()

    if not competitor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Competitor not found"
        )

    competitor_service = CompetitorService(db)

    try:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)

        snapshot = loop.run_until_complete(
            competitor_service.fetch_competitor_snapshot(
                competitor_id
            )
        )

        loop.close()

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch competitor snapshot: {str(e)}"
        )

    return {
        "message": "Competitor snapshot fetched successfully",
        "snapshot_id": str(snapshot.id),
        "fetched_at": (
            snapshot.fetched_at.isoformat()
            if snapshot.fetched_at
            else None
        )
    }