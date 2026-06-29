"""
ComplianceEngine for Submission Copilot.
Performs compliance checks across 10 categories: privacy, permissions, metadata,
screenshots, content_rating, data_safety, tracking, store_listing, technical, policy.
"""


from typing import Dict, List, Any, Optional
from uuid import UUID

from app.models import (
    CheckCategory,
    AuditResultSeverity
)


class ComplianceEngine:
    """Performs compliance checks across 10 standard categories."""

    def __init__(self):
        # Define the 10 check categories we support
        self.categories = [
            CheckCategory.privacy,
            CheckCategory.permissions,
            CheckCategory.metadata,
            CheckCategory.screenshots,
            CheckCategory.content_rating,
            CheckCategory.data_safety,
            CheckCategory.tracking,
            CheckCategory.store_listing,
            CheckCategory.technical,
            CheckCategory.policy
        ]

    def run_compliance_checks(
        self,
        audit_data: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        """
        Run all compliance checks for the provided audit data.

        Args:
            audit_data: Data collected from the app store listing, build analysis, etc.

        Returns:
            List of compliance check results
        """
        results = []

        # Run checks for each category
        for category in self.categories:
            category_results = self._check_category(category, audit_data)
            results.extend(category_results)

        return results

    def _check_category(
        self,
        category: CheckCategory,
        audit_data: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        """
        Run all checks for a specific category.

        Args:
            category: The check category to evaluate
            audit_data: Audit data to evaluate against

        Returns:
            List of check results for this category
        """
        # Map category to check functions
        check_functions = {
            CheckCategory.privacy: self._check_privacy,
            CheckCategory.permissions: self._check_permissions,
            CheckCategory.metadata: self._check_metadata,
            CheckCategory.screenshots: self._check_screenshots,
            CheckCategory.content_rating: self._check_content_rating,
            CheckCategory.data_safety: self._check_data_safety,
            CheckCategory.tracking: self._check_tracking,
            CheckCategory.store_listing: self._check_store_listing,
            CheckCategory.technical: self._check_technical,
            CheckCategory.policy: self._check_policy
        }

        check_func = check_functions.get(category)
        if check_func:
            return check_func(audit_data)
        else:
            return [{
                "check_category": category.value,
                "check_name": "unknown_category",
                "check_description": f"No check functions defined for category {category.value}",
                "is_passed": False,
                "severity": AuditResultSeverity.info,
                "actual_value": None,
                "expected_value": "Category validation implemented",
                "recommendation": f"Implement validation functions for {category.value} category",
                "fix_priority": 3
            }]

    def _check_privacy(self, audit_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Check privacy-related compliance requirements."""
        checks = []

        # Privacy Policy URL
        checks.append(self._create_check_result(
            check_category=CheckCategory.privacy,
            check_name="privacy_policy_url",
            check_description="App provides a valid privacy policy URL",
            is_passed=bool(audit_data.get("privacy_policy_url")),
            actual_value=audit_data.get("privacy_policy_url", "Not provided"),
            expected_value="Valid URL",
            recommendation="Add a valid privacy policy URL to your store listing",
            fix_priority=1,
            audit_data=audit_data
        ))

        # Data Usage Disclosure
        checks.append(self._create_check_result(
            check_category=CheckCategory.privacy,
            check_name="data_usage_disclosure",
            check_description="App clearly discloses what user data is collected and how it's used",
            is_passed=audit_data.get("data_usage_disclosed", False),
            actual_value="Disclosed" if audit_data.get("data_usage_disclosed", False) else "Not disclosed",
            expected_value="Fully disclosed",
            recommendation="Update your privacy policy to clearly describe all data collection and usage",
            fix_priority=1,
            audit_data=audit_data
        ))

        # Children's Privacy Compliance (if applicable)
        if audit_data.get("targets_children", False):
            checks.append(self._create_check_result(
                check_category=CheckCategory.privacy,
                check_name="childrens_privacy_compliance",
                check_description="App complies with children's privacy regulations (COPPA, GDPR-K)",
                is_passed=audit_data.get("childrens_privacy_compliant", False),
                actual_value="Compliant" if audit_data.get("childrens_privacy_compliant", False) else "Non-compliant",
                expected_value="Fully compliant",
                recommendation="Ensure your app complies with COPPA and GDPR-K if targeting children under 13",
                fix_priority=1,
                audit_data=audit_data
            ))

        return checks

    def _check_permissions(self, audit_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Check permissions-related compliance requirements."""
        checks = []

        # Dangerous Permissions Justification
        dangerous_perms = audit_data.get("dangerous_permissions", [])
        justified_perms = audit_data.get("justified_permissions", [])

        unjustified = [p for p in dangerous_perms if p not in justified_perms]
        checks.append(self._create_check_result(
            check_category=CheckCategory.permissions,
            check_name="dangerous_permissions_justified",
            check_description="All dangerous permissions are properly justified",
            is_passed=len(unjustified) == 0,
            actual_value=f"{len(unjustified)} unjustified dangerous permissions" if unjustified else "All justified",
            expected_value="Zero unjustified dangerous permissions",
            recommendation=f"Provide justification for these dangerous permissions: {', '.join(unjustified)}" if unjustified else "All dangerous permissions are properly justified",
            fix_priority=2,
            audit_data=audit_data
        ))

        # Permission Purpose Strings (iOS) or Explanations (Android)
        checks.append(self._create_check_result(
            check_category=CheckCategory.permissions,
            check_name="permission_explanations",
            check_description="All permission requests include clear explanations to users",
            is_passed=audit_data.get("permission_explanations_complete", False),
            actual_value="Complete" if audit_data.get("permission_explanations_complete", False) else "Incomplete",
            expected_value="Complete explanations for all permissions",
            recommendation="Add clear explanations for why each permission is needed in your app's strings/resources",
            fix_priority=2,
            audit_data=audit_data
        ))

        # Background Location Justification
        if audit_data.get("uses_background_location", False):
            checks.append(self._create_check_result(
                check_category=CheckCategory.permissions,
                check_name="background_location_justified",
                check_description="Background location access is properly justified and essential",
                is_passed=audit_data.get("background_location_justified", False),
                actual_value="Justified" if audit_data.get("background_location_justified", False) else "Not justified",
                expected_value="Fully justified with clear explanation",
                recommendation="Provide a clear explanation in your store listing why your app needs background location access",
                fix_priority=1,
                audit_data=audit_data
            ))

        return checks

    def _check_metadata(self, audit_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Check metadata-related compliance requirements."""
        checks = []

        # App Title Length
        app_title = audit_data.get("app_title", "")
        title_length_ok = len(app_title) <= 50  # Google Play limit
        checks.append(self._create_check_result(
            check_category=CheckCategory.metadata,
            check_name="app_title_length",
            check_description="App title meets length requirements",
            is_passed=title_length_ok,
            actual_value=f"{len(app_title)} characters",
            expected_value="50 characters or less",
            recommendation=f"Shorten app title to {max(0, 50 - len(app_title))} characters or less" if not title_length_ok else "App title length is acceptable",
            fix_priority=3,
            audit_data=audit_data
        ))

        # Description Length
        description = audit_data.get("description", "")
        desc_length_ok = len(description) <= 4000
        checks.append(self._create_check_result(
            check_category=CheckCategory.metadata,
            check_name="description_length",
            check_description="App description meets length requirements",
            is_passed=desc_length_ok,
            actual_value=f"{len(description)} characters",
            expected_value="4000 characters or less",
            recommendation=f"Shorten description to {max(0, 4000 - len(description))} characters or less" if not desc_length_ok else "Description length is acceptable",
            fix_priority=3,
            audit_data=audit_data
        ))

        # Screenshots Present
        screenshot_count = audit_data.get("screenshot_count", 0)
        checks.append(self._create_check_result(
            check_category=CheckCategory.metadata,
            check_name="screenshots_present",
            check_description="App has sufficient screenshots showing actual usage",
            is_passed=screenshot_count >= 2,  # Minimum 2 screenshots
            actual_value=f"{screenshot_count} screenshots",
            expected_value="At least 2 screenshots",
            recommendation=f"Add {max(0, 2 - screenshot_count)} more screenshots showing your app in use",
            fix_priority=2,
            audit_data=audit_data
        ))

        # Icon Requirements Met
        checks.append(self._create_check_result(
            check_category=CheckCategory.metadata,
            check_name="icon_requirements",
            check_description="App icon meets technical specifications (size, format, etc.)",
            is_passed=audit_data.get("icon_meets_specs", False),
            actual_value="Meets specs" if audit_data.get("icon_meets_specs", False) else "Does not meet specs",
            expected_value="Meets all icon specifications",
            recommendation="Ensure your app icon is 512x512px, 32-bit PNG with alpha channel, and follows platform-specific design guidelines",
            fix_priority=3,
            audit_data=audit_data
        ))

        return checks

    def _check_screenshots(self, audit_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Check screenshots-related compliance requirements."""
        checks = []

        # Screenshot Content Quality
        checks.append(self._create_check_result(
            check_category=CheckCategory.screenshots,
            check_name="screenshot_content_quality",
            check_description="Screenshots show actual app functionality and UI (not misleading)",
            is_passed=audit_data.get("screenshots_show_actual_ui", True),  # Assume true unless proven otherwise
            actual_value="Shows actual UI" if audit_data.get("screenshots_show_actual_ui", True) else "May show misleading content",
            expected_value="All screenshots show actual app functionality",
            recommendation="Ensure screenshots accurately represent your app's actual user interface and functionality",
            fix_priority=2,
            audit_data=audit_data
        ))

        # Screenshot Localization
        checks.append(self._create_check_result(
            check_category=CheckCategory.screenshots,
            check_name="screenshot_localization",
            check_description="Screenshots are appropriate for target locales/languages",
            is_passed=audit_data.get("screenshots_localized", True),
            actual_value="Localized" if audit_data.get("screenshots_localized", True) else "Not localized",
            expected_value="Appropriately localized for target markets",
            recommendation="Consider providing localized screenshots for different language markets if your app supports multiple languages",
            fix_priority=3,
            audit_data=audit_data
        ))

        # No Promotional Text in Screenshots
        checks.append(self._create_check_result(
            check_category=CheckCategory.screenshots,
            check_name="screenshots_free_of_promotional_text",
            check_description="Screenshots do not contain promotional text or fake UI elements",
            is_passed=audit_data.get("screenshots_clean", True),
            actual_value="Clean" if audit_data.get("screenshots_clean", True) else "Contains promotional elements",
            expected_value="Free of promotional text and fake UI",
            recommendation="Remove any promotional text, watermarks, or fake UI elements from screenshots",
            fix_priority=2,
            audit_data=audit_data
        ))

        return checks

    def _check_content_rating(self, audit_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Check content rating-related compliance requirements."""
        checks = []

        # Accurate Rating Declaration
        declared_rating = audit_data.get("declared_content_rating")
        actual_rating = audit_data.get("actual_content_rating")  # Determined by content analysis

        if declared_rating and actual_rating:
            rating_matches = declared_rating == actual_rating
            checks.append(self._create_check_result(
                check_category=CheckCategory.content_rating,
                check_name="content_rating_accuracy",
                check_description="Declared content rating matches actual app content",
                is_passed=rating_matches,
                actual_value=f"Declared: {declared_rating}, Actual: {actual_rating}",
                expected_value="Declared and actual ratings match",
                recommendation=f"Update your content rating from {declared_rating} to {actual_rating} to accurately reflect your app's content" if not rating_matches else "Content rating accurately reflects app content",
                fix_priority=1,
                audit_data=audit_data
            ))
        else:
            checks.append(self._create_check_result(
                check_category=CheckCategory.content_rating,
                check_name="content_rating_declared",
                check_description="Content rating has been declared in store listing",
                is_passed=bool(declared_rating),
                actual_value=declared_rating or "Not declared",
                expected_value="Valid content rating declared",
                recommendation="Complete the content rating questionnaire in your store console",
                fix_priority=1,
                audit_data=audit_data
            ))

        # Content Descriptors Accuracy
        checks.append(self._create_check_result(
            check_category=CheckCategory.content_rating,
            check_name="content_descriptors_accurate",
            check_description="Content descriptors accurately describe app content",
            is_passed=audit_data.get("content_descriptors_accurate", True),
            actual_value="Accurate" if audit_data.get("content_descriptors_accurate", True) else "May be inaccurate",
            expected_value="Content descriptors accurately describe content",
            recommendation="Review and update content descriptors to accurately reflect your app's content",
            fix_priority=2,
            audit_data=audit_data
        ))

        return checks

    def _check_data_safety(self, audit_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Check data safety-related compliance requirements."""
        checks = []

        # Data Encryption in Transit
        checks.append(self._create_check_result(
            check_category=CheckCategory.data_safety,
            check_name="data_encryption_in_transit",
            check_description="User data is encrypted when transmitted over networks",
            is_passed=audit_data.get("encrypts_data_in_transit", True),
            actual_value="Encrypted" if audit_data.get("encrypts_data_in_transit", True) else "Not encrypted",
            expected_value="All user data encrypted in transit",
            recommendation="Implement HTTPS/TLS for all network communications and encrypt sensitive data before transmission",
            fix_priority=1,
            audit_data=audit_data
        ))

        # Data Encryption at Rest
        checks.append(self._create_check_result(
            check_category=CheckCategory.data_safety,
            check_name="data_encryption_at_rest",
            check_description="Sensitive user data is encrypted when stored on device",
            is_passed=audit_data.get("encrypts_data_at_rest", False),
            actual_value="Encrypted" if audit_data.get("encrypts_data_at_rest", False) else "Not encrypted",
            expected_value="Sensitive data encrypted at rest",
            recommendation="Encrypt sensitive user data stored on device using platform-specific secure storage APIs",
            fix_priority=2,
            audit_data=audit_data
        ))

        # Data Deletion Mechanism
        checks.append(self._create_check_result(
            check_category=CheckCategory.data_safety,
            check_name="data_deletion_available",
            check_description="Users can request deletion of their data",
            is_passed=audit_data.get("supports_data_deletion", False),
            actual_value="Available" if audit_data.get("supports_data_deletion", False) else "Not available",
            expected_value="Data deletion mechanism available",
            recommendation="Provide a way for users to request deletion of their data (in-app or via web portal)",
            fix_priority=2,
            audit_data=audit_data
        ))

        # Third-party Data Sharing Disclosure
        shares_data = audit_data.get("shares_data_with_third_parties", False)
        disclosed_sharing = audit_data.get("third_party_sharing_disclosed", False)

        if shares_data:
            checks.append(self._create_check_result(
                check_category=CheckCategory.data_safety,
                check_name="third_party_data_sharing_disclosed",
                check_description="Any data sharing with third parties is disclosed",
                is_passed=disclosed_sharing,
                actual_value="Disclosed" if disclosed_sharing else "Not disclosed",
                expected_value="Fully disclosed",
                recommendation="Disclose all third-party data sharing practices in your privacy policy",
                fix_priority=1,
                audit_data=audit_data
            ))

        return checks

    def _check_tracking(self, audit_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Check tracking-related compliance requirements."""
        checks = []

        # Tracking Disclosure
        uses_tracking = audit_data.get("uses_tracking_technologies", False)
        tracking_disclosed = audit_data.get("tracking_disclosed", False)

        if uses_tracking:
            checks.append(self._create_check_result(
                check_category=CheckCategory.tracking,
                check_name="tracking_disclosed",
                check_description="Use of tracking technologies is disclosed to users",
                is_passed=tracking_disclosed,
                actual_value="Disclosed" if tracking_disclosed else "Not disclosed",
                expected_value="Fully disclosed",
                recommendation="Disclose your use of tracking technologies (cookies, analytics, etc.) in your privacy policy",
                fix_priority=2,
                audit_data=audit_data
            ))

        # User Consent for Tracking
        if uses_tracking:
            checks.append(self._create_check_result(
                check_category=CheckCategory.tracking,
                check_name="tracking_user_consent",
                check_description="Users are given choice to opt-in/opt-out of tracking where required",
                is_passed=audit_data.get("tracking_consent_obtained", False),
                actual_value="Consent obtained" if audit_data.get("tracking_consent_obtained", False) else "Consent not obtained",
                expected_value="User consent obtained for tracking",
                recommendation="Implement proper consent mechanisms for tracking technologies (especially for GDPR/CCPA compliance)",
                fix_priority=1,
                audit_data=audit_data
            ))

        # No Fingerprinting
        checks.append(self._create_check_result(
            check_category=CheckCategory.tracking,
            check_name="no_fingerprinting",
            check_description="App does not use fingerprinting techniques to track users",
            is_passed=audit_data.get("uses_fingerprinting", False) == False,
            actual_value="Uses fingerprinting" if audit_data.get("uses_fingerprinting", False) else "No fingerprinting detected",
            expected_value="No fingerprinting techniques used",
            recommendation="Remove any fingerprinting or device tracking techniques that attempt to identify users without consent",
            fix_priority=1,
            audit_data=audit_data
        ))

        return checks

    def _check_store_listing(self, audit_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Check store listing-related compliance requirements."""
        checks = []

        # Category Accuracy
        checks.append(self._create_check_result(
            check_category=CheckCategory.store_listing,
            check_name="category_accurate",
            check_description="App is listed in the most appropriate store category",
            is_passed=audit_data.get("category_accurate", True),
            actual_value="Accurate" if audit_data.get("category_accurate", True) else "May be inaccurate",
            expected_value="App listed in correct category",
            recommendation="Select the store category that best matches your app's primary functionality",
            fix_priority=3,
            audit_data=audit_data
        ))

        # Contact Information Current
        checks.append(self._create_check_result(
            check_category=CheckCategory.store_listing,
            check_name="contact_information_current",
            check_description="Developer contact information is current and accessible",
            is_passed=audit_data.get("contact_info_current", True),
            actual_value="Current" if audit_data.get("contact_info_current", True) else "Out of date",
            expected_value="Current and accessible contact information",
            recommendation="Update your developer contact information in the store console",
            fix_priority=3,
            audit_data=audit_data
        ))

        # Website URL Valid (if provided)
        website_url = audit_data.get("website_url")
        if website_url:
            checks.append(self._create_check_result(
                check_category=CheckCategory.store_listing,
                check_name="website_url_valid",
                check_description="Provided website URL is valid and accessible",
                is_passed=audit_data.get("website_url_accessible", False),
                actual_value="Accessible" if audit_data.get("website_url_accessible", False) else "Not accessible",
                expected_value="Valid and accessible website URL",
                recommendation="Ensure your website URL is correct and the site is accessible",
                fix_priority=3,
                audit_data=audit_data
            ))

        return checks

    def _check_technical(self, audit_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Check technical-related compliance requirements."""
        checks = []

        # Target API Level / Minimum OS Version
        target_api = audit_data.get("target_api_level")
        min_os = audit_data.get("minimum_os_version")
        # These would be compared against current platform requirements
        checks.append(self._create_check_result(
            check_category=CheckCategory.technical,
            check_name="platform_version_appropriate",
            check_description="App targets appropriate platform versions",
            is_passed=audit_data.get("platform_versions_appropriate", True),
            actual_value="Appropriate" if audit_data.get("platform_versions_appropriate", True) else "May need update",
            expected_value="Targets current or recent platform versions",
            recommendation="Consider updating your target API level (Android) or minimum iOS version to match current platform standards",
            fix_priority=3,
            audit_data=audit_data
        ))

        # App Size Reasonable
        app_size_mb = audit_data.get("app_size_mb", 0)
        # Reasonable size depends on app complexity - this is a simplified check
        size_reasonable = app_size_mb < 100  # Arbitrary threshold for example
        checks.append(self._create_check_result(
            check_category=CheckCategory.technical,
            check_name="app_size_reasonable",
            check_description="App download size is reasonable for functionality",
            is_passed=size_reasonable,
            actual_value=f"{app_size_mb} MB",
            expected_value="Reasonable size for app complexity (<100MB for simple apps)",
            recommendation="Consider optimizing app size by removing unused resources, using ProGuard/R8, or asset bundles" if not size_reasonable else "App size is reasonable",
            fix_priority=3,
            audit_data=audit_data
        ))

        # Launch Performance
        launch_time_sec = audit_data.get("launch_time_seconds", 0)
        launch_ok = launch_time_sec < 4  # Under 4 seconds is generally good
        checks.append(self._create_check_result(
            check_category=CheckCategory.technical,
            check_name="launch_time_acceptable",
            check_description="App launches quickly enough to avoid user frustration",
            is_passed=launch_ok,
            actual_value=f"{launch_time_sec} seconds",
            expected_value="Under 4 seconds",
            recommendation="Optimize app launch time by reducing work done on main thread at startup" if not launch_ok else "Launch time is acceptable",
            fix_priority=2,
            audit_data=audit_data
        ))

        # Battery Efficiency
        checks.append(self._create_check_result(
            check_category=CheckCategory.technical,
            check_name="battery_efficient",
            check_description="App does not excessively drain battery",
            is_passed=audit_data.get("battery_efficient", True),
            actual_value="Efficient" if audit_data.get("battery_efficient", True) else "May drain battery excessively",
            expected_value="Normal battery usage for app type",
            recommendation="Profile battery usage and optimize background processes, location updates, and wake locks" if not audit_data.get("battery_efficient", True) else "Battery usage appears normal",
            fix_priority=2,
            audit_data=audit_data
        ))

        # Memory Usage Reasonable
        checks.append(self._create_check_result(
            check_category=CheckCategory.technical,
            check_name="memory_usage_reasonable",
            check_description="App uses memory appropriately for device targets",
            is_passed=audit_data.get("memory_usage_reasonable", True),
            actual_value="Reasonable" if audit_data.get("memory_usage_reasonable", True) else "May use excessive memory",
            expected_value="Memory usage appropriate for target devices",
            recommendation="Optimize memory usage to prevent crashes on low-end devices" if not audit_data.get("memory_usage_reasonable", True) else "Memory usage appears appropriate",
            fix_priority=2,
            audit_data=audit_data
        ))

        return checks

    def _check_policy(self, audit_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Check policy-related compliance requirements."""
        checks = []

        # No Illegal Content
        checks.append(self._create_check_result(
            check_category=CheckCategory.policy,
            check_name="no_illegal_content",
            check_description="App does not facilitate or depict illegal activities",
            is_passed=audit_data.get("contains_illegal_content", False) == False,
            actual_value="Contains illegal content" if audit_data.get("contains_illegal_content", False) else "No illegal content detected",
            expected_value="No illegal content",
            recommendation="Remove any content that facilitates or depicts illegal activities",
            fix_priority=1,
            audit_data=audit_data
        ))

        # Intellectual Property Respected
        checks.append(self._create_check_result(
            check_category=CheckCategory.policy,
            check_name="respects_intellectual_property",
            check_description="App does not infringe on intellectual property rights",
            is_passed=audit_data.get("respects_ip", True),
            actual_value="Respects IP" if audit_data.get("respects_ip", True) else "May infringe IP",
            expected_value="No intellectual property infringement",
            recommendation="Ensure all content, trademarks, and code in your app is properly licensed or owned",
            fix_priority=1,
            audit_data=audit_data
        ))

        # No Deceptive Behavior
        checks.append(self._create_check_result(
            check_category=CheckCategory.policy,
            check_name="no_deceptive_behavior",
            check_description="App does not contain deceptive or misleading behavior",
            is_passed=audit_data.get("has_deceptive_behavior", False) == False,
            actual_value="Deceptive behavior detected" if audit_data.get("has_deceptive_behavior", False) else "No deceptive behavior",
            expected_value="No deceptive or misleading behavior",
            recommendation="Remove any deceptive claims, fake functionality, or misleading UI elements",
            fix_priority=1,
            audit_data=audit_data
        ))

        # All Features Functional
        checks.append(self._create_check_result(
            check_category=CheckCategory.policy,
            check_name="all_features_functional",
            check_description="All advertised features are functional and accessible",
            is_passed=audit_data.get("all_features_functional", False) == False,
            actual_value="Some features non-functional" if audit_data.get("all_features_functional", False) == False else "All features functional",
            expected_value="All advertised features work correctly",
            recommendation="Fix any non-functional features or remove them from your app's description",
            fix_priority=2,
            audit_data=audit_data
        ))

        # Appropriate Ads (if applicable)
        if audit_data.get("contains_ads", False):
            checks.append(self._create_check_result(
                check_category=CheckCategory.policy,
                check_name="ads_appropriate",
                check_description="Ads in app are appropriate and compliant with policies",
                is_passed=audit_data.get("ads_compliant", False),
                actual_value="Non-compliant ads" if not audit_data.get("ads_compliant", False) else "Ads compliant",
                expected_value="Ads follow platform policies",
                recommendation="Ensure ads comply with platform policies regarding placement, content, and frequency",
                fix_priority=2,
                audit_data=audit_data
            ))

        return checks

    def _create_check_result(
        self,
        check_category: CheckCategory,
        check_name: str,
        check_description: str,
        is_passed: bool,
        actual_value: Any,
        expected_value: Any,
        recommendation: str,
        fix_priority: int,
        audit_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Helper method to create a standardized check result.

        Args:
            check_category: The category this check belongs to
            check_name: Unique name for the check
            check_description: Human-readable description
            is_passed: Whether the check passed
            actual_value: What was actually found
            expected_value: What was expected
            recommendation: How to fix if failed
            fix_priority: Priority for fixing (1=highest, 3=lowest)
            audit_data: The audit data this check was run against

        Returns:
            Dictionary representing the check result
        """
        # Determine severity based on fix_priority and whether passed
        if is_passed:
            severity = AuditResultSeverity.info
        else:
            # Map fix_priority to severity: 1->blocker, 2->warning, 3->info
            severity_map = {
                1: AuditResultSeverity.blocker,
                2: AuditResultSeverity.warning,
                3: AuditResultSeverity.info
            }
            severity = severity_map.get(fix_priority, AuditResultSeverity.info)

        return {
            "check_category": check_category.value,
            "check_name": check_name,
            "check_description": check_description,
            "is_passed": is_passed,
            "severity": severity,
            "actual_value": str(actual_value) if actual_value is not None else None,
            "expected_value": str(expected_value) if expected_value is not None else None,
            "recommendation": recommendation,
            "fix_priority": fix_priority,
            # Store evidence for debugging/transparency
            "evidence": {
                "audit_data_snapshot": {
                    k: v for k, v in audit_data.items()
                    if k in ["app_title", "description", "screenshot_count", "privacy_policy_url",
                           "target_api_level", "minimum_os_version", "app_size_mb"]
                }
            }
        }


# Convenience function for easy access
def run_compliance_audit(
    audit_data: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """
    Convenience function to run all compliance checks.

    Args:
        audit_data: Audit data to evaluate against compliance requirements

    Returns:
        List of compliance check results
    """
    engine = ComplianceEngine()
    return engine.run_compliance_checks(audit_data)