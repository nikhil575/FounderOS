"""Workflow Automation API (Phase 5) — new endpoints only.

Routes (mounted under /api/v1):

    GET  /workflows/types                    registry of workflow types
    GET  /workflows/{id}                     instance + steps
    GET  /workflows/{id}/progress            compact progress view
    GET  /workflows/{id}/history             append-only event trail
    POST /workflows/{id}/approve             founder approves the package
    POST /workflows/{id}/reject              founder rejects the package
    POST /workflows/{id}/cancel              cancel a non-terminal workflow
    POST /apps/{app_id}/workflows            start a workflow
    GET  /apps/{app_id}/workflows            list an app's workflows
"""

import logging
from typing import List, cast
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from .. import models
from ..api import deps
from ..models.workflow import WorkflowInstance
from ..schemas.workflow import (
    WorkflowCreate,
    WorkflowDecision,
    WorkflowHistoryRead,
    WorkflowInstanceDetail,
    WorkflowInstanceRead,
    WorkflowNodeInfo,
    WorkflowProgress,
    WorkflowTypeInfo,
)
from ..services.workflow_engine import (
    WorkflowEngine,
    WorkflowEngineError,
    WorkflowQueryService,
)
from ..services.workflow_registry import WORKFLOW_REGISTRY, WorkflowType
from .workspace import _get_owned_app

logger = logging.getLogger(__name__)

router = APIRouter(
    tags=["workflows"],
    responses={404: {"description": "Not found"}},
)


def _user_id(user: models.User) -> UUID:
    """User is a legacy Column-style model; its `id` types as Column[UUID]
    though it's a plain UUID at runtime."""
    return cast(UUID, user.id)


def _get_owned_instance(
    db: Session, instance_id: UUID, user: models.User
) -> WorkflowInstance:
    instance = WorkflowQueryService(db).get_owned(instance_id, _user_id(user))
    if instance is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workflow not found or access denied",
        )
    return instance


# -- registry ------------------------------------------------------------------


@router.get("/workflows/types", response_model=List[WorkflowTypeInfo])
async def list_workflow_types(
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> List[WorkflowTypeInfo]:
    """Every registered workflow type with its effective node sequence."""
    engine = WorkflowEngine(db)
    infos: List[WorkflowTypeInfo] = []
    for wtype in WorkflowType:
        definition, version = engine.resolve_definition(wtype)
        infos.append(
            WorkflowTypeInfo(
                workflow_type=wtype.value,
                name=definition.name,
                description=definition.description,
                version=version,
                template_source=(
                    "registry"
                    if definition is WORKFLOW_REGISTRY.get(wtype)
                    else "database"
                ),
                nodes=[
                    WorkflowNodeInfo(
                        name=n.name, node_type=n.node_type.value, config=n.config
                    )
                    for n in definition.nodes
                ],
            )
        )
    return infos


# -- app-scoped ------------------------------------------------------------------


@router.post(
    "/apps/{app_id}/workflows",
    response_model=WorkflowInstanceDetail,
    status_code=status.HTTP_201_CREATED,
)
async def start_workflow(
    app_id: UUID,
    body: WorkflowCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> WorkflowInstance:
    """Start a workflow. With auto_advance (default) it runs immediately up
    to the approval gate and returns parked as waiting_approval."""
    app = _get_owned_app(db, app_id, current_user)
    engine = WorkflowEngine(db)
    try:
        instance = engine.create_instance(
            app=app,
            user=current_user,
            workflow_type=body.workflow_type,
            inputs=body.inputs,
        )
        if body.auto_advance:
            instance = engine.advance(instance)
    except WorkflowEngineError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        )
    return _get_owned_instance(db, cast(UUID, instance.id), current_user)


@router.get("/apps/{app_id}/workflows", response_model=List[WorkflowInstanceRead])
async def list_workflows(
    app_id: UUID,
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> List[WorkflowInstance]:
    """Workflows for an app, newest first."""
    _get_owned_app(db, app_id, current_user)
    return WorkflowQueryService(db).list_for_app(app_id, limit=limit)


# -- instance-scoped ----------------------------------------------------------------


@router.get("/workflows/{instance_id}", response_model=WorkflowInstanceDetail)
async def get_workflow(
    instance_id: UUID,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> WorkflowInstance:
    """One workflow with its full step list."""
    return _get_owned_instance(db, instance_id, current_user)


@router.get("/workflows/{instance_id}/progress", response_model=WorkflowProgress)
async def get_workflow_progress(
    instance_id: UUID,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> WorkflowProgress:
    """Compact progress view (for polling)."""
    instance = _get_owned_instance(db, instance_id, current_user)
    data = WorkflowQueryService(db).progress(instance)
    return WorkflowProgress(instance_id=instance_id, **data)


@router.get(
    "/workflows/{instance_id}/history", response_model=List[WorkflowHistoryRead]
)
async def get_workflow_history(
    instance_id: UUID,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> List[WorkflowHistoryRead]:
    """Append-only event trail, oldest first."""
    _get_owned_instance(db, instance_id, current_user)
    return [
        WorkflowHistoryRead.model_validate(row)
        for row in WorkflowQueryService(db).history(instance_id)
    ]


@router.post("/workflows/{instance_id}/approve", response_model=WorkflowInstanceRead)
async def approve_workflow(
    instance_id: UUID,
    body: WorkflowDecision,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> WorkflowInstance:
    """Founder approves the prepared package → workflow completed. Applying
    the approved content to the stores remains a manual founder action."""
    instance = _get_owned_instance(db, instance_id, current_user)
    try:
        return WorkflowEngine(db).approve(instance, body.note)
    except WorkflowEngineError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))


@router.post("/workflows/{instance_id}/reject", response_model=WorkflowInstanceRead)
async def reject_workflow(
    instance_id: UUID,
    body: WorkflowDecision,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> WorkflowInstance:
    """Founder rejects the prepared package → workflow rejected."""
    instance = _get_owned_instance(db, instance_id, current_user)
    try:
        return WorkflowEngine(db).reject(instance, body.note)
    except WorkflowEngineError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))


@router.post("/workflows/{instance_id}/cancel", response_model=WorkflowInstanceRead)
async def cancel_workflow(
    instance_id: UUID,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> WorkflowInstance:
    """Cancel a non-terminal workflow."""
    instance = _get_owned_instance(db, instance_id, current_user)
    try:
        return WorkflowEngine(db).cancel(instance)
    except WorkflowEngineError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
