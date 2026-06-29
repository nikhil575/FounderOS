from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app import models
from app.database import get_db
from app.schemas import (
    StoreAccountRead,
    StoreAppRead,
    StoreReviewRead,
    StoreRatingSnapshotRead,
    AppMetadataResponse,
    ReviewResponse,
    RatingSnapshotResponse,
    StoreEnum
)
from app.services.google_play_service import GooglePlayService
from app.services.app_store_service import AppStoreService

router = APIRouter(
    prefix="/api/v1/stores",
    tags=["stores"],
    responses={404: {"description": "Not found"}},
)

# Helper function to get store service based on store type
def get_store_service(store_type: StoreEnum, db: Session):
    if store_type == StoreEnum.google_play:
        return GooglePlayService(db)
    elif store_type == StoreEnum.app_store:
        return AppStoreService(db)
    else:
        raise HTTPException(status_code=400, detail="Unsupported store type")

# Google Play Routes
@router.get("/google/{account_id}/apps/{app_id}/metadata", response_model=AppMetadataResponse)
async def get_google_play_app_metadata(
    account_id: str,
    app_id: str,
    db: Session = Depends(get_db)
):
    """
    Get app metadata from Google Play Developer API.
    """
    # Verify the store account exists and is of type google_play
    store_account = db.query(models.StoreAccount).filter(
        models.StoreAccount.id == account_id,
        models.StoreAccount.store == StoreEnum.google_play.value
    ).first()
    if not store_account:
        raise HTTPException(status_code=404, detail="Google Play account not found")

    # Verify the store app exists and belongs to the account
    store_app = db.query(models.StoreApp).filter(
        models.StoreApp.id == app_id,
        models.StoreApp.account_id == account_id
    ).first()
    if not store_app:
        raise HTTPException(status_code=404, detail="Store app not found for this account")

    service = GooglePlayService(db)
    try:
        metadata = await service.get_app_metadata(store_account, store_app.external_app_id)
        return AppMetadataResponse(
            store=StoreEnum.google_play,
            external_app_id=store_app.external_app_id,
            name=metadata.get("name"),
            version=metadata.get("version_string")
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch app metadata: {str(e)}")

@router.get("/google/{account_id}/apps/{app_id}/reviews", response_model=List[ReviewResponse])
async def get_google_play_app_reviews(
    account_id: str,
    app_id: str,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """
    Get reviews from Google Play Developer API.
    """
    # Verify the store account exists and is of type google_play
    store_account = db.query(models.StoreAccount).filter(
        models.StoreAccount.id == account_id,
        models.StoreAccount.store == StoreEnum.google_play.value
    ).first()
    if not store_account:
        raise HTTPException(status_code=404, detail="Google Play account not found")

    # Verify the store app exists and belongs to the account
    store_app = db.query(models.StoreApp).filter(
        models.StoreApp.id == app_id,
        models.StoreApp.account_id == account_id
    ).first()
    if not store_app:
        raise HTTPException(status_code=404, detail="Store app not found for this account")

    service = GooglePlayService(db)
    try:
        reviews = await service.get_reviews(store_account, store_app.external_app_id, max_results=limit)
        # Convert to response format
        review_responses = []
        for review in reviews:
            review_responses.append(ReviewResponse(
                id="",  # We don't have an ID for the review in our system yet; we would need to store it first
                store_app_id=app_id,
                review_id=review.get("review_id", ""),
                author_name=review.get("author_name"),
                rating=review.get("rating"),
                title=review.get("title"),
                content=review.get("text", ""),
                version=review.get("version_code"),
                language=None,  # Not provided in the Google Play response we constructed
                created_at=review.get("last_updated"),  # This is when the review was last updated, not posted
                fetched_at=datetime.utcnow()
            ))
        return review_responses
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch reviews: {str(e)}")

@router.get("/google/{account_id}/apps/{app_id}/ratings", response_model=RatingSnapshotResponse)
async def get_google_play_app_ratings(
    account_id: str,
    app_id: str,
    db: Session = Depends(get_db)
):
    """
    Get ratings snapshot from Google Play Developer API.
    """
    # Verify the store account exists and is of type google_play
    store_account = db.query(models.StoreAccount).filter(
        models.StoreAccount.id == account_id,
        models.StoreAccount.store == StoreEnum.google_play.value
    ).first()
    if not store_account:
        raise HTTPException(status_code=404, detail="Google Play account not found")

    # Verify the store app exists and belongs to the account
    store_app = db.query(models.StoreApp).filter(
        models.StoreApp.id == app_id,
        models.StoreApp.account_id == account_id
    ).first()
    if not store_app:
        raise HTTPException(status_code=404, detail="Store app not found for this account")

    service = GooglePlayService(db)
    try:
        ratings = await service.get_ratings(store_account, store_app.external_app_id)
        return RatingSnapshotResponse(
            id="",  # We don't have an ID for the rating snapshot in our system yet
            store_app_id=app_id,
            rating_average=ratings.get("average_rating", 0.0),
            rating_count=ratings.get("total_ratings", 0),
            date=datetime.utcnow().date(),
            created_at=datetime.utcnow()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch ratings: {str(e)}")

# Apple App Store Routes
@router.get("/apple/{account_id}/apps/{app_id}/metadata", response_model=AppMetadataResponse)
async def get_apple_app_metadata(
    account_id: str,
    app_id: str,
    db: Session = Depends(get_db)
):
    """
    Get app metadata from Apple App Store Connect API.
    """
    # Verify the store account exists and is of type app_store
    store_account = db.query(models.StoreAccount).filter(
        models.StoreAccount.id == account_id,
        models.StoreAccount.store == StoreEnum.app_store.value
    ).first()
    if not store_account:
        raise HTTPException(status_code=404, detail="App Store account not found")

    # Verify the store app exists and belongs to the account
    store_app = db.query(models.StoreApp).filter(
        models.StoreApp.id == app_id,
        models.StoreApp.account_id == account_id
    ).first()
    if not store_app:
        raise HTTPException(status_code=404, detail="Store app not found for this account")

    service = AppStoreService(db)
    try:
        metadata = await service.get_app_metadata(store_account, store_app.external_app_id)
        return AppMetadataResponse(
            store=StoreEnum.app_store,
            external_app_id=store_app.external_app_id,
            name=metadata.get("name"),
            version=None  # We don't have version in the metadata we fetched; we might need to fetch it separately
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch app metadata: {str(e)}")

@router.get("/apple/{account_id}/apps/{app_id}/reviews", response_model=List[ReviewResponse])
async def get_apple_app_reviews(
    account_id: str,
    app_id: str,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """
    Get reviews from Apple App Store Connect API.
    """
    # Verify the store account exists and is of type app_store
    store_account = db.query(models.StoreAccount).filter(
        models.StoreAccount.id == account_id,
        models.StoreAccount.store == StoreEnum.app_store.value
    ).first()
    if not store_account:
        raise HTTPException(status_code=404, detail="App Store account not found")

    # Verify the store app exists and belongs to the account
    store_app = db.query(models.StoreApp).filter(
        models.StoreApp.id == app_id,
        models.StoreApp.account_id == account_id
    ).first()
    if not store_app:
        raise HTTPException(status_code=404, detail="Store app not found for this account")

    service = AppStoreService(db)
    try:
        reviews = await service.get_reviews(store_account, store_app.external_app_id, limit=limit)
        # Convert to response format (note: the service returns an empty list for now)
        review_responses = []
        for review in reviews:
            review_responses.append(ReviewResponse(
                id="",
                store_app_id=app_id,
                review_id=review.get("review_id", ""),
                author_name=review.get("author_name"),
                rating=review.get("rating"),
                title=review.get("title"),
                content=review.get("content", ""),
                version=review.get("version"),
                language=review.get("language"),
                created_at=review.get("created_at"),
                fetched_at=datetime.utcnow()
            ))
        return review_responses
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch reviews: {str(e)}")

@router.get("/apple/{account_id}/apps/{app_id}/ratings", response_model=RatingSnapshotResponse)
async def get_apple_app_ratings(
    account_id: str,
    app_id: str,
    db: Session = Depends(get_db)
):
    """
    Get ratings snapshot from Apple App Store Connect API.
    """
    # Verify the store account exists and is of type app_store
    store_account = db.query(models.StoreAccount).filter(
        models.StoreAccount.id == account_id,
        models.StoreAccount.store == StoreEnum.app_store.value
    ).first()
    if not store_account:
        raise HTTPException(status_code=404, detail="App Store account not found")

    # Verify the store app exists and belongs to the account
    store_app = db.query(models.StoreApp).filter(
        models.StoreApp.id == app_id,
        models.StoreApp.account_id == account_id
    ).first()
    if not store_app:
        raise HTTPException(status_code=404, detail="Store app not found for this account")

    service = AppStoreService(db)
    try:
        ratings = await service.get_ratings(store_account, store_app.external_app_id)
        return RatingSnapshotResponse(
            id="",
            store_app_id=app_id,
            rating_average=ratings.get("average_rating", 0.0),
            rating_count=ratings.get("total_ratings", 0),
            date=datetime.utcnow().date(),
            created_at=datetime.utcnow()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch ratings: {str(e)}")
