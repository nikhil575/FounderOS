from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID

from .. import models
from ..api import deps
from ..schemas import (
    ReviewIntelligenceRead
)
from ..services.review_intelligence_service import ReviewIntelligenceService

router = APIRouter(
    prefix="/api/v1/reviews",
    tags=["reviews"],
    responses={404: {"description": "Not found"}},
)


@router.post("/analyze/{app_id}", response_model=dict)
def analyze_reviews(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Analyze reviews for an app and store the intelligence results.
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

    # Create service and analyze reviews
    review_service = ReviewIntelligenceService(db)
    # Note: In a real implementation, we would use await here since the service method is async
    # For simplicity in this synchronous context, we'll call it directly and handle the async nature
    import asyncio
    try:
        # Run the async function in an event loop
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        review_intelligence = loop.run_until_complete(
            review_service.analyze_app_reviews(app_id)
        )
        loop.close()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to analyze reviews: {str(e)}"
        )

    return {
        "message": "Review analysis completed successfully",
        "review_intelligence_id": str(review_intelligence.id),
        "analyzed_at": review_intelligence.created_at.isoformat()
    }


@router.get("/intelligence/{app_id}", response_model=ReviewIntelligenceRead)
def get_review_intelligence(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Get the latest review intelligence for an app.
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

    # Get the most recent review intelligence for this app
    review_intelligence = db.query(models.ReviewIntelligence).filter(
        models.ReviewIntelligence.app_id == app_id
    ).order_by(models.ReviewIntelligence.created_at.desc()).first()

    if not review_intelligence:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No review intelligence found for this app"
        )

    return review_intelligence