import json
import logging
from typing import Optional, Dict, Any, List
from datetime import datetime, timedelta

from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

from app.core.config import settings
from app.models import StoreAccount
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

# Encryption/Decryption helper
from cryptography.fernet import Fernet
import base64
import os

def _get_encryption_key() -> bytes:
    """
    Generate an encryption key from the SECRET_KEY in settings.
    In production, you should use a more robust key derivation function.
    """
    # Use SECRET_KEY to create a key for Fernet
    key = base64.urlsafe_b64encode(settings.SECRET_KEY.ljust(32)[:32].encode())
    return key

def _decrypt_data(encrypted_data: str) -> str:
    """
    Decrypt the encrypted credential data.
    """
    f = Fernet(_get_encryption_key())
    decrypted = f.decrypt(encrypted_data.encode())
    return decrypted.decode()

class GooglePlayService:
    def __init__(self, db_session: Session):
        self.db = db_session
        self.scopes = [
            'https://www.googleapis.com/auth/androidpublisher',
        ]

    def _get_credentials(self, store_account: StoreAccount) -> service_account.Credentials:
        """
        Decrypt the store account credentials and create Google service account credentials.
        """
        try:
            decrypted_data = _decrypt_data(store_account.credential_data)
            service_account_info = json.loads(decrypted_data)
            credentials = service_account.Credentials.from_service_account_info(
                service_account_info, scopes=self.scopes
            )
            return credentials
        except Exception as e:
            logger.error(f"Failed to create Google Play credentials: {str(e)}")
            raise

    def _build_service(self, credentials: service_account.Credentials):
        """
        Build the Google Play Developer API service.
        """
        try:
            service = build('androidpublisher', 'v3', credentials=credentials)
            return service
        except Exception as e:
            logger.error(f"Failed to build Google Play service: {str(e)}")
            raise

    async def get_app_metadata(self, store_account: StoreAccount, package_name: str) -> Dict[str, Any]:
        """
        Fetch app metadata from Google Play Developer API.
        """
        try:
            credentials = self._get_credentials(store_account)
            service = self._build_service(credentials)

            # Fetch the app details
            result = service.edits().insert(
                packageName=package_name
            ).execute()

            edit_id = result['id']

            # Fetch the app details
            app_details = service.edits().get(
                packageName=package_name,
                editId=edit_id
            ).execute()

            # Delete the edit (we don't need to keep it open)
            service.edits().delete(
                packageName=package_name,
                editId=edit_id
            ).execute()

            return {
                "package_name": package_name,
                "version_code": app_details.get("versionCode"),
                "version_string": app_details.get("versionString"),
                "last_modified_timestamp": app_details.get("lastModifiedTimestamp"),
                # Add more fields as needed
            }
        except HttpError as e:
            logger.error(f"Google Play API error: {str(e)}")
            raise
        except Exception as e:
            logger.error(f"Error fetching app metadata: {str(e)}")
            raise

    async def get_reviews(
        self,
        store_account: StoreAccount,
        package_name: str,
        max_results: int = 100,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> List[Dict[str, Any]]:
        """
        Fetch reviews from Google Play Developer API.
        """
        try:
            credentials = self._get_credentials(store_account)
            service = self._build_service(credentials)

            # We need to create an edit to fetch reviews
            result = service.edits().insert(
                packageName=package_name
            ).execute()
            edit_id = result['id']

            # Fetch reviews
            reviews_response = service.reviews().list(
                packageName=package_name,
                editId=edit_id,
                maxResults=max_results,
                translationFile=False  # We don't need translation for now
            ).execute()

            reviews = []
            for review in reviews_response.get('reviews', []):
                # Convert the review to a common format
                review_data = {
                    "review_id": review.get("reviewId"),
                    "author_name": review.get("authorName"),
                    "rating": review.get("rating"),
                    "title": review.get("title"),
                    "text": review.get("comments")[0].get("userComment") if review.get("comments") else None,
                    "version_code": review.get("comments")[0].get("apkVersionCode") if review.get("comments") else None,
                    "last_updated": review.get("lastUpdated"),
                    # Note: Google Play API returns the review with comments as a list, we take the first one
                }
                reviews.append(review_data)

            # Delete the edit
            service.edits().delete(
                packageName=package_name,
                editId=edit_id
            ).execute()

            return reviews
        except HttpError as e:
            logger.error(f"Google Play API error: {str(e)}")
            raise
        except Exception as e:
            logger.error(f"Error fetching reviews: {str(e)}")
            raise

    async def get_ratings(
        self,
        store_account: StoreAccount,
        package_name: str
    ) -> Dict[str, Any]:
        """
        Fetch ratings statistics from Google Play Developer API.
        Note: The Google Play Developer API does not directly provide ratings breakdown.
        We might need to use the Google Play Developer Reporting API or scrape the store listing.
        For simplicity, we'll return a placeholder.
        """
        # Note: The Google Play Developer API (v3) does not provide ratings statistics.
        # We would need to use the Google Play Developer Reporting API (which requires additional setup)
        # or use the public Google Play Store page (which is against the ToS for scraping).
        # For the purpose of this task, we'll return a placeholder and note that this needs to be implemented.
        logger.warning("Google Play ratings fetching is not implemented via the official API; consider using the Google Play Developer Reporting API.")
        return {
            "package_name": package_name,
            "average_rating": 0.0,
            "total_ratings": 0,
            "ratings_distribution": {
                "1": 0,
                "2": 0,
                "3": 0,
                "4": 0,
                "5": 0
            }
        }

# Note: We are not creating a global instance because the service requires a database session.
# The service will be instantiated in the route handlers with a database session.
