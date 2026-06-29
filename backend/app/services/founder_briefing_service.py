import json
import logging
from typing import Optional, Dict, Any, List
from datetime import datetime, timedelta
from uuid import UUID

from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app import models
from app.services.gemini_service import gemini_service

logger = logging.getLogger(__name__)


class FounderBriefingService:
    def __init__(self, db_session: Session):
        self.db = db_session

    async def generate_founders_briefing(self, app_id: UUID, user_id: UUID) -> Dict[str, Any]:
        """
        Generate a founder briefing by combining data from:
        - Launch analyses
        - Review intelligence
        - Competitor snapshots
        """
        # Verify app ownership
        app = self.db.query(models.App).filter(
            models.App.id == app_id,
            models.App.user_id == user_id
        ).first()

        if not app:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="App not found or access denied"
            )

        # Get the most recent launch analysis
        latest_analysis = self.db.query(models.Analysis).filter(
            models.Analysis.app_id == app_id
        ).order_by(models.Analysis.created_at.desc()).first()

        # Get the most recent review intelligence
        latest_review_intelligence = self.db.query(models.ReviewIntelligence).filter(
            models.ReviewIntelligence.app_id == app_id
        ).order_by(models.ReviewIntelligence.created_at.desc()).first()

        # Get the most recent competitor snapshots (for all competitors of this app)
        latest_snapshots = self.db.query(models.CompetitorSnapshot).join(
            models.Competitor
        ).filter(
            models.Competitor.app_id == app_id
        ).order_by(
            models.CompetitorSnapshot.fetched_at.desc()
        ).limit(10).all()  # Get recent snapshots for competitors

        # Prepare data for the briefing generation
        briefing_data = {
            "app_name": app.name,
            "launch_analysis": {},
            "review_intelligence": {},
            "competitor_updates": [],
            "recommendations": []
        }

        # Process launch analysis
        if latest_analysis:
            briefing_data["launch_analysis"] = {
                "launch_score": latest_analysis.launch_score,
                "issues_found": latest_analysis.issues_found,
                "recommendations": latest_analysis.recommendations,
                "completed_at": latest_analysis.created_at.isoformat() if latest_analysis.created_at else None
            }

        # Process review intelligence
        if latest_review_intelligence:
            try:
                briefing_data["review_intelligence"] = {
                    "top_complaints": json.loads(latest_review_intelligence.top_complaints) if latest_review_intelligence.top_complaints else [],
                    "top_requested_features": json.loads(latest_review_intelligence.top_requested_features) if latest_review_intelligence.top_requested_features else [],
                    "positive_themes": json.loads(latest_review_intelligence.positive_themes) if latest_review_intelligence.positive_themes else [],
                    "sentiment_summary": json.loads(latest_review_intelligence.sentiment_summary) if latest_review_intelligence.sentiment_summary else {},
                    "analyzed_at": latest_review_intelligence.created_at.isoformat() if latest_review_intelligence.created_at else None
                }
            except json.JSONDecodeError:
                briefing_data["review_intelligence"] = {
                    "top_complaints": [],
                    "top_requested_features": [],
                    "positive_themes": [],
                    "sentiment_summary": {},
                    "analyzed_at": latest_review_intelligence.created_at.isoformat() if latest_review_intelligence.created_at else None
                }

        # Process competitor snapshots
        for snapshot in latest_snapshots:
            try:
                snapshot_data = json.loads(snapshot.latest_data) if hasattr(snapshot, 'latest_data') and snapshot.latest_data else {}
                competitor_name = snapshot.competitor.competitor_name if snapshot.competitor else "Unknown Competitor"

                update = {
                    "competitor_name": competitor_name,
                    "app_name": snapshot_data.get("app_name", ""),
                    "version": snapshot_data.get("version", ""),
                    "rating_change": None,  # Would need to compare with previous snapshot
                    "key_changes": []
                }

                # Extract meaningful changes from snapshot data
                if snapshot_data.get("description"):
                    update["key_changes"].append(f"Description updated")
                if snapshot_data.get("release_notes"):
                    update["key_changes"].append(f"New release: {snapshot_data.get('release_notes')[:100]}...")

                briefing_data["competitor_updates"].append(update)
            except (json.JSONDecodeError, AttributeError) as e:
                logger.warning(f"Could not parse competitor snapshot data: {str(e)}")
                continue

        # Generate insights and recommendations using Gemini
        try:
            briefing_prompt = f"""
            You are a founder's AI assistant. Based on the following data about an app,
            provide a concise briefing with key insights and actionable recommendations.

            App Name: {briefing_data['app_name']}

            Launch Analysis:
            - Launch Score: {briefing_data['launch_analysis'].get('launch_score', 'N/A')}/100
            - Issues Found: {json.loads(briefing_data['launch_analysis'].get('issues_found', '[]')) if briefing_data['launch_analysis'].get('issues_found') else []}

            Review Intelligence:
            - Top Complaints: {json.loads(briefing_data['review_intelligence'].get('top_complaints', '[]')) if briefing_data['review_intelligence'].get('top_complaints') else []}
            - Top Requested Features: {json.loads(briefing_data['review_intelligence'].get('top_requested_features', '[]')) if briefing_data['review_intelligence'].get('top_requested_features') else []}
            - Positive Themes: {json.loads(briefing_data['review_intelligence'].get('positive_themes', '[]')) if briefing_data['review_intelligence'].get('positive_themes') else []}

            Competitor Updates:
            {json.dumps(briefing_data['competitor_updates'], indent=2)}

            Please provide a briefing in JSON format with the following structure:
            {{
                "launch_score": <integer 0-100>,
                "rejection_risk": <integer 0-100>,
                "top_user_request": "<string or null>",
                "competitor_update": "<string or null>",
                "recommended_action": "<string or null>",
                "key_insights": ["<string>", "<string>", ...]
            }}

            Base your analysis on:
            1. The launch score indicates how ready the app is for launch
            2. Look at review intelligence for user pain points and requests
            3. Consider competitor updates for market context
            4. Provide actionable, specific recommendations
            """

            # Use Gemini to generate the briefing insights
            briefing_result = await gemini_service.analyze_launch_readiness({
                "founder_briefing_request": briefing_prompt,
                "app_data": briefing_data
            })

            # Extract insights from the result, with fallbacks
            if isinstance(briefing_result, dict):
                final_briefing = {
                    "launch_score": briefing_result.get("launch_score", latest_analysis.launch_score if latest_analysis else 0),
                    "rejection_risk": briefing_result.get("rejection_risk", 0),  # We'd need to calculate this from analysis
                    "top_user_request": briefing_result.get("top_user_request"),
                    "competitor_update": briefing_result.get("competitor_update"),
                    "recommended_action": briefing_result.get("recommended_action"),
                    "key_insights": briefing_result.get("key_insights", [])
                }
            else:
                # Fallback if Gemini doesn't return expected format
                final_briefing = self._generate_fallback_briefing(briefing_data, latest_analysis, latest_review_intelligence)

        except Exception as e:
            logger.error(f"Error generating founder briefing with Gemini: {str(e)}")
            final_briefing = self._generate_fallback_briefing(briefing_data, latest_analysis, latest_review_intelligence)

        return final_briefing

    def _generate_fallback_briefing(self, briefing_data: Dict[str, Any],
                                  latest_analysis: Optional[models.Analysis],
                                  latest_review_intelligence: Optional[models.ReviewIntelligence]) -> Dict[str, Any]:
        """
        Generate a fallback briefing when Gemini analysis fails.
        """
        # Extract launch score
        launch_score = latest_analysis.launch_score if latest_analysis and latest_analysis.launch_score is not None else 0

        # Estimate rejection risk (inverse of launch score for simplicity)
        rejection_risk = max(0, 100 - launch_score) if launch_score else 50

        # Get top user request from review intelligence
        top_user_request = None
        if latest_review_intelligence and latest_review_intelligence.top_requested_features:
            try:
                features = json.loads(latest_review_intelligence.top_requested_features)
                if features and isinstance(features, list) and len(features) > 0:
                    top_user_request = features[0]
            except (json.JSONDecodeError, TypeError):
                pass

        # Generate competitor update summary
        competitor_update = None
        if briefing_data["competitor_updates"]:
            updates = []
            for update in briefing_data["competitor_updates"][:3]:  # Top 3 competitors
                if update.get("key_changes"):
                    updates.append(f"{update['competitor_name']}: {', '.join(update['key_changes'][:2])}")
            if updates:
                competitor_update = "; ".join(updates)

        # Generate recommended action
        recommended_action = "Monitor user feedback and competitor activity"
        if top_user_request:
            recommended_action = f"Consider implementing user-requested feature: {top_user_request}"
        elif launch_score < 70:
            recommended_action = "Focus on improving app quality before major launch"

        return {
            "launch_score": launch_score,
            "rejection_risk": rejection_risk,
            "top_user_request": top_user_request,
            "competitor_update": competitor_update,
            "recommended_action": recommended_action,
            "key_insights": [
                f"Launch readiness score: {launch_score}/100",
                f"Analyzed {len(briefing_data['competitor_updates'])} competitor updates",
                f"Review intelligence {'available' if latest_review_intelligence else 'not available'}"
            ]
        }