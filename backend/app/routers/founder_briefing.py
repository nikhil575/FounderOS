from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID

from .. import models
from ..api import deps
from ..services.founder_briefing_service import FounderBriefingService

router = APIRouter(
    prefix="/api/v1/founder-briefing",
    tags=["founder-briefing"],
    responses={404: {"description": "Not found"}},
)


@router.get("/{app_id}", response_model=dict)
def get_founders_briefing(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Generate and return a founder's briefing for an app.
    Combines launch analysis, review intelligence, and competitor updates.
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

    # Create service and generate briefing
    briefing_service = FounderBriefingService(db)
    # Note: In a real implementation, we would use await here since the service method is async
    # For simplicity in this synchronous context, we'll call it directly and handle the async nature
    import asyncio
    try:
        # Run the async function in an event loop
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        briefing = loop.run_until_complete(
            briefing_service.generate_founders_briefing(app_id, current_user.id)
        )
        loop.close()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate founder briefing: {str(e)}"
        )

    return briefing