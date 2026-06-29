import json
import logging
from typing import Optional, Dict, Any, List
from datetime import datetime
from uuid import UUID

from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from .. import models
from ..models import Analysis, ReviewIntelligence, CompetitorSnapshot, Competitor, App, StoreAccount
from ..services.gemini_service import gemini_service
from ..services.app_store_service import AppStoreService
from ..services.google_play_service import GooglePlayService

logger = logging.getLogger(__name__)


class ActionEngineService:
    def __init__(self, db_session: Session):
        self.db = db_session
        self.google_play_service = GooglePlayService(db_session)
        self.app_store_service = AppStoreService(db_session)

    async def _gather_action_engine_data(self, app_id: UUID) -> Dict[str, Any]:
        """
        Gather all necessary data for the Action Engine:
        - Launch Analysis (most recent)
        - Review Intelligence (most recent)
        - Competitor Intelligence (recent snapshots for competitors)
        """
        # Get the app
        app = self.db.query(App).filter(App.id == app_id).first()
        if not app:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="App not found"
            )

        # Get the most recent launch analysis
        latest_analysis = self.db.query(Analysis).filter(
            Analysis.app_id == app_id
        ).order_by(Analysis.created_at.desc()).first()

        # Get the most recent review intelligence
        latest_review_intelligence = self.db.query(ReviewIntelligence).filter(
            ReviewIntelligence.app_id == app_id
        ).order_by(ReviewIntelligence.created_at.desc()).first()

        # Get recent competitor snapshots (for all competitors of this app)
        latest_snapshots = self.db.query(CompetitorSnapshot).join(
            Competitor
        ).filter(
            Competitor.app_id == app_id
        ).order_by(
            CompetitorSnapshot.fetched_at.desc()
        ).limit(10).all()  # Get recent snapshots for competitors

        # Prepare raw data for processing
        raw_data = {
            "app_name": app.name,
            "app_id": str(app_id),
            "launch_analysis": {},
            "review_intelligence": {},
            "competitor_snapshots": []
        }

        # Process launch analysis
        if latest_analysis:
            raw_data["launch_analysis"] = {
                "launch_score": latest_analysis.launch_score,
                "issues_found": latest_analysis.issues_found,
                "recommendations": latest_analysis.recommendations,
                "compliance_risks": latest_analysis.compliance_risks,
                "optimization_opportunities": latest_analysis.optimization_opportunities,
                "completed_at": latest_analysis.created_at.isoformat() if latest_analysis.created_at else None
            }

        # Process review intelligence
        if latest_review_intelligence:
            try:
                raw_data["review_intelligence"] = {
                    "top_complaints": json.loads(latest_review_intelligence.top_complaints) if latest_review_intelligence.top_complaints else [],
                    "top_requested_features": json.loads(latest_review_intelligence.top_requested_features) if latest_review_intelligence.top_requested_features else [],
                    "positive_themes": json.loads(latest_review_intelligence.positive_themes) if latest_review_intelligence.positive_themes else [],
                    "sentiment_summary": json.loads(latest_review_intelligence.sentiment_summary) if latest_review_intelligence.sentiment_summary else {},
                    "raw_analysis": json.loads(latest_review_intelligence.raw_analysis) if latest_review_intelligence.raw_analysis else {},
                    "analyzed_at": latest_review_intelligence.created_at.isoformat() if latest_review_intelligence.created_at else None
                }
            except json.JSONDecodeError:
                raw_data["review_intelligence"] = {
                    "top_complaints": [],
                    "top_requested_features": [],
                    "positive_themes": [],
                    "sentiment_summary": {},
                    "raw_analysis": {},
                    "analyzed_at": latest_review_intelligence.created_at.isoformat() if latest_review_intelligence.created_at else None
                }

        # Process competitor snapshots
        for snapshot in latest_snapshots:
            try:
                snapshot_data = json.loads(snapshot.latest_data) if hasattr(snapshot, 'latest_data') and snapshot.latest_data else {}
                competitor_info = {
                    "competitor_name": snapshot.competitor.competitor_name if snapshot.competitor else "Unknown Competitor",
                    "bundle_id_ios": snapshot.competitor.competitor_bundle_id_ios,
                    "package_name_android": snapshot.competitor.competitor_package_name_android,
                    "app_name": snapshot_data.get("app_name", ""),
                    "version": snapshot_data.get("version", ""),
                    "rating": snapshot_data.get("rating", 0),
                    "review_count": snapshot_data.get("review_count", 0),
                    "key_changes": []
                }

                # Extract meaningful changes from snapshot data
                if snapshot_data.get("description"):
                    competitor_info["key_changes"].append(f"Description updated")
                if snapshot_data.get("release_notes"):
                    competitor_info["key_changes"].append(f"New release: {snapshot_data.get('release_notes')[:100]}...")

                raw_data["competitor_snapshots"].append(competitor_info)
            except (json.JSONDecodeError, AttributeError) as e:
                logger.warning(f"Could not parse competitor snapshot data: {str(e)}")
                continue

        return raw_data

    async def store_assets(self, app_id: UUID) -> Dict[str, Any]:
        """
        Generate asset suggestions for app stores based on app intelligence.
        """
        # Gather data
        raw_data = await self._gather_action_engine_data(app_id)

        # Use rule-based approach to determine what assets are needed
        # For now, we'll use a simple rule engine and then use Gemini to generate explanations

        # Rule engine: Determine asset needs based on analysis
        asset_needs = {
            "app_store": [],
            "google_play": []
        }

        # Example rules (to be expanded):
        # If launch score is low, suggest improving screenshots and app preview
        # If review intelligence shows complaints about visuals, suggest updating screenshots
        # If competitor analysis shows competitors have video previews, suggest adding one

        launch_score = raw_data.get("launch_analysis", {}).get("launch_score", 0)
        if launch_score < 70:
            asset_needs["app_store"].append("Consider updating app preview video to showcase key features")
            asset_needs["google_play"].append("Consider updating feature graphic and screenshots")

        review_intelligence = raw_data.get("review_intelligence", {})
        top_complaints = review_intelligence.get("top_complaints", [])
        if any("ui" in complaint.lower() or "design" in complaint.lower() for complaint in top_complaints):
            asset_needs["app_store"].append("Update screenshots to highlight recent UI improvements")
            asset_needs["google_play"].append("Update store listing visuals to address UI feedback")

        # Competitor-based suggestions
        competitor_snapshots = raw_data.get("competitor_snapshots", [])
        if competitor_snapshots:
            # Check if competitors have videos
            has_competitor_video = any(
                "video" in str(change).lower() for comp in competitor_snapshots for change in comp.get("key_changes", [])
            )
            if has_competitor_video:
                asset_needs["app_store"].append("Competitors are using preview videos - consider adding one")
                asset_needs["google_play"].append("Competitors have video previews - consider adding a YouTube link")

        # Use Gemini to generate explainable, asset-specific suggestions
        try:
            prompt = f"""
            Based on the following app intelligence, provide specific asset suggestions for the App Store and Google Play Store.
            Focus on actionable recommendations that can improve conversion and user acquisition.

            App Intelligence:
            - App Name: {raw_data['app_name']}
            - Launch Analysis: {json.dumps(raw_data['launch_analysis'])}
            - Review Intelligence: {json.dumps(raw_data['review_intelligence'])}
            - Competitor Intelligence: {json.dumps(raw_data['competitor_snapshots'])}

            Provide your response in JSON format with two keys: "app_store" and "google_play".
            Each key should contain a list of specific, actionable asset suggestions.
            Also include a "reasoning" key that explains how each suggestion was derived from the data.

            Example structure:
            {{
                "app_store": ["suggestion 1", "suggestion 2"],
                "google_play": ["suggestion 1", "suggestion 2"],
                "reasoning": ["explanation 1", "explanation 2"]
            }}
            """

            # We'll use the Gemini service to generate the response
            # For simplicity, we'll use the analyze_launch_readiness method but with a custom prompt
            # In a production system, you might want to create a dedicated method in GeminiService
            gemini_response = await gemini_service.analyze_launch_readiness({
                "asset_suggestions_request": prompt,
                "intelligence_data": raw_data
            })

            # If the response is not in the expected format, fallback to rule-based
            if not isinstance(gemini_response, dict) or "app_store" not in gemini_response:
                # Fallback to rule-based with explanations
                reasoning = [
                    "Asset suggestions generated based on launch score, review complaints, and competitor analysis",
                    f"Launch score: {launch_score}/100",
                    f"Top complaints: {', '.join(top_complaints[:3]) if top_complaints else 'None'}",
                    f"Competitors analyzed: {len(competitor_snapshots)}"
                ]
                return {
                    "app_store": {"suggestions": asset_needs["app_store"]},
                    "google_play": {"suggestions": asset_needs["google_play"]},
                    "reasoning": reasoning
                }

            # Extract reasoning from Gemini response if available
            reasoning = gemini_response.get("reasoning", [
                "Asset suggestions generated using AI analysis of app intelligence"
            ])

            return {
                "app_store": {"suggestions": gemini_response.get("app_store", [])},
                "google_play": {"suggestions": gemini_response.get("google_play", [])},
                "reasoning": reasoning
            }

        except Exception as e:
            logger.error(f"Error generating asset suggestions with Gemini: {str(e)}")
            # Fallback to rule-based
            reasoning = [
                "Asset suggestions generated based on rule-based analysis due to AI service error",
                f"Launch score: {launch_score}/100",
                f"Error details: {str(e)}"
            ]
            return {
                "app_store": {"suggestions": asset_needs["app_store"]},
                "google_play": {"suggestions": asset_needs["google_play"]},
                "reasoning": reasoning
            }

    async def release_notes(self, app_id: UUID, version: Optional[str] = None, release_type: Optional[str] = None) -> Dict[str, Any]:
        """
        Generate release notes based on app intelligence and version information.
        """
        # Gather data
        raw_data = await self._gather_action_engine_data(app_id)

        # Determine version if not provided
        if not version:
            # In a real system, we might get this from the app's current version or changelog
            version = "1.0.0"  # Placeholder

        # Determine release type if not provided
        if not release_type:
            release_type = "update"  # Default

        # Use rule engine to determine what to highlight in release notes
        try:
            prompt = f"""
            Generate release notes for version {version} (type: {release_type}) based on the following app intelligence.
            The release notes should be user-friendly, highlight key changes, and be appropriate for app store submission.

            App Intelligence:
            - App Name: {raw_data['app_name']}
            - Launch Analysis: {json.dumps(raw_data['launch_analysis'])}
            - Review Intelligence: {json.dumps(raw_data['review_intelligence'])}
            - Competitor Intelligence: {json.dumps(raw_data['competitor_snapshots'])}

            Provide your response in JSON format with the following structure:
            {{
                "release_notes": "Full release notes text",
                "key_changes": ["change 1", "change 2", ...],
                "reasoning": ["explanation 1", "explanation 2", ...]
            }}
            """

            gemini_response = await gemini_service.analyze_launch_readiness({
                "release_notes_request": prompt,
                "intelligence_data": raw_data,
                "version": version,
                "release_type": release_type
            })

            if not isinstance(gemini_response, dict) or "release_notes" not in gemini_response:
                # Fallback to basic template
                key_changes = [
                    "Bug fixes and performance improvements",
                    "Updated app store assets"
                ]
                release_notes_text = f"Version {version} ({release_type})\\n\\n" + "\\n".join([f"• {change}" for change in key_changes])
                reasoning = [
                    f"Generated release notes for version {version}",
                    "Based on standard update template due to AI service limitation",
                    f"Launch score: {raw_data.get('launch_analysis', {}).get('launch_score', 0)}"
                ]
                return {
                    "release_notes": release_notes_text,
                    "key_changes": key_changes,
                    "reasoning": reasoning
                }

            reasoning = gemini_response.get("reasoning", [
                f"Release notes generated for version {version} using AI analysis"
            ])

            return {
                "release_notes": gemini_response.get("release_notes", ""),
                "key_changes": gemini_response.get("key_changes", []),
                "reasoning": reasoning
            }

        except Exception as e:
            logger.error(f"Error generating release notes with Gemini: {str(e)}")
            # Fallback
            key_changes = [
                "Bug fixes and performance improvements",
                "User experience enhancements"
            ]
            release_notes_text = f"Version {version} ({release_type})\\n\\n" + "\\n".join([f"• {change}" for change in key_changes])
            reasoning = [
                f"Generated release notes for version {version}",
                f"Error in AI generation: {str(e)}",
                "Fallback to standard template"
            ]
            return {
                "release_notes": release_notes_text,
                "key_changes": key_changes,
                "reasoning": reasoning
            }

    async def review_responses(self, app_id: UUID, review_ids: Optional[List[str]] = None, max_responses: Optional[int] = 5) -> Dict[str, Any]:
        """
        Generate responses to app reviews based on review intelligence.
        """
        # For this method, we need to fetch actual reviews to respond to
        # We'll get the store accounts and fetch recent reviews
        app = self.db.query(App).filter(App.id == app_id).first()
        if not app:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="App not found"
            )

        # Get active store accounts for the app's user
        store_accounts = self.db.query(StoreAccount).filter(
            StoreAccount.user_id == app.user_id,
            StoreAccount.is_active == True
        ).all()

        if not store_accounts:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No active store accounts found for this app"
            )

        # Fetch recent reviews from store accounts
        all_reviews = []
        for store_account in store_accounts:
            try:
                # Get the store app mapping
                store_app = self.db.query(models.StoreApp).filter(
                    models.StoreApp.account_id == store_account.id,
                    models.StoreApp.app_id == app_id
                ).first()

                if store_app and store_app.external_app_id:
                    if store_account.store == models.Store.google_play:
                        reviews = await self.google_play_service.get_reviews(
                            store_account,
                            store_app.external_app_id,
                            max_results=20
                        )
                        all_reviews.extend(reviews)
                    elif store_account.store == models.Store.app_store:
                        # App Store review fetching is limited; we'll skip for now or use placeholder
                        logger.warning("App Store review fetching not implemented")
                        # We could use alternative methods here
            except Exception as e:
                logger.error(f"Error fetching reviews from store account {store_account.id}: {str(e)}")

        # If specific review IDs are provided, filter to those
        if review_ids:
            all_reviews = [review for review in all_reviews if review.get("id") in review_ids]

        # Limit to max_reviews
        all_reviews = all_reviews[:max_responses] if max_responses else all_reviews[:10]

        # If no reviews, return empty
        if not all_reviews:
            return {
                "responses": [],
                "reasoning": ["No reviews found to generate responses for"]
            }

        # Generate responses for each review
        responses = []
        reasoning_list = []

        for review in all_reviews:
            try:
                # Prepare context for Gemini
                review_context = {
                    "app_name": app.name,
                    "review_id": review.get("id"),
                    "review_title": review.get("title", ""),
                    "review_content": review.get("content", ""),
                    "review_rating": review.get("rating", 0),
                    "review_author": review.get("author_name", "User")
                }

                # Get intelligence data for context
                raw_data = await self._gather_action_engine_data(app_id)

                prompt = f"""
                Generate a helpful, professional response to the following app review.
                The response should address the user's concerns, thank them for feedback, and mention any relevant updates or fixes.

                App Context:
                - App Name: {app.name}

                Review to respond to:
                - ID: {review_context['review_id']}
                - Title: {review_context['review_title']}
                - Content: {review_context['review_content']}
                - Rating: {review_context['review_rating']}/5
                - Author: {review_context['review_author']}

                App Intelligence (for context):
                - Launch Analysis: {json.dumps(raw_data.get('launch_analysis', {}))}
                - Review Intelligence: {json.dumps(raw_data.get('review_intelligence', {}))}

                Provide your response in JSON format with the following structure:
                {{
                    "review_id": "{review_context['review_id']}",
                    "response_text": "Your response to the review",
                    "reasoning": ["explanation 1", "explanation 2"]
                }}
                """

                gemini_response = await gemini_service.analyze_launch_readiness({
                    "review_response_request": prompt,
                    "review_context": review_context,
                    "intelligence_data": raw_data
                })

                if not isinstance(gemini_response, dict) or "response_text" not in gemini_response:
                    # Fallback response
                    response_text = f"Thank you for your feedback! We're always working to improve {app.name}."
                    if review_context['review_rating'] and int(review_context['review_rating']) < 3:
                        response_text += " We're sorry to hear about your experience and are looking into the issues you mentioned."
                    else:
                        response_text += " We're glad you're enjoying the app!"
                    review_reasoning = [
                        f"Generated fallback response for review {review_context['review_id']}",
                        "Based on rating and basic template due to AI service limitation"
                    ]
                else:
                    response_text = gemini_response.get("response_text", "")
                    review_reasoning = gemini_response.get("reasoning", [
                        f"Generated response for review {review_context['review_id']} using AI analysis"
                    ])

                responses.append({
                    "review_id": review_context['review_id'],
                    "response_text": response_text
                })
                reasoning_list.extend(review_reasoning)

            except Exception as e:
                logger.error(f"Error generating response for review {review.get('id')}: {str(e)}")
                # Fallback for this review
                responses.append({
                    "review_id": review.get("id", "unknown"),
                    "response_text": f"Thank you for your feedback! We're always working to improve {app.name}."
                })
                reasoning_list.append(f"Error generating response for review {review.get('id')}: {str(e)}")

        # Deduplicate reasoning
        unique_reasoning = list(dict.fromkeys(reasoning_list))

        return {
            "responses": responses,
            "reasoning": unique_reasoning
        }

    async def launch_plan(self, app_id: UUID, launch_type: Optional[str] = None) -> Dict[str, Any]:
        """
        Generate a comprehensive launch plan based on app intelligence.
        """
        # Gather data
        raw_data = await self._gather_action_engine_data(app_id)

        # Determine launch type if not provided
        if not launch_type:
            launch_type = "update"  # Default

        try:
            prompt = f"""
            Generate a comprehensive launch plan for a {launch_type} release based on the following app intelligence.
            The plan should include timeline, activities, marketing considerations, and post-launch activities.

            App Intelligence:
            - App Name: {raw_data['app_name']}
            - Launch Analysis: {json.dumps(raw_data['launch_analysis'])}
            - Review Intelligence: {json.dumps(raw_data['review_intelligence'])}
            - Competitor Intelligence: {json.dumps(raw_data['competitor_snapshots'])}

            Provide your response in JSON format with the following structure:
            {{
                "launch_plan": {{
                    "overview": "Brief overview of the launch plan",
                    "goals": ["goal 1", "goal 2", ...],
                    "target_audience": "Description of target audience",
                    "key_messages": ["message 1", "message 2", ...]
                }},
                "timeline": [
                    {{
                        "phase": "Pre-launch",
                        "start_date": "2026-06-20",
                        "end_date": "2026-06-27",
                        "activities": ["activity 1", "activity 2"]
                    }}
                ],
                "reasoning": ["explanation 1", "explanation 2", ...]
            }}
            """

            gemini_response = await gemini_service.analyze_launch_readiness({
                "launch_plan_request": prompt,
                "intelligence_data": raw_data,
                "launch_type": launch_type
            })

            if not isinstance(gemini_response, dict) or "launch_plan" not in gemini_response:
                # Fallback to basic launch plan
                launch_plan_data = {
                    "overview": f"A {launch_type} launch plan for {raw_data['app_name']}",
                    "goals": ["Improve app store conversion", "Increase user engagement"],
                    "target_audience": "Existing and potential users",
                    "key_messages": ["New features and improvements", "Bug fixes and performance enhancements"]
                }
                timeline = [
                    {
                        "phase": "Pre-launch",
                        "start_date": (datetime.utcnow()).strftime("%Y-%m-%d"),
                        "end_date": (datetime.utcnow()).strftime("%Y-%m-%d"),
                        "activities": ["Finalize release notes", "Update store assets", "Prepare promotional materials"]
                    },
                    {
                        "phase": "Launch",
                        "start_date": (datetime.utcnow()).strftime("%Y-%m-%d"),
                        "end_date": (datetime.utcnow()).strftime("%Y-%m-%d"),
                        "activities": ["Submit to app stores", "Monitor submission status", "Announce to users"]
                    },
                    {
                        "phase": "Post-launch",
                        "start_date": (datetime.utcnow()).strftime("%Y-%m-%d"),
                        "end_date": (datetime.utcnow()).strftime("%Y-%m-%d"),
                        "activities": ["Monitor user feedback", "Track key metrics", "Address any issues"]
                    }
                ]
                reasoning = [
                    f"Generated {launch_type} launch plan using rule-based template",
                    f"Based on launch score: {raw_data.get('launch_analysis', {}).get('launch_score', 0)}",
                    "AI service unavailable for detailed planning"
                ]
                return {
                    "launch_plan": launch_plan_data,
                    "timeline": timeline,
                    "reasoning": reasoning
                }

            reasoning = gemini_response.get("reasoning", [
                f"Generated {launch_type} launch plan using AI analysis"
            ])

            return {
                "launch_plan": gemini_response.get("launch_plan", {}),
                "timeline": gemini_response.get("timeline", []),
                "reasoning": reasoning
            }

        except Exception as e:
            logger.error(f"Error generating launch plan with Gemini: {str(e)}")
            # Fallback
            launch_plan_data = {
                "overview": f"A {launch_type} launch plan for {raw_data['app_name']}",
                "goals": ["Improve app store conversion", "Increase user engagement"],
                "target_audience": "Existing and potential users",
                "key_messages": ["New features and improvements", "Bug fixes and performance enhancements"]
            }
            timeline = [
                {
                    "phase": "Pre-launch",
                    "start_date": (datetime.utcnow()).strftime("%Y-%m-%d"),
                    "end_date": (datetime.utcnow()).strftime("%Y-%m-%d"),
                    "activities": ["Finalize release notes", "Update store assets", "Prepare promotional materials"]
                },
                {
                    "phase": "Launch",
                    "start_date": (datetime.utcnow()).strftime("%Y-%m-%d"),
                    "end_date": (datetime.utcnow()).strftime("%Y-%m-%d"),
                    "activities": ["Submit to app stores", "Monitor submission status", "Announce to users"]
                },
                {
                    "phase": "Post-launch",
                    "start_date": (datetime.utcnow()).strftime("%Y-%m-%d"),
                    "end_date": (datetime.utcnow()).strftime("%Y-%m-%d"),
                    "activities": ["Monitor user feedback", "Track key metrics", "Address any issues"]
                }
            ]
            reasoning = [
                f"Generated {launch_type} launch plan using fallback template",
                f"Error in AI generation: {str(e)}",
                f"Launch score: {raw_data.get('launch_analysis', {}).get('launch_score', 0)}"
            ]
            return {
                "launch_plan": launch_plan_data,
                "timeline": timeline,
                "reasoning": reasoning
            }