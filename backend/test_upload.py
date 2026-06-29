import io
import uuid
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from main import app
from db.database import Base
from db import models
from app.routers import auth
from app.api import deps

# Create an in-memory SQLite database for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create the tables
Base.metadata.create_all(bind=engine)

# Override the get_db dependency
def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[deps.get_db] = override_get_db

# Override the get_current_user dependency for testing
def override_get_current_user():
    # Return a mock user
    return models.User(
        id=uuid.uuid4(),
        email="test@example.com",
        hashed_password="hashedpassword",
        full_name="Test User",
        role=models.UserRole.developer,
        is_active=True,
    )

app.dependency_overrides[auth.get_current_user] = override_get_current_user

client = TestClient(app)

def test_upload_endpoint():
    # Create a test app owned by the test user
    db = TestingSessionLocal()
    try:
        # We need to get the user from the override, but we can also create it in the db
        # For simplicity, we'll use the override user's id
        user_id = uuid.uuid4()  # This should match the override, but we'll use the same as in the override
        # Actually, we can get the user from the override function, but let's just create a user in the db for the test
        # We'll create a user and an app
        user = models.User(
            id=user_id,
            email="test@example.com",
            hashed_password="hashedpassword",
            full_name="Test User",
            role=models.UserRole.developer,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        test_app = models.App(
            id=uuid.uuid4(),
            user_id=user.id,
            name="Test App",
            status=models.AppStatus.draft,
        )
        db.add(test_app)
        db.commit()
        db.refresh(test_app)
    finally:
        db.close()

    # Prepare a mock file
    file_content = b"fake apk content"
    file = io.BytesIO(file_content)
    file.name = "test.apk"

    # Make the request
    response = client.post(
        f"/apps/{test_app.id}/upload",
        files={"file": ("test.apk", file, "application/vnd.android.package-archive")},
    )

    print(f"Response status: {response.status_code}")
    print(f"Response body: {response.json()}")

    # Assertions
    assert response.status_code == 201
    data = response.json()
    assert "message" in data
    assert data["message"] == "File uploaded and analysis completed successfully"
    assert "app_upload_id" in data
    assert "analysis_id" in data
    # Check that the IDs are valid UUIDs
    try:
        uuid.UUID(data["app_upload_id"])
        uuid.UUID(data["analysis_id"])
    except ValueError:
        assert False, "Invalid UUID in response"

    # Additionally, we can check that the records were created in the database
    db = TestingSessionLocal()
    try:
        # Check app_uploads table
        app_upload = db.query(models.AppUpload).filter(models.AppUpload.id == uuid.UUID(data["app_upload_id"])).first()
        assert app_upload is not None
        assert app_upload.filename == "test.apk"
        assert app_upload.file_type == ".apk"

        # Check analyses table
        analysis = db.query(models.Analysis).filter(models.Analysis.id == uuid.UUID(data["analysis_id"])).first()
        assert analysis is not None
        assert analysis.app_id == test_app.id
        assert analysis.user_id == user.id
    finally:
        db.close()

if __name__ == "__main__":
    test_upload_endpoint()
    print("All tests passed!")