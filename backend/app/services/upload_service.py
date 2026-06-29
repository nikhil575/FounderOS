import uuid
from pathlib import Path
from fastapi import UploadFile, HTTPException, status
from sqlalchemy.orm import Session
from .. import models


class UploadService:
    def __init__(self, uploads_dir: Path = Path("uploads")):
        self.uploads_dir = uploads_dir
        self.uploads_dir.mkdir(parents=True, exist_ok=True)

    def validate_extension(self, filename: str) -> bool:
        allowed_extensions = {'.apk', '.aab', '.ipa'}
        return any(filename.lower().endswith(ext) for ext in allowed_extensions)

    def save_file(self, upload_file: UploadFile, filename: str) -> str:
        # Generate a unique filename to avoid collisions
        uid = uuid.uuid4()
        storage_filename = f"{uid}_{filename}"
        storage_path = self.uploads_dir / storage_filename

        try:
            contents = upload_file.file.read()
            with open(storage_path, "wb") as f:
                f.write(contents)
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Could not save file: {str(e)}"
            )
        finally:
            upload_file.file.close()

        return str(storage_path)

    def create_app_upload_record(
        self, db: Session, app_id: uuid.UUID, user_id: uuid.UUID,
        filename: str, file_type: str, storage_path: str
    ) -> models.AppUpload:
        app_upload = models.AppUpload(
            app_id=app_id,
            user_id=user_id,
            filename=filename,
            file_type=file_type,
            storage_path=storage_path
        )
        db.add(app_upload)
        db.commit()
        db.refresh(app_upload)
        return app_upload