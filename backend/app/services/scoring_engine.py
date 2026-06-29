"""
ScoringEngine for Submission Copilot.
Calculates readiness score (0-100%) and rejection risk (0-100%) based on compliance check results.
"""


from typing import List, Dict, Any
from enum import Enum


class ScoringEngine:
    """Calculates submission readiness and rejection risk scores."""

    def __init__(self):
        # Weighting factors for different severity levels
        self.severity_weights = {
            "blocker": 1.0,   # Blockers have maximum impact
            "warning": 0.5,   # Warnings have medium impact
            "info": 0.1       # Info items have minimal impact
        }

        # Category weights for readiness calculation
        self.category_weights = {
            "privacy": 0.20,        # 20% weight - critical for compliance
            "permissions": 0.15,    # 15% weight - important for store acceptance
            "metadata": 0.10,       # 10% weight - affects discoverability
            "screenshots": 0.05,    # 5% weight - affects conversion
            "content_rating": 0.10, # 10% weight - important for audience targeting
            "data_safety": 0.15,    # 15% weight - increasingly important
            "tracking": 0.05,       # 5% weight - privacy related
            "store_listing": 0.05,  # 5% weight - affects discoverability
            "technical": 0.10,      # 10% weight - affects user experience
            "policy": 0.10          # 10% weight - affects overall acceptability
        }

    def calculate_scores(
        self,
        check_results: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Calculate readiness score and rejection risk based on check results.

        Args:
            check_results: List of compliance check results from ComplianceEngine

        Returns:
            Dictionary containing readiness_score, rejection_risk, blocker_count, warning_count
        """
        if not check_results:
            return {
                "readiness_score": 0,
                "rejection_risk": 100,
                "blocker_count": 0,
                "warning_count": 0,
                "passed_count": 0,
                "total_count": 0
            }

        # Count results by severity
        blocker_count = sum(1 for r in check_results if r.get("severity") == "blocker" and not r.get("is_passed", False))
        warning_count = sum(1 for r in check_results if r.get("severity") == "warning" and not r.get("is_passed", False))
        info_count = sum(1 for r in check_results if r.get("severity") == "info" and not r.get("is_passed", False))
        passed_count = sum(1 for r in check_results if r.get("is_passed", False))
        total_count = len(check_results)

        # Calculate readiness score (0-100%)
        # Based on percentage of passed checks, weighted by category importance
        readiness_score = self._calculate_readiness_score(check_results)

        # Calculate rejection risk (0-100%)
        # Based on severity and quantity of failures
        rejection_risk = self._calculate_rejection_risk(
            blocker_count, warning_count, info_count, total_count
        )

        return {
            "readiness_score": round(readiness_score),
            "rejection_risk": round(rejection_risk),
            "blocker_count": blocker_count,
            "warning_count": warning_count,
            "info_count": info_count,
            "passed_count": passed_count,
            "total_count": total_count
        }

    def _calculate_readiness_score(
        self,
        check_results: List[Dict[str, Any]]
    ) -> float:
        """
        Calculate readiness score (0-100%) based on weightedpass rate.

        Args:
            check_results: List of compliance check results

        Returns:
            Readiness score as float (0-100)
        """
        if not check_results:
            return 0.0

        # Calculate weighted score by category
        category_scores = {}
        category_totals = {}

        # Initialize category tracking
        for category in self.category_weights.keys():
            category_scores[category] = 0.0
            category_totals[category] = 0

        # Aggregate results by category
        for result in check_results:
            category = result.get("check_category")
            if category in category_totals:
                category_totals[category] += 1
                if result.get("is_passed", False):
                    category_scores[category] += 1

        # Calculate weighted average
        weighted_score = 0.0
        total_weight = 0.0

        for category, weight in self.category_weights.items():
            if category_totals[category] > 0:
                category_pass_rate = category_scores[category] / category_totals[category]
                weighted_score += category_pass_rate * weight
                total_weight += weight

        # If we have category weights, use them; otherwise fall back to simple average
        if total_weight > 0:
            readiness_score = (weighted_score / total_weight) * 100
        else:
            # Fallback to simple pass rate
            passed_count = sum(1 for r in check_results if r.get("is_passed", False))
            readiness_score = (passed_count / len(check_results)) * 100 if check_results else 0

        # Apply penalty for blockers - each blocker reduces score significantly
        blocker_count = sum(1 for r in check_results
                          if r.get("severity") == "blocker" and not r.get("is_passed", False))
        blocker_penalty = min(blocker_count * 25, 90)  # Each blocker costs up to 25 points, max 90
        readiness_score = max(0, readiness_score - blocker_penalty)

        return min(100.0, max(0.0, readiness_score))

    def _calculate_rejection_risk(
        self,
        blocker_count: int,
        warning_count: int,
        info_count: int,
        total_count: int
    ) -> float:
        """
        Calculate rejection risk (0-100%) based on failure severity and count.

        Args:
            blocker_count: Number of blocker-level failures
            warning_count: Number of warning-level failures
            info_count: Number of info-level failures
            total_count: Total number of checks

        Returns:
            Rejection risk as float (0-100)
        """
        if total_count == 0:
            return 100.0

        # Base risk from failure rate
        failure_rate = (blocker_count + warning_count + info_count) / total_count
        base_risk = failure_rate * 100

        # Blocker multiplier - each blocker significantly increases risk
        blocker_risk = min(blocker_count * 30, 90)  # Each blocker adds up to 30 points

        # Warning contribution
        warning_risk = warning_count * 10  # Each warning adds 10 points

        # Info items have minimal impact on rejection risk
        info_risk = info_count * 2  # Each info item adds 2 points

        # Calculate total risk
        total_risk = base_risk * 0.4 + blocker_risk + warning_risk + info_risk

        # Apply diminishing returns and cap at 100
        rejection_risk = min(100.0, max(0.0, total_risk))

        # Ensure that if \[=\]blockers exist, risk is high
        if blocker_count > 0:
            rejection_risk = max(rejection_risk, 60.0)  # At least 60% risk with any blocker

        return rejection_risk

    def get_score_breakdown(
        self,
        check_results: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Get detailed breakdown of scores by category and severity.

        Args:
            check_results: List of compliance check results

        Returns:
            Detailed breakdown of scoring components
        """
        if not check_results:
            return {
                "by_category": {},
                "by_severity": {"blocker": 0, "warning": 0, "info": 0, "passed": 0},
                "readiness_factors": {},
                "risk_factors": {}
            }

        # Breakdown by category
        category_breakdown = {}
        for category in self.category_weights.keys():
            category_results = [r for r in check_results if r.get("check_category") == category]
            if category_results:
                passed = sum(1 for r in category_results if r.get("is_passed", False))
                total = len(category_results)
                category_breakdown[category] = {
                    "passed": passed,
                    "total": total,
                    "pass_rate": (passed / total * 100) if total > 0 else 0,
                    "weight": self.category_weights.get(category, 0)
                }

        # Breakdown by severity
        severity_breakdown = {
            "blocker": sum(1 for r in check_results
                         if r.get("severity") == "blocker" and not r.get("is_passed", False)),
            "warning": sum(1 for r in check_results
                         if r.get("severity") == "warning" and not r.get("is_passed", False)),
            "info": sum(1 for r in check_results
                      if r.get("severity") == "info" and not r.get("is_passed", False)),
            "passed": sum(1 for r in check_results if r.get("is_passed", False))
        }

        # Calculate factor contributions to scores
        readiness_factors = self._calculate_readiness_factors(check_results)
        risk_factors = self._calculate_risk_factors(
            severity_breakdown["blocker"],
            severity_breakdown["warning"],
            severity_breakdown["info"],
            len(check_results)
        )

        return {
            "by_category": category_breakdown,
            "by_severity": severity_breakdown,
            "readiness_factors": readiness_factors,
            "risk_factors": risk_factors
        }

    def _calculate_readiness_factors(
        self,
        check_results: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """Calculate factors that contribute to readiness score."""
        # Category pass rates
        category_pass_rates = {}
        for category in self.category_weights.keys():
            category_results = [r for r in check_results if r.get("check_category") == category]
            if category_results:
                passed = sum(1 for r in category_results if r.get("is_passed", False))
                total = len(category_results)
                category_pass_rates[category] = (passed / total * 100) if total > 0 else 0

        # Blocker penalty
        blocker_count = sum(1 for r in check_results
                          if r.get("severity") == "blocker" and not r.get("is_passed", False))
        blocker_penalty = min(blocker_count * 25, 90)

        return {
            "category_pass_rates": category_pass_rates,
            "blocker_penalty": blocker_penalty,
            "base_readiness": sum(
                rate * self.category_weights.get(cat, 0)
                for cat, rate in category_pass_rates.items()
            ) / sum(self.category_weights.values()) * 100 if category_pass_rates else 0
        }

    def _calculate_risk_factors(
        self,
        blocker_count: int,
        warning_count: int,
        info_count: int,
        total_count: int
    ) -> Dict[str, Any]:
        """Calculate factors that contribute to rejection risk."""
        if total_count == 0:
            failure_rate = 1.0
        else:
            failure_rate = (blocker_count + warning_count + info_count) / total_count

        return {
            "failure_rate": failure_rate,
            "blocker_count": blocker_count,
            "warning_count": warning_count,
            "info_count": info_count,
            "blocker_contribution": blocker_count * 30,
            "warning_contribution": warning_count * 10,
            "info_contribution": info_count * 2
        }


# Convenience function for easy access
def calculate_submission_scores(
    check_results: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """
    Convenience function to calculate submission scores.

    Args:
        check_results: List of compliance check results

    Returns:
        Dictionary containing readiness_score, rejection_risk, and counts
    """
    engine = ScoringEngine()
    return engine.calculate_scores(check_results)


def get_score_breakdown(
    check_results: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """
    Convenience function to get detailed score breakdown.

    Args:
        check_results: List of compliance check results

    Returns:
        Detailed breakdown of scoring components
    """
    engine = ScoringEngine()
    return engine.get_score_breakdown(check_results)