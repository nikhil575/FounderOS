"""
Submission Copilot API endpoints.
"""

from typing import Any, Dict, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models
from app.api import deps
from app.services.submission_copilot_service import SubmissionCopilotService

router = APIRouter()


@router.post("/analyze", response_model=Dict[str, Any])
def analyze_submission(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    store_version: Optional[str] = None,
    store_type: models.StoreType,
    audit_type: models.AuditType = models.AuditType.initial,
) -> Any:
    """
    Analyze app submission for a specific store.
    """
    # Find existing app by name for current user, or create new one
    app = db.query(models.App).filter(
        models.App.id == app_id
    ).first()

    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="App not found"
        )

    # Run submission audit
    from app.services import submission_copilot_service
    print(f"run_submission_audit type: {type(submission_copilot_service.run_submission_audit)}")
    print(f"run_submission_audit repr: {repr(submission_copilot_service.run_submission_audit)}")
    result = submission_copilot_service.run_submission_audit(
        app_id,
        store_version,
        store_type,
        {},  # TODO: Construct proper audit data from app and submission
        audit_type
    )

    return result


@router.get("/history/{app_id}", response_model=List[Dict[str, Any]])
def get_submission_history(
    *,
    db: Session = Depends(deps.get_db),
    app_id: UUID,
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Get submission history for an app.
    """
    # Verify app ownership
    app = db.query(models.App).filter(
        models.App.id == app_id,
        models.App.user_id == current_user.id
    ).first()

    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="App not found or access denied"
        )

    # Get submission audit history
    submission_audits = db.query(models.SubmissionAudit).filter(
        models.SubmissionAudit.app_id == app_id
    ).order_by(models.SubmissionAudit.created_at.desc()).all()

    # Convert to list of dicts
    history = []
    for audit in submission_audits:
        history.append({
            "id": audit.id,
            "app_id": audit.app_id,
            "store_version": audit.store_version,
            "store_type": audit.store_type,
            "audit_type": audit.audit_type,
            "status": audit.status,
            "started_at": audit.started_at,
            "completed_at": audit.completed_at,
            "created_at": audit.created_at,
            "updated_at": audit.updated_at
        })

    return history