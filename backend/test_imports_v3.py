#!/usr/bin/env python3
"""
Test script to verify that our Submission Copilot components can be imported
by mocking the database dependency.
"""

import sys
import os
from unittest.mock import MagicMock

# Add the backend directory to the path
sys.path.insert(0, os.path.join(os.path.dirname(__file__)))

# Mock the database module before importing anything from app
sys.modules['app.database'] = MagicMock()
sys.modules['app.models'] = MagicMock()

# Now we can import our service modules
def test_checklist_engine():
    """Test that ChecklistEngine can be imported and used."""
    print("Testing ChecklistEngine...")
    try:
        from app.services.checklist_engine import ChecklistEngine
        from app.models import StoreType

        engine = ChecklistEngine()
        print("[PASS] ChecklistEngine imported successfully")

        # Test getting checklists
        gp_checklist = engine.get_checklist(StoreType.google_play)
        print(f"[PASS] Retrieved {len(gp_checklist)} Google Play checklist items")

        ios_checklist = engine.get_checklist(StoreType.app_store)
        print(f"[PASS] Retrieved {len(ios_checklist)} App Store checklist items")

        return True
    except Exception as e:
        print(f"[FAIL] ChecklistEngine test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

def test_compliance_engine():
    """Test that ComplianceEngine can be imported and used."""
    print("\nTesting ComplianceEngine...")
    try:
        from app.services.compliance_engine import ComplianceEngine

        engine = ComplianceEngine()
        print("[PASS] ComplianceEngine imported successfully")

        # Test with minimal audit data
        audit_data = {
            "privacy_policy_url": "https://example.com/privacy",
            "app_title": "Test App",
            "description": "A test app for verification"
        }

        results = engine.run_compliance_checks(audit_data)
        print(f"[PASS] Ran compliance checks, got {len(results)} results")

        return True
    except Exception as e:
        print(f"[FAIL] ComplianceEngine test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

def test_scoring_engine():
    """Test that ScoringEngine can be imported and used."""
    print("\nTesting ScoringEngine...")
    try:
        from app.services.scoring_engine import ScoringEngine

        engine = ScoringEngine()
        print("[PASS] ScoringEngine imported successfully")

        # Test with sample results
        sample_results = [
            {
                "check_category": "privacy",
                "check_name": "privacy_policy_url",
                "is_passed": True,
                "severity": "info"
            },
            {
                "check_category": "metadata",
                "check_name": "app_title_length",
                "is_passed": False,
                "severity": "warning"
            }
        ]

        scores = engine.calculate_scores(sample_results)
        print(f"[PASS] Calculated scores: {scores}")

        return True
    except Exception as e:
        print(f"[FAIL] ScoringEngine test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

def test_fix_recommendation_engine():
    """Test that FixRecommendationEngine can be imported and used."""
    print("\nTesting FixRecommendationEngine...")
    try:
        from app.services.fix_recommendation_engine import FixRecommendationEngine

        engine = FixRecommendationEngine()
        print("[PASS] FixRecommendationEngine imported successfully")

        # Test with sample failed results
        sample_results = [
            {
                "check_name": "privacy_policy_url",
                "check_category": "privacy",
                "is_passed": False,
                "severity": "blocker",
                "fix_priority": 1,
                "actual_value": "Not provided",
                "expected_value": "Valid URL"
            }
        ]

        recommendations = engine.generate_recommendations(sample_results)
        print(f"[PASS] Generated {len(recommendations)} recommendations")

        return True
    except Exception as e:
        print(f"[FAIL] FixRecommendationEngine test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

def test_submission_copilot_service():
    """Test that SubmissionCopilotService can be imported."""
    print("\nTesting SubmissionCopilotService...")
    try:
        from app.services.submission_copilot_service import SubmissionCopilotService

        print("[PASS] SubmissionCopilotService imported successfully")
        return True
    except Exception as e:
        print(f"[FAIL] SubmissionCopilotService test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    print("Running Submission Copilot Component Tests (with mocked dependencies)\n")

    tests = [
        test_checklist_engine,
        test_compliance_engine,
        test_scoring_engine,
        test_fix_recommendation_engine,
        test_submission_copilot_service
    ]

    passed = 0
    total = len(tests)

    for test in tests:
        if test():
            passed += 1

    print(f"\n\nResults: {passed}/{total} tests passed")

    if passed == total:
        print("PASS: All tests passed!")
        sys.exit(0)
    else:
        print("FAIL: Some tests failed")
        sys.exit(1)