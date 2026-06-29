import json
import logging
from typing import Optional, Dict, Any, List
from datetime import datetime
from uuid import UUID

from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app import models
from app.models import ReviewIntelligence, App, StoreAccount, Store
from app.services.google_play_service import GooglePlayService
from app.services.app_store_service import AppStoreService
from app.services.gemini_service import gemini_service

logger = logging.getLogger(__name__)


class ReviewIntelligenceService:
    def __init__(self, db_session: Session):
        self.db = db_session
        self.google_play_service = GooglePlayService(db_session)
        self.app_store_service = AppStoreService(db_session)

    async def analyze_app_reviews(self, app_id: UUID) -> ReviewIntelligence:
        """
        Analyze reviews for an app and store the intelligence results.
        """
        # Get the app
        app = self.db.query(App).filter(App.id == app_id).first()
        if not app:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="App not found"
            )

        # Get store accounts for the app's user
        store_accounts = self.db.query(StoreAccount).filter(
            StoreAccount.user_id == app.user_id,
            StoreAccount.is_active == True
        ).all()

        if not store_accounts:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No active store accounts found for this app"
            )

        # Collect reviews from all store accounts
        all_reviews = []

        for store_account in store_accounts:
            try:
                if store_account.store == Store.google_play:
                    # Get the app's package name from store apps
                    store_app = self.db.query(models.StoreApp).filter(
                        models.StoreApp.account_id == store_account.id,
                        models.StoreApp.app_id == app_id
                    ).first()

                    if store_app and store_app.external_app_id:
                        reviews = await self.google_play_service.get_reviews(
                            store_account,
                            store_app.external_app_id,
                            max_results=100
                        )
                        all_reviews.extend(reviews)

                elif store_account.store == Store.app_store:
                    # Get the app's Apple App ID from store apps
                    store_app = self.db.query(models.StoreApp).filter(
                        models.StoreApp.account_id == store_account.id,
                        models.StoreApp.app_id == app_id
                    ).first()

                    if store_app and store_app.external_app_id:
                        # Note: App Store Connect API doesn't provide direct access to reviews
                        # We would need to use third-party services or the Sales and Trends API
                        # For now, we'll log that we can't fetch reviews from App Store
                        logger.warning(
                            f"Cannot fetch reviews from App Store for app {app_id}. "
                            f"App Store Connect API does not provide direct review access."
                        )
                        # We could implement alternative methods here if needed

            except Exception as e:
                logger.error(f"Error fetching reviews from store account {store_account.id}: {str(e)}")
                # Continue with other store accounts

        if not all_reviews:
            # Create a placeholder response when no reviews are available
            analysis_result = {
                "top_complaints": [],
                "top_requested_features": [],
                "positive_themes": [],
                "sentiment_summary": {
                    "overall_sentiment": "no_data",
                    "score": 0,
                    "magnitude": 0
                },
                "raw_analysis": "No reviews available for analysis"
            }
        else:
            # Prepare reviews for Gemini analysis
            reviews_text = self._prepare_reviews_for_analysis(all_reviews)

            # Use Gemini to analyze the reviews
            try:
                analysis_prompt = f"""
                Analyze the following app reviews and provide:
                1. Top complaints (list of most frequent issues mentioned)
                2. Top requested features (list of most frequently requested features)
                3. Positive themes (list of most frequently mentioned positive aspects)
                4. Sentiment summary (overall sentiment score and magnitude)

                Reviews:
                {reviews_text}

                Please provide your analysis in JSON format with the following structure:
                {{
                    "top_complaints": ["complaint1", "complaint2", ...],
                    "top_requested_features": ["feature1", "feature2", ...],
                    "positive_themes": ["theme1", "theme2", ...],
                    "sentiment_summary": {{
                        "overall_sentiment": "positive/negative/neutral",
                        "score": -1.0 to 1.0,
                        "magnitude": 0.0 to +inf
                    }}
                }}
                """

                # Use the Gemini service to generate the analysis
                # Note: We're using a simplified approach here. In practice, you might want to
                # use the analyze_launch_readiness method or create a specific method for review analysis.
                analysis_result = await gemini_service.analyze_launch_readiness({
                    "reviews_analysis_request": analysis_prompt,
                    "reviews_data": all_reviews[:50]  # Limit to prevent too much data
                })

                # If the result doesn't have the expected structure, create a fallback
                if not isinstance(analysis_result, dict) or "top_complaints" not in analysis_result:
                    analysis_result = {
                        "top_complaints": [],
                        "top_requested_features": [],
                        "positive_themes": [],
                        "sentiment_summary": {
                            "overall_sentiment": "error",
                            "score": 0,
                            "magnitude": 0
                        },
                        "raw_analysis": str(analysis_result)
                    }

            except Exception as e:
                logger.error(f"Error analyzing reviews with Gemini: {str(e)}")
                analysis_result = {
                    "top_complaints": [],
                    "top_requested_features": [],
                    "positive_themes": [],
                    "sentiment_summary": {
                        "overall_sentiment": "error",
                        "score": 0,
                        "magnitude": 0
                    },
                    "raw_analysis": f"Analysis failed: {str(e)}"
                }

        # Store the intelligence results
        review_intelligence = ReviewIntelligence(
            app_id=app.id,
            user_id=app.user_id,
            top_complaints=json.dumps(analysis_result.get("top_complaints", [])),
            top_requested_features=json.dumps(analysis_result.get("top_requested_features", [])),
            positive_themes=json.dumps(analysis_result.get("positive_themes", [])),
            sentiment_summary=json.dumps(analysis_result.get("sentiment_summary", {})),
            raw_analysis=json.dumps(analysis_result.get("raw_analysis", ""))
        )

        self.db.add(review_intelligence)
        self.db.commit()
        self.db.refresh(review_intelligence)

        return review_intelligence

    def _prepare_reviews_for_analysis(self, reviews: List[Dict[str, Any]]) -> str:
        """
        Prepare a list of reviews for text analysis.
        """
        if not reviews:
            return "No reviews available."

        # Take a sample of reviews to avoid overwhelming the model
        sample_reviews = reviews[:50] if len(reviews) > 50 else reviews

        reviews_text = ""
        for i, review in enumerate(sample_reviews, 1):
            author = review.get("author_name", "Anonymous")
            rating = review.get("rating", "N/A")
            title = review.get("title", "")
            content = review.get("content", "")

            reviews_text += f"""
            Review {i}:
            Author: {author}
            Rating: {rating}/5
            Title: {title}
            Content: {content}
            ---

            """

        return reviews_text.strip()