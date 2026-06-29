from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID

from .. import models
from ..api import deps
from ..services.founder_advisor_service import FounderAdvisorService

router = APIRouter(
    prefix="/api/v1/founder-advisor",
    tags=["founder-advisor"],
    responses={404: {"description": "Not found"}},
)


@router.post("/{app_id}", response_model=dict)
def get_founders_advice(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Generate founder's advice for an app based on stored data.
    Combines launch analysis, review intelligence, and competitor intelligence.
    Uses rule engine for priorities and Gemini for explanations.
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

    # Create service and generate advice
    advisor_service = FounderAdvisorService(db)
    # Note: In a real implementation, we would use await here since the service method is async
    # For simplicity in this synchronous context, we'll call it directly and handle the async nature
    import asyncio
    try:
        # Run the async function in an event loop
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        advice = loop.run_until_complete(
            advisor_service.generate_founders_advice(app_id, current_user.id)
        )
        loop.close()
    
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise

    return advice