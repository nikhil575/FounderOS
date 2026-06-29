import json
import logging
from typing import Optional, Dict, Any, List
from datetime import datetime, timedelta
from uuid import UUID

from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app import models
from app.services.gemini_service import gemini_service
from app.services.founder_briefing_service import FounderBriefingService

logger = logging.getLogger(__name__)


class FounderAdvisorService:
    def __init__(self, db_session: Session):
        self.db = db_session

    async def generate_founders_advice(self, app_id: UUID, user_id: UUID) -> Dict[str, Any]:
        """
        Generate founder advice by analyzing:
        - Launch analyses
        - Review intelligence
        - Competitor intelligence

        Architecture:
        Step 1: Rule Engine determines priorities and finds patterns
        Step 2: Gemini converts findings into actionable explanations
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

        # Step 1: Gather all data using rule-based approach
        raw_data = await self._gather_founders_data(app_id, user_id)

        # Step 2: Use rule engine to determine priorities and patterns
        rule_based_results = self._apply_rule_engine(raw_data)

        # Step 3: Use Gemini to convert findings into actionable advice
        # (Gemini explains findings but does not invent priorities)
        final_advice = await self._convert_to_actionable_advice(
            rule_based_results,
            raw_data
        )

        return final_advice

    async def _gather_founders_data(self, app_id: UUID, user_id: UUID) -> Dict[str, Any]:
        """Gather all input data from the three sources"""
        
        # Get app
        # Get app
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

        # Prepare raw data for processing
        raw_data = {
            "app_name": app.name,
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

    def _apply_rule_engine(self, raw_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Step 1: Rule Engine determines priorities and finds patterns.
        This is where we apply business logic to determine what's important.
        """
        app_name = raw_data["app_name"]
        launch_analysis = raw_data["launch_analysis"]
        review_intelligence = raw_data["review_intelligence"]
        competitor_snapshots = raw_data["competitor_snapshots"]

        # Initialize results
        rule_results = {
            "top_priority": "No specific priority identified",
            "priority_reasons": [],  # Why this is the top priority
            "recommended_actions": [],
            "identified_opportunities": [],
            "launch_improvements": [],
            "confidence_factors": []  # Factors that contribute to confidence score
        }

        # Analyze review intelligence for top priority
        if review_intelligence and review_intelligence.get("top_complaints"):
            top_complaints = review_intelligence["top_complaints"]
            if isinstance(top_complaints, list) and len(top_complaints) > 0:
                # Take the most frequent complaint as top priority
                top_priority = str(top_complaints[0]) if top_complaints[0] else "Address user complaints"
                rule_results["top_priority"] = top_priority
                rule_results["priority_reasons"].append(f"Based on review intelligence: '{top_priority}' was identified as a top complaint in user reviews")
                rule_results["confidence_factors"].append("Strong signal from user review complaints")

                # Generate specific recommended actions based on the complaint
                complaint_lower = top_priority.lower()
                if "onboard" in complaint_lower or "sign up" in complaint_lower or "login" in complaint_lower:
                    rule_results["recommended_actions"] = [
                        "Simplify the onboarding flow",
                        "Add tooltips or walkthroughs for first-time users",
                        "Reduce the number of steps required to start using the app"
                    ]
                elif "performance" in complaint_lower or "slow" in complaint_lower or "speed" in complaint_lower:
                    rule_results["recommended_actions"] = [
                        "Optimize app performance and load times",
                        "Implement caching strategies",
                        "Reduce bundle size and optimize images"
                    ]
                elif "crash" in complaint_lower or "bug" in complaint_lower or "error" in complaint_lower:
                    rule_results["recommended_actions"] = [
                        "Fix reported bugs and stability issues",
                        "Implement better error handling",
                        "Increase testing coverage for crash-prone areas"
                    ]
                elif "feature" in complaint_lower or "missing" in complaint_lower:
                    rule_results["recommended_actions"] = [
                        "Prioritize development of requested features",
                        "Create a feature request voting system",
                        "Regularly survey users for feature priorities"
                    ]
                    rule_results["identified_opportunities"] = [f"Implement {top_priority} to meet user demand"]
                elif "ui" in complaint_lower or "interface" in complaint_lower or "design" in complaint_lower:
                    rule_results["recommended_actions"] = [
                        "Improve user interface design and usability",
                        "Conduct user testing for interface elements",
                        "Follow platform-specific design guidelines"
                    ]
                else:
                    rule_results["recommended_actions"] = [
                        f"Address user concerns about: {top_priority}",
                        "Gather more specific feedback through user surveys",
                        "Monitor reviews for related complaints"
                    ]

        # If no complaints, check for feature requests
        elif review_intelligence and review_intelligence.get("top_requested_features"):
            top_features = review_intelligence["top_requested_features"]
            if isinstance(top_features, list) and len(top_features) > 0:
                top_priority = str(top_features[0]) if top_features[0] else "Implement requested features"
                rule_results["top_priority"] = top_priority
                rule_results["priority_reasons"].append(f"Based on review intelligence: '{top_priority}' was identified as a top requested feature in user reviews")
                rule_results["confidence_factors"].append("Strong signal from user feature requests")
                rule_results["recommended_actions"] = [
                    f"Prioritize implementation of: {top_priority}",
                    "Consider adding this feature to your roadmap",
                    "Validate demand with additional user research"
                ]
                rule_results["identified_opportunities"] = [f"Implement {top_priority} to meet user demand"]

        # Analyze launch analysis for improvements and opportunities
        if launch_analysis:
            launch_score = launch_analysis.get("launch_score")
            if launch_score is not None and isinstance(launch_score, (int, float)):
                if launch_score < 70:
                    rule_results["launch_improvements"].append(f"Current launch score is {launch_score}/100 - focus on improving core app quality before major launch")
                    if launch_score < 50:
                        rule_results["launch_improvements"].append("Address critical issues blocking launch readiness")
                    rule_results["confidence_factors"].append("Clear launch score improvement needed")
                elif launch_score < 85:
                    rule_results["launch_improvements"].append(f"Launch score is {launch_score}/100 - good progress, but room for optimization")
                else:
                    rule_results["launch_improvements"].append(f"Launch score is {launch_score}/100 - app appears ready for launch")

                # Add specific recommendations from analysis
                if launch_analysis.get("recommendations"):
                    try:
                        recs = json.loads(launch_analysis["recommendations"]) if isinstance(launch_analysis["recommendations"], str) else launch_analysis["recommendations"]
                        if isinstance(recs, list) and len(recs) > 0:
                            # Add up to 2 analysis-based recommendations
                            for rec in recs[:2]:
                                if rec and isinstance(rec, str) and len(rec.strip()) > 0:
                                    rule_results["launch_improvements"].append(f"From launch analysis: {rec}")
                                    rule_results["confidence_factors"].append("Specific recommendation from launch analysis")
                    except (json.JSONDecodeError, TypeError):
                        pass

                # Add optimization opportunities
                if launch_analysis.get("optimization_opportunities"):
                    try:
                        opps = json.loads(launch_analysis["optimization_opportunities"]) if isinstance(launch_analysis["optimization_opportunities"], str) else launch_analysis["optimization_opportunities"]
                        if isinstance(opps, list) and len(opps) > 0:
                            for opp in opps[:2]:  # Limit to 2
                                if opp and isinstance(opp, str) and len(opp.strip()) > 0:
                                    rule_results["identified_opportunities"].append(f"Optimization opportunity: {opp}")
                                    rule_results["confidence_factors"].append("Optimization opportunity identified")
                    except (json.JSONDecodeError, TypeError):
                        pass

                # Add compliance considerations
                if launch_analysis.get("compliance_risks"):
                    try:
                        risks = json.loads(launch_analysis["compliance_risks"]) if isinstance(launch_analysis["compliance_risks"], str) else launch_analysis["compliance_risks"]
                        if isinstance(risks, list) and len(risks) > 0:
                            for risk in risks[:2]:  # Limit to 2
                                if risk and isinstance(risk, str) and len(risk.strip()) > 0:
                                    rule_results["launch_improvements"].append(f"Address compliance risk: {risk}")
                                    rule_results["confidence_factors"].append("Compliance risk identified")
                    except (json.JSONDecodeError, TypeError):
                        pass

        # Analyze competitor intelligence for identified opportunities
        if competitor_snapshots and len(competitor_snapshots) > 0:
            # Look for patterns in competitor updates
            competitor_features = []
            competitor_ratios = []

            for snapshot in competitor_snapshots[:5]:  # Check top 5 competitors
                if snapshot.get("app_name"):
                    competitor_features.append(snapshot["app_name"])
                if snapshot.get("rating") and snapshot.get("review_count"):
                    # Simple competitor analysis: rating normalized by review count
                    if snapshot["review_count"] > 0:
                        competitor_ratios.append(snapshot["rating"] / max(1, snapshot["review_count"] / 100))

                # Look for feature-related changes
                key_changes = snapshot.get("key_changes", [])
                for change in key_changes:
                    if "feature" in change.lower() or "functionality" in change.lower():
                        competitor_features.append(change)

            if competitor_features:
                # Deduplicate and add as identified opportunities
                unique_features = list(set(competitor_features))[:3]
                for feature in unique_features:
                    if feature and len(feature.strip()) > 0:
                        rule_results["identified_opportunities"].append(f"Competitor insight: Consider {feature} based on competitor activity")
                        rule_results["confidence_factors"].append("Competitive analysis insight")

        # Ensure we have at least some recommendations
        if not rule_results["recommended_actions"] or rule_results["recommended_actions"] == ["Monitor user feedback and system performance"]:
            if launch_analysis and launch_analysis.get("launch_score", 100) < 75:
                rule_results["recommended_actions"] = [
                    "Focus on improving core app quality and stability",
                    "Address any critical bugs or performance issues",
                    "Gather user feedback before major feature releases"
                ]
                if not any("quality" in reason.lower() for reason in rule_results["priority_reasons"]):
                    rule_results["priority_reasons"].append("Based on launch score below 75, prioritize quality improvements")
            else:
                rule_results["recommended_actions"] = [
                    "Continue monitoring user feedback and app performance",
                    "Regularly update the app based on user needs",
                    "Maintain current feature set while gathering more data"
                ]
                if not rule_results["priority_reasons"]:
                    rule_results["priority_reasons"] = ["App appears to be performing adequately; maintain and monitor"]

        # Ensure we have priority reasons
        if not rule_results["priority_reasons"]:
            rule_results["priority_reasons"] = ["Analysis complete based on available data"]

        # Deduplicate lists
        def deduplicate_list(items):
            seen = set()
            result = []
            for item in items:
                if item not in seen:
                    seen.add(item)
                    result.append(item)
            return result

        rule_results["recommended_actions"] = deduplicate_list(rule_results["recommended_actions"])
        rule_results["identified_opportunities"] = deduplicate_list(rule_results["identified_opportunities"])
        rule_results["launch_improvements"] = deduplicate_list(rule_results["launch_improvements"])
        rule_results["priority_reasons"] = deduplicate_list(rule_results["priority_reasons"])
        rule_results["confidence_factors"] = deduplicate_list(rule_results["confidence_factors"])

        # Limit lists to reasonable sizes
        rule_results["recommended_actions"] = rule_results["recommended_actions"][:5]
        rule_results["identified_opportunities"] = rule_results["identified_opportunities"][:5]
        rule_results["launch_improvements"] = rule_results["launch_improvements"][:5]
        rule_results["priority_reasons"] = rule_results["priority_reasons"][:5]
        rule_results["confidence_factors"] = rule_results["confidence_factors"][:5]

        return rule_results

    async def _convert_to_actionable_advice(self, rule_results: Dict[str, Any], raw_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Step 2: Gemini converts findings into actionable advice.
        Gemini explains the findings but does not invent priorities.
        """
        # Prepare prompt for Gemini - focused on explanation, not priority determination
        explanation_prompt = f"""
        You are a founder's AI assistant. Based on the following analysis results from our rule engine,
        provide clear, actionable explanations for the findings. Do NOT change the priorities or recommendations.
        Your role is to explain WHY these findings matter in a clear, concise way.

        App Name: {raw_data['app_name']}

        RULE ENGINE ANALYSIS RESULTS:
        - Top Priority: {rule_results['top_priority']}
        - Priority Reasons: {json.dumps(rule_results['priority_reasons'])}
        - Recommended Actions: {json.dumps(rule_results['recommended_actions'])}
        - Identified Opportunities: {json.dumps(rule_results['identified_opportunities'])}
        - Launch Improvements: {json.dumps(rule_results['launch_improvements'])}
        - Confidence Factors: {json.dumps(rule_results['confidence_factors'])}

        TASK:
        For each finding above, provide a clear, actionable explanation that helps a founder understand:
        1. Why this finding is important
        2. What impact addressing it could have
        3. Any relevant context from the data

        Return your explanations in JSON format with this structure:
        {{
            "top_priority_explanation": "<string>",
            "priority_reasons_explanations": ["<string>", "<string>", ...],
            "recommended_actions_explanations": ["<string>", "<string>", ...],
            "identified_opportunities_explanations": ["<string>", "<string>", ...],
            "launch_improvements_explanations": ["<string>", "<string>", ...],
            "overall_confidence_assessment": "<string>"
        }}

        IMPORTANT:
        - DO NOT change the top priority, recommended actions, identified opportunities, or launch improvements
        - ONLY provide explanations for what the rule engine has already determined
        - Keep explanations concise and actionable
        - Base explanations only on the data provided above
        """

        try:
            # Use Gemini to generate explanations
            gemini_result = await gemini_service.analyze_launch_readiness({
                "founder_advisor_explanation_request": explanation_prompt,
                "app_data": raw_data
            })

            # Process Gemini's explanation results
            if isinstance(gemini_result, dict):
                # Calculate confidence score based on confidence factors and data completeness
                confidence_score = self._calculate_confidence_score(rule_results, raw_data)

                final_advice = {
                    "top_priority": rule_results["top_priority"],
                    "reasoning": gemini_result.get("priority_reasons_explanations", rule_results["priority_reasons"]),
                    "recommended_actions": gemini_result.get("recommended_actions_explanations", rule_results["recommended_actions"]),
                    "identified_opportunities": gemini_result.get("identified_opportunities_explanations", rule_results["identified_opportunities"]),
                    "launch_improvements": gemini_result.get("launch_improvements_explanations", rule_results["launch_improvements"]),
                    "confidence_score": confidence_score
                }
            else:
                # Fallback if Gemini doesn't return expected format
                confidence_score = self._calculate_confidence_score(rule_results, raw_data)
                final_advice = {
                    "top_priority": rule_results["top_priority"],
                    "reasoning": rule_results["priority_reasons"],
                    "recommended_actions": rule_results["recommended_actions"],
                    "identified_opportunities": rule_results["identified_opportunities"],
                    "launch_improvements": rule_results["launch_improvements"],
                    "confidence_score": confidence_score
                }

        except Exception as e:
            logger.error(f"Error generating founder advice explanations with Gemini: {str(e)}")
            # Fallback to rule-based results with calculated confidence
            confidence_score = self._calculate_confidence_score(rule_results, raw_data)
            final_advice = {
                "top_priority": rule_results["top_priority"],
                "reasoning": rule_results["priority_reasons"],
                "recommended_actions": rule_results["recommended_actions"],
                "identified_opportunities": rule_results["identified_opportunities"],
                "launch_improvements": rule_results["launch_improvements"],
                "confidence_score": confidence_score
            }

        return final_advice

    def _calculate_confidence_score(self, rule_results: Dict[str, Any], raw_data: Dict[str, Any]) -> int:
        """
        Calculate a confidence score (0-100) based on:
        1. Number and strength of confidence factors from rule engine
        2. Completeness of input data
        3. Consistency of signals across data sources
        """
        base_score = 50  # Start with moderate confidence

        # Adjust based on confidence factors from rule engine
        confidence_factors = rule_results.get("confidence_factors", [])
        base_score += len(confidence_factors) * 5  # 5 points per factor

        # Adjust based on data completeness
        data_completeness = 0
        if raw_data.get("launch_analysis") and raw_data["launch_analysis"].get("launch_score") is not None:
            data_completeness += 25
        if raw_data.get("review_intelligence") and (
            raw_data["review_intelligence"].get("top_complaints") or
            raw_data["review_intelligence"].get("top_requested_features")
        ):
            data_completeness += 25
        if raw_data.get("competitor_snapshots") and len(raw_data["competitor_snapshots"]) > 0:
            data_completeness += 25

        base_score += data_completeness

        # Ensure score is within bounds
        confidence_score = max(0, min(100, base_score))

        return confidence_score