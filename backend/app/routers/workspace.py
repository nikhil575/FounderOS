"""AI Growth Workspace endpoints.

The workspace is the permanent intelligence layer for an app: its AI memory,
growth score history, and the structured action plans generated from every
AI analysis.
"""

import logging
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import models
from ..api import deps
from ..schemas.workspace import (
    ActionPlanRead,
    ActionPlanUpdate,
    GrowthHistoryResponse,
    GrowthScoreRead,
    WorkspaceResponse,
)
from ..services.action_plan_service import ActionPlanService
from ..services.growth_score_service import GrowthScoreService
from ..services.workspace_service import WorkspaceService

logger = logging.getLogger(__name__)

router = APIRouter(
    tags=["workspace"],
    responses={404: {"description": "Not found"}},
)


def _get_owned_app(db: Session, app_id: UUID, user: models.User) -> models.App:
    app = (
        db.query(models.App)
        .filter(
            models.App.id == app_id,
            models.App.user_id == user.id,
            models.App.status != models.AppStatus.removed,
        )
        .first()
    )
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="App not found or access denied",
        )
    return app


@router.get("/apps/{app_id}/workspace", response_model=WorkspaceResponse)
async def get_workspace(
    app_id: UUID,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> WorkspaceResponse:
    """The app's full AI Growth Workspace: memory, latest growth score,
    open/completed tasks and a history summary."""
    _get_owned_app(db, app_id, current_user)
    data = WorkspaceService(db).get_workspace(app_id)
    return WorkspaceResponse(app_id=app_id, **data)


@router.get("/apps/{app_id}/actions", response_model=List[ActionPlanRead])
async def list_actions(
    app_id: UUID,
    status_filter: Optional[models.ActionPlanStatus] = None,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> List[models.ActionPlan]:
    """All action plans for an app, optionally filtered by status
    (?status_filter=pending|in_progress|completed|dismissed)."""
    _get_owned_app(db, app_id, current_user)
    return ActionPlanService(db).list_for_app(app_id, status=status_filter)


@router.patch("/actions/{action_id}", response_model=ActionPlanRead)
async def update_action(
    action_id: UUID,
    payload: ActionPlanUpdate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> models.ActionPlan:
    """Update an action plan's status: mark complete, dismiss, start, or reopen."""
    service = ActionPlanService(db)
    plan = service.get(action_id)
    if plan is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Action plan not found"
        )
    _get_owned_app(db, plan.app_id, current_user)

    try:
        plan = service.update_status(plan, models.ActionPlanStatus(payload.status.value))
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Failed to update action plan %s", action_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update action plan",
        )
    db.refresh(plan)
    return plan


@router.get("/apps/{app_id}/growth-history", response_model=GrowthHistoryResponse)
async def get_growth_history(
    app_id: UUID,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> GrowthHistoryResponse:
    """Full growth score history (newest first) with an overall trend."""
    _get_owned_app(db, app_id, current_user)
    service = GrowthScoreService(db)
    snapshots = service.history(app_id)
    return GrowthHistoryResponse(
        app_id=app_id,
        scores=[GrowthScoreRead.model_validate(s) for s in snapshots],
        trend=service.trend(snapshots),
    )
