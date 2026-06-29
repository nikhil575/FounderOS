import json
import logging
from typing import Optional, Dict, Any
from datetime import datetime
from uuid import UUID

from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models import Competitor, CompetitorSnapshot, StoreAccount, Store, App
from app.services.google_play_service import GooglePlayService
from app.services.app_store_service import AppStoreService

logger = logging.getLogger(__name__)


class CompetitorService:
    def __init__(self, db_session: Session):
        self.db = db_session
        self.google_play_service = GooglePlayService(db_session)
        self.app_store_service = AppStoreService(db_session)

    async def fetch_competitor_snapshot(self, competitor_id: UUID) -> CompetitorSnapshot:
        """
        Fetch the latest data for a competitor and store it as a snapshot.
        """
        # Get the competitor
        competitor = self.db.query(Competitor).filter(
            Competitor.id == competitor_id
        ).first()

        if not competitor:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Competitor not found"
            )

        # Get the app to verify ownership and get store account info
        app = self.db.query(App).filter(
            App.id == competitor.app_id
        ).first()

        if not app:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Associated app not found"
            )

        # Determine which store service to use based on competitor data
        snapshot_data = {}
        store_account = None

        if competitor.competitor_package_name_android:
            # Try to find a Google Play store account for the app's user
            store_account = self.db.query(StoreAccount).filter(
                StoreAccount.user_id == app.user_id,
                StoreAccount.store == Store.google_play,
                StoreAccount.is_active == True
            ).first()

            if store_account:
                try:
                    google_play_service = GooglePlayService(self.db)
                    play_data = await google_play_service.get_app_metadata(
                        store_account,
                        competitor.competitor_package_name_android
                    )

                    # Extract relevant fields for snapshot
                    snapshot_data = {
                        "app_name": play_data.get("name"),
                        "developer_name": play_data.get("developerName"),
                        "version": play_data.get("versionString"),
                        "rating": None,  # Google Play API doesn't directly provide rating in this endpoint
                        "review_count": None,  # Would need separate call
                        "description": play_data.get("description"),
                        "release_notes": play_data.get("releaseNotes"),
                        "screenshots_metadata": json.dumps(play_data.get("screenshots", [])),
                        "last_updated": None,  # Would need to parse from timestamp
                        "fetched_at": datetime.utcnow()
                    }
                except Exception as e:
                    logger.warning(f"Failed to fetch Google Play data for competitor {competitor_id}: {str(e)}")
                    # Continue to try to create a snapshot with whatever data we have

        elif competitor.competitor_bundle_id_ios:
            # Try to find an App Store store account for the app's user
            store_account = self.db.query(StoreAccount).filter(
                StoreAccount.user_id == app.user_id,
                StoreAccount.store == Store.app_store,
                StoreAccount.is_active == True
            ).first()

            if store_account:
                try:
                    app_store_service = AppStoreService(self.db)
                    app_data = await app_store_service.get_app_metadata(
                        store_account,
                        competitor.competitor_bundle_id_ios
                    )

                    # Extract relevant fields for snapshot
                    snapshot_data = {
                        "app_name": app_data.get("name"),
                        "developer_name": app_data.get("developerName"),
                        "version": app_data.get("versionString"),
                        "rating": None,  # App Store Connect API doesn't directly provide rating
                        "review_count": None,  # Would need Sales and Trends API
                        "description": app_data.get("description"),
                        "release_notes": app_data.get("releaseNotes"),
                        "screenshots_metadata": json.dumps(app_data.get("screenshots", [])),
                        "last_updated": None,
                        "fetched_at": datetime.utcnow()
                    }
                except Exception as e:
                    logger.warning(f"Failed to fetch App Store data for competitor {competitor_id}: {str(e)}")
                    # Continue to try to create a snapshot with whatever data we have

        # If we couldn't fetch data from stores, create a basic snapshot with whatever we have
        if not snapshot_data:
            snapshot_data = {
                "fetched_at": datetime.utcnow()
            }

        # Create the snapshot record
        snapshot = CompetitorSnapshot(
            competitor_id=competitor.id,
            **snapshot_data
        )
        self.db.add(snapshot)

        # Create JSON-safe copy
        safe_snapshot_data = snapshot_data.copy()

        if safe_snapshot_data.get("fetched_at") is not None:
            safe_snapshot_data["fetched_at"] = (
                safe_snapshot_data["fetched_at"].isoformat()
            )

        if safe_snapshot_data.get("last_updated") is not None:
            safe_snapshot_data["last_updated"] = (
                safe_snapshot_data["last_updated"].isoformat()
            )

        competitor.latest_data = json.dumps(safe_snapshot_data)

        self.db.commit()
        self.db.refresh(snapshot)

        return snapshot