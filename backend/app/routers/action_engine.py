from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID
from typing import Optional, List

from .. import models
from ..api import deps
from ..services.action_engine_service import ActionEngineService
from ..schemas import (
    StoreAssetsRequest,
    StoreAssetsResponse,
    ReleaseNotesRequest,
    ReleaseNotesResponse,
    ReviewResponsesRequest,
    ReviewResponsesResponse,
    LaunchPlanRequest,
    LaunchPlanResponse
)

router = APIRouter(
    tags=["action-engine"],
    responses={404: {"description": "Not found"}},
)


@router.post("/store-assets", response_model=StoreAssetsResponse)
async def get_store_assets(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Get asset suggestions for app stores based on app intelligence.
    """

    # Verify app ownership
    app = db.query(models.App).filter(
    models.App.id == app_id
    ).first()

    if not app:
        raise HTTPException(
            status_code=404,
            detail="App not found"
      )
    
    # Create service and generate store assets
    action_engine_service = ActionEngineService(db)
    result = await action_engine_service.store_assets(app_id)

    return StoreAssetsResponse(
        app_store=result["app_store"],
        google_play=result["google_play"],
        reasoning=result["reasoning"]
    )

@router.post("/release-notes", response_model=ReleaseNotesResponse)
async def get_release_notes(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    version: Optional[str] = None,
    release_type: Optional[str] = None,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Get release notes based on app intelligence.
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
            detail="App not found or access denied"
        )

    # Create service and generate release notes
    action_engine_service = ActionEngineService(db)
    result = await action_engine_service.release_notes(app_id, version, release_type)

    return ReleaseNotesResponse(
        release_notes=result["release_notes"],
        reasoning=result["reasoning"],
        key_changes=result["key_changes"]
    )


@router.post("/review-responses", response_model=ReviewResponsesResponse)
async def get_review_responses(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    review_ids: Optional[List[str]] = None,
    max_responses: Optional[int] = 5,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Get responses to app reviews based on review intelligence.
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
            detail="App not found or access denied"
        )

    # Create service and generate review responses
    action_engine_service = ActionEngineService(db)
    result = await action_engine_service.review_responses(app_id, review_ids, max_responses)

    return ReviewResponsesResponse(
        responses=result["responses"],
        reasoning=result["reasoning"]
    )


@router.post("/launch-plan", response_model=LaunchPlanResponse)
async def get_launch_plan(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    launch_type: Optional[str] = None,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Get a comprehensive launch plan based on app intelligence.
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
            detail="App not found or access denied"
        )

    # Create service and generate launch plan
    action_engine_service = ActionEngineService(db)
    result = await action_engine_service.launch_plan(app_id, launch_type)

    return LaunchPlanResponse(
        launch_plan=result["launch_plan"],
        reasoning=result["reasoning"],
        timeline=result["timeline"]
    )