import json
import logging
import time
from typing import Optional, Dict, Any, List
from datetime import datetime, timedelta

import jwt
import requests

from app.core.config import settings
from app.models import StoreAccount
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

# Encryption/Decryption helper (same as in google_play_service)
from cryptography.fernet import Fernet
import base64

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

class AppStoreService:
    def __init__(self, db_session: Session):
        self.db = db_session
        self.base_url = "https://api.appstoreconnect.apple.com/v1"

    def _get_credentials(self, store_account: StoreAccount) -> Dict[str, str]:
        """
        Decrypt the store account credentials and extract Apple App Store Connect credentials.
        Expected decrypted JSON format:
        {
            "key_id": "<key_id>",
            "issuer_id": "<issuer_id>",
            "private_key": "<private_key>"
        }
        """
        try:
            decrypted_data = _decrypt_data(store_account.credential_data)
            credentials = json.loads(decrypted_data)
            required_fields = ["key_id", "issuer_id", "private_key"]
            for field in required_fields:
                if field not in credentials:
                    raise ValueError(f"Missing required field: {field}")
            return credentials
        except Exception as e:
            logger.error(f"Failed to decode App Store Connect credentials: {str(e)}")
            raise

    def _generate_jwt_token(self, credentials: Dict[str, str]) -> str:
        """
        Generate a JWT token for Apple App Store Connect authentication.
        """
        try:
            now = int(time.time())
            payload = {
                "iss": credentials["issuer_id"],
                "iat": now,
                "exp": now + 20 * 60,  # 20 minutes expiration
                "aud": "appstoreconnect-v1"
            }
            # Add the key_id in the header
            headers = {
                "kid": credentials["key_id"]
            }
            token = jwt.encode(
                payload,
                credentials["private_key"],
                algorithm="ES256",
                headers=headers
            )
            return token
        except Exception as e:
            logger.error(f"Failed to generate JWT token: {str(e)}")
            raise

    def _make_request(
        self,
        endpoint: str,
        credentials: Dict[str, str],
        params: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Make a request to the Apple App Store Connect API.
        """
        try:
            token = self._generate_jwt_token(credentials)
            headers = {
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json"
            }
            url = f"{self.base_url}{endpoint}"
            response = requests.get(url, headers=headers, params=params)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            logger.error(f"App Store Connect API request error: {str(e)}")
            raise
        except Exception as e:
            logger.error(f"Error making App Store Connect request: {str(e)}")
            raise

    async def get_app_metadata(self, store_account: StoreAccount, apple_app_id: str) -> Dict[str, Any]:
        """
        Fetch app metadata from Apple App Store Connect API.
        """
        try:
            credentials = self._get_credentials(store_account)
            # Fetch the app details
            endpoint = f"/apps/{apple_app_id}"
            response = self._make_request(endpoint, credentials)
            app_data = response.get("data", {})
            attributes = app_data.get("attributes", {})
            return {
                "apple_app_id": apple_app_id,
                "name": attributes.get("name"),
                "bundleId": attributes.get("bundleId"),
                "primaryCategory": attributes.get("primaryCategory"),
                # Add more fields as needed
            }
        except Exception as e:
            logger.error(f"Error fetching app metadata: {str(e)}")
            raise

    async def get_reviews(
        self,
        store_account: StoreAccount,
        apple_app_id: str,
        limit: int = 100
    ) -> List[Dict[str, Any]]:
        """
        Fetch reviews from Apple App Store Connect API.
        Note: The App Store Connect API does not provide direct access to reviews.
        We would need to use the App Store Connect API for Sales and Trends or use third-party services.
        For the purpose of this task, we'll return a placeholder.
        """
        logger.warning("Apple App Store Connect API does not provide access to reviews via the standard API; consider using the App Store Connect API for Sales and Trends or third-party services.")
        return []

    async def get_ratings(
        self,
        store_account: StoreAccount,
        apple_app_id: str
    ) -> Dict[str, Any]:
        """
        Fetch ratings from Apple App Store Connect API.
        Note: The App Store Connect API provides ratings and reviews data in the Sales and Trends reports.
        For simplicity, we'll return a placeholder.
        """
        logger.warning("Apple App Store Connect ratings fetching is not fully implemented; consider using the Sales and Trends report.")
        return {
            "apple_app_id": apple_app_id,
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
