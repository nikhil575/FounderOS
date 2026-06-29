from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID
from datetime import datetime
from sqlalchemy.orm import Session

from .. import models
from . import deps
from ..services.gemini_service import gemini_service

router = APIRouter(prefix="/api/v1/launch-readiness", tags=["launch-readiness"])

class AppData(BaseModel):
    app_name: str
    package_name: Optional[str] = None
    version: Optional[str] = None
    description: Optional[str] = None
    permissions: Optional[list] = None
    privacy_policy_url: Optional[str] = None
    screenshots_count: Optional[int] = None
    category: Optional[str] = None
    # Additional fields as needed

class LaunchReadinessResponse(BaseModel):
    launch_score: int
    issues_found: list[str]
    recommendations: list[str]
    compliance_risks: list[str]
    optimization_opportunities: list[str]
    error: Optional[str] = None
    app_id: UUID
    analysis_id: UUID

@router.post("/analyze", response_model=LaunchReadinessResponse)
async def analyze_launch_readiness(
    app_data: AppData,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    """
    Analyze app launch readiness using AI and persist results
    """
    # Find existing app by name for current user, or create new one
    app = db.query(models.App).filter(
        models.App.name == app_data.app_name,
        models.App.user_id == current_user.id,
        models.App.status != "removed"  # Exclude soft-deleted apps
    ).first()

    if not app:
        # Create new app
        app = models.App(
            name=app_data.app_name,
            user_id=current_user.id
        )
        db.add(app)
        db.commit()
        db.refresh(app)

    # Convert Pydantic model to dict for Gemini service
    app_dict = app_data.model_dump(exclude_unset=True)

    # Analyze using Gemini AI
    result = await gemini_service.analyze_launch_readiness(app_dict)

    # Persist analysis results
    analysis = models.Analysis(
        app_id=app.id,
        user_id=current_user.id,
        triggered_by=models.AnalysisTrigger.manual,  # Assuming manual trigger for now
        launch_score=result.get("launch_score", 0),
        issues_found=str(result.get("issues_found", result.get("issues", []))),  # Convert list to JSON string
        recommendations=str(result.get("recommendations", [])),  # Convert list to JSON string
        compliance_risks=str(result.get("compliance_risks", [])),  # Convert list to JSON string
        optimization_opportunities=str(result.get("optimization_opportunities", [])),  # Convert list to JSON string
        raw_ai_response=str(result),  # Store raw response for debugging
        completed_at=datetime.utcnow()
    )

    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    # Update app status to 'live' if analysis score is good enough (optional business rule)
    # For now, we'll leave status unchanged as it should be managed separately

    # Return structured response
    return LaunchReadinessResponse(
        launch_score=result.get("launch_score", 0),
        issues_found=result.get("issues_found", result.get("issues", [])),
        recommendations=result.get("recommendations", []),
        compliance_risks=result.get("compliance_risks", []),
        optimization_opportunities=result.get("optimization_opportunities", []),
        error=result.get("error"),
        app_id=app.id,
        analysis_id=analysis.id
    )

@router.get("/health")
async def launch_readiness_health():
    """
    Health check for launch readiness service
    """
    return {
        "service": "launch-readiness",
        "status": "healthy" if gemini_service.model else "unconfigured",
        "gemini_configured": gemini_service.model is not None
    }