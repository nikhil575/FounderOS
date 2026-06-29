"""
SubmissionCopilotService for Submission Copilot.
Orchestrates the entire submission audit process: checklist evaluation,
compliance checking, scoring, and fix recommendations.
"""


from typing import List, Dict, Any, Optional
from uuid import UUID
from datetime import datetime

from sqlalchemy.orm import Session

from app.services.checklist_engine import ChecklistEngine
from app.services.compliance_engine import ComplianceEngine, run_compliance_audit
from app.services.scoring_engine import ScoringEngine, calculate_submission_scores
from app.services.fix_recommendation_engine import FixRecommendationEngine, generate_fix_recommendations
from app import models
from app.database import SessionLocal


class SubmissionCopilotService:
    """Orchestrates submission audit processes."""

    def __init__(self, db_session: Optional[Session] = None):
        """Initialize the service with optional database session."""
        self.db = db_session or SessionLocal()
        self.checklist_engine = ChecklistEngine()
        self.compliance_engine = ComplianceEngine()
        self.scoring_engine = ScoringEngine()
        self.fix_recommendation_engine = FixRecommendationEngine()

    def start_audit(
        self,
        app_id: UUID,
        store_version: Optional[str],
        store_type: models.StoreType,
        audit_type: models.AuditType = models.AuditType.initial
    ) -> models.SubmissionAudit:
        """
        Start a new submission audit.

        Args:
            app_id: ID of the app being audited
            store_version: Version string for store listing
            store_type: Store type (Google Play or App Store)
            audit_type: Type of audit to perform

        Returns:
            Created SubmissionAudit record
        """
        # Create submission audit record
        submission_audit = models.SubmissionAudit(
            app_id=app_id,
            store_version=store_version,
            store_type=store_type,
            audit_type=audit_type,
            status=models.SubmissionAuditStatus.pending
        )

        self.db.add(submission_audit)
        self.db.commit()
        self.db.refresh(submission_audit)

        return submission_audit

    def run_audit(
        self,
        submission_audit_id: UUID,
        audit_data: Dict[str, Any]
    ) -> models.SubmissionAudit:
        """
        Run a complete submission audit.

        Args:
            submission_audit_id: ID of the submission audit to run
            audit_data: Data collected for the audit (app info, store listing, build analysis, etc.)

        Returns:
            Updated SubmissionAudit record with results
        """
        # Get the submission audit
        submission_audit = self.db.query(models.SubmissionAudit).filter(
            models.SubmissionAudit.id == submission_audit_id
        ).first()

        if not submission_audit:
            raise ValueError(f"Submission audit {submission_audit_id} not found")

        # Update status
        submission_audit.status = models.SubmissionAuditStatus.in_progress
        submission_audit.started_at = datetime.utcnow()
        self.db.commit()

        try:
            # Step 1: Run checklist evaluation
            checklist_results = self._run_checklist_evaluation(
                submission_audit.store_type,
                audit_data,
                submission_audit_id
            )

            # Step 2: Run compliance checks
            compliance_results = self.compliance_engine.run_compliance_checks(audit_data)

            # Step 3: Combine results for scoring
            all_results = checklist_results + compliance_results

            # Step 4: Store audit results
            self._store_audit_results(submission_audit_id, all_results)

            # Step 5: Calculate scores
            scores = self.scoring_engine.calculate_scores(all_results)
            submission_audit.readiness_score = scores["readiness_score"]
            submission_audit.rejection_risk = scores["rejection_risk"]
            submission_audit.blocker_count = scores["blocker_count"]
            submission_audit.warning_count = scores["warning_count"]

            # Step 6: Generate fix recommendations
            recommendations = self.fix_recommendation_engine.generate_recommendations(all_results)
            # Note: Recommendations would typically be stored separately or returned in response

            # Step 7: Update submission audit with completion
            submission_audit.status = models.SubmissionAuditStatus.completed
            submission_audit.completed_at = datetime.utcnow()
            self.db.commit()
            self.db.refresh(submission_audit)

            return submission_audit

        except Exception as e:
            # Update status to failed on error
            submission_audit.status = models.SubmissionAuditStatus.failed
            self.db.commit()
            raise e

    def _run_checklist_evaluation(
        self,
        store_type: models.StoreType,
        audit_data: Dict[str, Any],
        submission_audit_id: UUID
    ) -> List[Dict[str, Any]]:
        """
        Run checklist evaluation for the specified store type.

        Args:
            store_type: Store type to evaluate against
            audit_data: Audit data to evaluate
            submission_audit_id: ID of the submission audit

        Returns:
            List of checklist evaluation results
        """
        # Get appropriate checklist
        checklist = self.checklist_engine.get_checklist(store_type)

        results = []
        for item in checklist:
            # Evaluate each checklist item
            result = self.checklist_engine.evaluate_checklist_item(
                store_type,
                item["name"],
                audit_data
            )

            # Add submission_audit_id for storage
            result["submission_audit_id"] = str(submission_audit_id)
            results.append(result)

        return results

    def _store_audit_results(
        self,
        submission_audit_id: UUID,
        results: List[Dict[str, Any]]
    ) -> None:
        """
        Store audit results in the database.

        Args:
            submission_audit_id: ID of the submission audit
            results: List of audit results to store
        """
        # Store audit results
        audit_results = []
        checklist_results = []

        for result in results:
            # Determine if this is an audit result or checklist result
            # Based on whether it has check_category (audit) or checklist_item_name (checklist)
            if "check_category" in result:
                # Audit result
                audit_result = models.AuditResult(
                    submission_audit_id=submission_audit_id,
                    check_category=models.CheckCategory(result["check_category"]),
                    check_name=result["check_name"],
                    check_description=result.get("check_description"),
                    is_passed=result["is_passed"],
                    severity=models.AuditResultSeverity(result["severity"]),
                    actual_value=result.get("actual_value"),
                    expected_value=result.get("expected_value"),
                    recommendation=result.get("recommendation"),
                    fix_priority=result.get("fix_priority"),
                    evidence=result.get("evidence")
                )
                audit_results.append(audit_result)
            elif "checklist_item_name" in result:
                # Checklist result
                checklist_result = models.ChecklistResult(
                    submission_audit_id=submission_audit_id,
                    checklist_item_name=result["checklist_item_name"],
                    checklist_category=result.get("checklist_category", ""),
                    is_passed=result["is_passed"],
                    notes=result.get("notes")
                )
                checklist_results.append(checklist_result)

        # Bulk insert for efficiency
        if audit_results:
            self.db.bulk_save_objects(audit_results)
        if checklist_results:
            self.db.bulk_save_objects(checklist_results)

        self.db.commit()

    def get_audit_results(
        self,
        submission_audit_id: UUID
    ) -> Dict[str, Any]:
        """
        Get results for a submission audit.

        Args:
            submission_audit_id: ID of the submission audit

        Returns:
            Dictionary containing audit information and results
        """
        # Get submission audit
        submission_audit = self.db.query(models.SubmissionAudit).filter(
            models.SubmissionAudit.id == submission_audit_id
        ).first()

        if not submission_audit:
            raise ValueError(f"Submission audit {submission_audit_id} not found")

        # Get audit results
        audit_results = self.db.query(models.AuditResult).filter(
            models.AuditResult.submission_audit_id == submission_audit_id
        ).all()

        # Get checklist results
        checklist_results = self.db.query(models.ChecklistResult).filter(
            models.ChecklistResult.submission_audit_id == submission_audit_id
        ).all()

        # Calculate scores from results
        all_results = []
        for result in audit_results:
            all_results.append({
                "check_category": result.check_category.value,
                "check_name": result.check_name,
                "check_description": result.check_description,
                "is_passed": result.is_passed,
                "severity": result.severity.value,
                "actual_value": result.actual_value,
                "expected_value": result.expected_value,
                "recommendation": result.recommendation,
                "fix_priority": result.fix_priority,
                "evidence": result.evidence
            })

        for result in checklist_results:
            all_results.append({
                "checklist_item_name": result.checklist_item_name,
                "checklist_category": result.checklist_category,
                "is_passed": result.is_passed,
                "notes": result.notes
            })

        # Calculate scores
        scores = self.scoring_engine.calculate_scores(all_results)

        # Generate recommendations
        recommendations = self.fix_recommendation_engine.generate_recommendations(all_results)

        return {
            "submission_audit": {
                "id": str(submission_audit.id),
                "app_id": str(submission_audit.app_id),
                "store_version": submission_audit.store_version,
                "store_type": submission_audit.store_type.value,
                "audit_type": submission_audit.audit_type.value,
                "status": submission_audit.status.value,
                "readiness_score": submission_audit.readiness_score,
                "rejection_risk": submission_audit.rejection_risk,
                "blocker_count": submission_audit.blocker_count,
                "warning_count": submission_audit.warning_count,
                "started_at": submission_audit.started_at.isoformat() if submission_audit.started_at else None,
                "completed_at": submission_audit.completed_at.isoformat() if submission_audit.completed_at else None,
                "created_at": submission_audit.created_at.isoformat(),
                "updated_at": submission_audit.updated_at.isoformat()
            },
            "audit_results": [
                {
                    "id": str(result.id),
                    "check_category": result.check_category.value,
                    "check_name": result.check_name,
                    "check_description": result.check_description,
                    "is_passed": result.is_passed,
                    "severity": result.severity.value,
                    "actual_value": result.actual_value,
                    "expected_value": result.expected_value,
                    "recommendation": result.recommendation,
                    "fix_priority": result.fix_priority,
                    "evidence": result.evidence
                }
                for result in audit_results
            ],
            "checklist_results": [
                {
                    "id": str(result.id),
                    "checklist_item_name": result.checklist_item_name,
                    "checklist_category": result.checklist_category,
                    "is_passed": result.is_passed,
                    "notes": result.notes
                }
                for result in checklist_results
            ],
            "scores": scores,
            "recommendations": recommendations,
            "recommendation_summary": self.fix_recommendation_engine.get_recommendation_summary(recommendations)
        }

    def get_audit_history(
        self,
        app_id: UUID,
        limit: int = 10
    ) -> List[Dict[str, Any]]:
        """
        Get audit history for an app.

        Args:
            app_id: ID of the app
            limit: Maximum number of audits to return

        Returns:
            List of submission audit summaries
        """
        audits = self.db.query(models.SubmissionAudit).filter(
            models.SubmissionAudit.app_id == app_id
        ).order_by(
            models.SubmissionAudit.created_at.desc()
        ).limit(limit).all()

        return [
            {
                "id": str(audit.id),
                "store_version": audit.store_version,
                "store_type": audit.store_type.value,
                "audit_type": audit.audit_type.value,
                "status": audit.status.value,
                "readiness_score": audit.readiness_score,
                "rejection_risk": audit.rejection_risk,
                "blocker_count": audit.blocker_count,
                "warning_count": audit.warning_count,
                "started_at": audit.started_at.isoformat() if audit.started_at else None,
                "completed_at": audit.completed_at.isoformat() if audit.completed_at else None,
                "created_at": audit.created_at.isoformat()
            }
            for audit in audits
        ]

    def close(self):
        """Close the database session."""
        self.db.close()


# Convenience function for easy access
def run_submission_audit(
    app_id: UUID,
    store_version: Optional[str],
    store_type: models.StoreType,
    audit_data: Dict[str, Any],
    audit_type: models.AuditType = models.AuditType.initial
) -> Dict[str, Any]:
    """
    Convenience function to run a complete submission audit.

    Args:
        app_id: ID of the app being audited
        store_version: Version string for store listing
        store_type: Store type (Google Play or App Store)
        audit_data: Data collected for the audit
        audit_type: Type of audit to perform

    Returns:
        Complete audit results
    """
    service = SubmissionCopilotService()
    try:
        # Start audit
        submission_audit = service.start_audit(
            app_id, store_version, store_type, audit_type
        )

        # Run audit
        results = service.run_audit(submission_audit.id, audit_data)

        # Get final results
        return service.get_audit_results(submission_audit.id)
    finally:
        service.close()