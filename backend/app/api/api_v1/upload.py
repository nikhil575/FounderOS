from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
import uuid
from pathlib import Path

from ... import models
from ...services import upload_service, gemini_service
from ...routers import auth
from .. import deps

router = APIRouter()


@router.post("/{app_id}/upload", status_code=status.HTTP_201_CREATED)
async def upload_app_file(
    app_id: uuid.UUID,
    file: UploadFile = File(...),
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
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

    # Initialize upload service
    upload_svc = upload_service.UploadService()

    # Validate file extension
    if not upload_svc.validate_extension(file.filename):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file type. Allowed extensions: .apk, .aab, .ipa"
        )

    # Save file locally
    storage_path = upload_svc.save_file(file, file.filename)

    # Extract file type (extension)
    file_type = Path(file.filename).suffix.lower()
    if file_type not in {'.apk', '.aab', '.ipa'}:
        # This should not happen because of validation, but double-check
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file type"
        )

    # Create AppUpload record
    app_upload = upload_svc.create_app_upload_record(
        db=db,
        app_id=app_id,
        user_id=current_user.id,
        filename=file.filename,
        file_type=file_type,
        storage_path=storage_path
    )

    # Prepare data for Gemini analysis
    app_data = {
        "app_name": app.name,
        "filename": file.filename,
        "file_type": file_type,
        "storage_path": storage_path
    }

    # Run launch analysis using Gemini
    try:
        analysis_result = await gemini_service.gemini_service.analyze_launch_readiness(app_data)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Analysis failed: {str(e)}"
        )

    # Create Analysis record
    analysis = models.Analysis(
        app_id=app_id,
        user_id=current_user.id,
        triggered_by=models.AnalysisTrigger.manual,
        launch_score=analysis_result.get("launch_score"),
        issues_found=analysis_result.get("issues_found"),
        recommendations=analysis_result.get("recommendations"),
        compliance_risks=analysis_result.get("compliance_risks"),
        optimization_opportunities=analysis_result.get("optimization_opportunities"),
        raw_ai_response=analysis_result.get("raw_ai_response"),
        completed_at=analysis_result.get("completed_at")  # Note: the gemini service doesn't return completed_at
    )
    # If completed_at is not in the result, we set it to now
    if analysis.completed_at is None:
        from datetime import datetime
        analysis.completed_at = datetime.utcnow()

    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    return {
        "message": "File uploaded and analysis completed successfully",
        "app_upload_id": str(app_upload.id),
        "analysis_id": str(analysis.id)
    }