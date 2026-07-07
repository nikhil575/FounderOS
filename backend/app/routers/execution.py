"""Execution Engine API (Phase 4) — new endpoints only, nothing existing is
touched.

Routes (mounted under /api/v1):

    GET  /executions/types                     registry of execution types
    GET  /executions/{task_id}                 task + attempt history
    GET  /executions/{task_id}/result          latest result
    GET  /executions/{task_id}/logs            append-only audit trail
    POST /executions/{task_id}/run             execute one attempt now
    POST /executions/{task_id}/retry           re-queue a failed task
    POST /executions/{task_id}/cancel          cancel a not-yet-succeeded task
    POST /apps/{app_id}/executions             create (and queue) a task
    GET  /apps/{app_id}/executions             list tasks for an app
    GET  /apps/{app_id}/execution-history      history + aggregates
    GET  /apps/{app_id}/execution-candidates   suggestions from growth priorities
"""

import logging
from typing import List, Optional, cast
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from .. import models
from ..api import deps
from ..models.execution import ExecutionStatus, ExecutionTask
from ..schemas.execution import (
    AppExecutionHistory,
    ExecutionCandidate,
    ExecutionLogRead,
    ExecutionResultRead,
    ExecutionTaskCreate,
    ExecutionTaskDetail,
    ExecutionTaskRead,
    ExecutionTypeInfo,
)
from ..services.execution_history import ExecutionHistoryService
from ..services.execution_registry import REGISTRY, ExecutionType
from ..services.execution_service import ExecutionService, ExecutionServiceError
from .workspace import _get_owned_app

logger = logging.getLogger(__name__)

router = APIRouter(
    tags=["execution-engine"],
    responses={404: {"description": "Not found"}},
)


def _user_id(user: models.User) -> UUID:
    """User is a legacy Column-style model; its `id` types as Column[UUID]
    though it's a plain UUID at runtime."""
    return cast(UUID, user.id)


def _get_owned_task(db: Session, task_id: UUID, user: models.User) -> ExecutionTask:
    """Fetch a task scoped to its owner or 404 — mirrors _get_owned_app."""
    task = ExecutionHistoryService(db).get_task(task_id, _user_id(user))
    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Execution task not found or access denied",
        )
    return task


# -- registry ----------------------------------------------------------------


@router.get("/executions/types", response_model=List[ExecutionTypeInfo])
async def list_execution_types(
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> List[ExecutionTypeInfo]:
    """Every registered execution type with its effective template contract
    (DB override if active, else the code registry default)."""
    service = ExecutionService(db)
    infos: List[ExecutionTypeInfo] = []
    for etype in ExecutionType:
        template, version = service.resolve_template(etype)
        infos.append(
            ExecutionTypeInfo(
                execution_type=etype.value,
                variables=template.variables,
                required_variables=sorted(template.required_variables()),
                expected_schema=template.expected_schema,
                model_preference=template.model_preference,
                template_version=version,
                template_source=(
                    "registry" if template is REGISTRY.get(etype) else "database"
                ),
            )
        )
    return infos


# -- app-scoped --------------------------------------------------------------


@router.post(
    "/apps/{app_id}/executions",
    response_model=ExecutionTaskRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_execution_task(
    app_id: UUID,
    body: ExecutionTaskCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> ExecutionTask:
    """Create an execution task for an app (queued immediately unless
    auto_enqueue=false)."""
    app = _get_owned_app(db, app_id, current_user)
    try:
        return ExecutionService(db).create_task(
            app=app,
            user=current_user,
            execution_type=body.execution_type,
            priority=body.priority,
            input_context=body.input_context,
            metadata=body.metadata,
            generated_by=body.generated_by,
            auto_enqueue=body.auto_enqueue,
        )
    except ExecutionServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        )


@router.get("/apps/{app_id}/executions", response_model=List[ExecutionTaskRead])
async def list_execution_tasks(
    app_id: UUID,
    status_filter: Optional[ExecutionStatus] = Query(None, alias="status"),
    execution_type: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> List[ExecutionTask]:
    """Execution tasks for an app, newest first, with optional filters."""
    _get_owned_app(db, app_id, current_user)
    return ExecutionHistoryService(db).list_tasks(
        user_id=_user_id(current_user),
        app_id=app_id,
        status=status_filter,
        execution_type=execution_type,
        skip=skip,
        limit=limit,
    )


@router.get("/apps/{app_id}/execution-history", response_model=AppExecutionHistory)
async def get_execution_history(
    app_id: UUID,
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> AppExecutionHistory:
    """History + aggregates (by status / by type) for one app."""
    _get_owned_app(db, app_id, current_user)
    data = ExecutionHistoryService(db).app_history(app_id, limit=limit)
    return AppExecutionHistory(
        app_id=app_id,
        tasks=[ExecutionTaskRead.model_validate(t) for t in data["tasks"]],
        by_status=data["by_status"],
        by_type=data["by_type"],
    )


@router.get(
    "/apps/{app_id}/execution-candidates", response_model=List[ExecutionCandidate]
)
async def get_execution_candidates(
    app_id: UUID,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> List[ExecutionCandidate]:
    """Execution suggestions derived from the app's active growth priorities.
    Read-only: nothing is created until one is POSTed as a task."""
    app = _get_owned_app(db, app_id, current_user)
    return [
        ExecutionCandidate(**c) for c in ExecutionService(db).suggest_candidates(app)
    ]


# -- task-scoped ---------------------------------------------------------------


@router.get("/executions/{task_id}", response_model=ExecutionTaskDetail)
async def get_execution_task(
    task_id: UUID,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> ExecutionTask:
    """One task with its full attempt history."""
    return _get_owned_task(db, task_id, current_user)


@router.get("/executions/{task_id}/result", response_model=ExecutionResultRead)
async def get_execution_result(
    task_id: UUID,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> ExecutionResultRead:
    """Latest attempt's result for a task."""
    _get_owned_task(db, task_id, current_user)
    result = ExecutionHistoryService(db).latest_result(task_id)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No result yet — the task has not executed",
        )
    return ExecutionResultRead.model_validate(result)


@router.get("/executions/{task_id}/logs", response_model=List[ExecutionLogRead])
async def get_execution_logs(
    task_id: UUID,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> List[ExecutionLogRead]:
    """Append-only audit trail for a task, oldest first."""
    _get_owned_task(db, task_id, current_user)
    return [
        ExecutionLogRead.model_validate(row)
        for row in ExecutionHistoryService(db).task_logs(task_id)
    ]


@router.post("/executions/{task_id}/run", response_model=ExecutionTaskDetail)
async def run_execution_task(
    task_id: UUID,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> ExecutionTask:
    """Execute one attempt for a queued task right now, through the active
    engine (stub until Phase 5 installs Gemini)."""
    _get_owned_task(db, task_id, current_user)
    try:
        ExecutionService(db).run_task(task_id)
    except ExecutionServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(exc)
        )
    return _get_owned_task(db, task_id, current_user)


@router.post("/executions/{task_id}/retry", response_model=ExecutionTaskRead)
async def retry_execution_task(
    task_id: UUID,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> ExecutionTask:
    """Re-queue a failed task (consumes one of its retries)."""
    task = _get_owned_task(db, task_id, current_user)
    try:
        return ExecutionService(db).retry_task(task)
    except ExecutionServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(exc)
        )


@router.post("/executions/{task_id}/cancel", response_model=ExecutionTaskRead)
async def cancel_execution_task(
    task_id: UUID,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
) -> ExecutionTask:
    """Cancel a pending/queued/failed task."""
    task = _get_owned_task(db, task_id, current_user)
    try:
        return ExecutionService(db).cancel_task(task)
    except ExecutionServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(exc)
        )
