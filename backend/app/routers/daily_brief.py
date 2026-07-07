"""Daily Brief endpoint — today's brief, generated automatically if missing."""

import logging
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import models
from ..api import deps
from ..schemas.daily_brief import DailyBriefResponse
from ..services.daily_brief_service import DailyBriefService
from .workspace import _get_owned_app

logger = logging.getLogger(__name__)

router = APIRouter(
    tags=["daily-brief"],
    responses={404: {"description": "Not found"}},
)


@router.get("/apps/{app_id}/daily-brief", response_model=DailyBriefResponse)
async def get_daily_brief(
    app_id: UUID,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> DailyBriefResponse:
    """Today's Daily Brief for the app.

    Served from cache while fresh; regenerated automatically when it has
    expired (one brief per day) or a newer analysis has invalidated it.
    """
    _get_owned_app(db, app_id, current_user)
    try:
        brief, cached = await DailyBriefService(db).get_or_generate(app_id)
    except Exception:
        logger.exception("Failed to produce daily brief for app %s", app_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate the daily brief",
        )

    return DailyBriefResponse(
        id=brief.id,
        app_id=brief.app_id,
        cached=cached,
        **brief.brief_json,
    )
