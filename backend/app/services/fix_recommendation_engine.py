"""
FixRecommendationEngine for Submission Copilot.
Generates prioritized fix recommendations based on compliance check results.
"""


from typing import List, Dict, Any, Optional
from enum import Enum


class FixRecommendationEngine:
    """Generates prioritized fix recommendations for submission compliance issues."""

    def __init__(self):
        # Recommendation templates for common issues
        self.recommendation_templates = {
            "privacy_policy_url": {
                "title": "Add Privacy Policy URL",
                "description": "Your app is missing a privacy policy URL in the store listing",
                "steps": [
                    "Create a privacy policy that describes your data collection and usage practices",
                    "Host the policy at a publicly accessible URL",
                    "Add the URL to your store listing in the appropriate field"
                ],
                "priority": "high"
            },
            "privacy_policy_content": {
                "title": "Improve Privacy Policy Content",
                "description": "Your privacy policy needs to better disclose data practices",
                "steps": [
                    "Review current privacy policy for completeness",
                    "Ensure it covers all data types collected",
                    "Explain how data is used, stored, and shared",
                    "Include information about user rights and data retention",
                    "Update the policy in your store listing"
                ],
                "priority": "high"
            },
            "data_usage_disclosure": {
                "title": "Clarify Data Usage Disclosure",
                "description": "Your app needs to be more transparent about what data it collects and how it's used",
                "steps": [
                    "Audit all data collection points in your app",
                    "Create a clear, plain-language description of data practices",
                    "Update your privacy policy with this information",
                    "Consider adding in-app disclosures where appropriate"
                ],
                "priority": "high"
            },
            "dangerous_permissions_justified": {
                "title": "Justify Dangerous Permissions",
                "description": "Your app requests dangerous permissions without adequate justification",
                "steps": [
                    "Review each dangerous permission your app requests",
                    "Determine if each permission is absolutely necessary for core functionality",
                    "Remove any unnecessary permissions",
                    "For remaining permissions, provide clear explanations in your store listing",
                    "Consider implementing runtime permission explanations"
                ],
                "priority": "high"
            },
            "permission_explanations": {
                "title": "Improve Permission Explanations",
                "description": "Users need clearer explanations for why permissions are requested",
                "steps": [
                    "Add purpose strings to your app's Info.plist (iOS) or manifest (Android)",
                    "Explain how each permission enhances user experience",
                    "Link permissions to specific app features",
                    "Make explanations concise and user-friendly"
                ],
                "priority": "medium"
            },
            "background_location_justified": {
                "title": "Justify Background Location Use",
                "description": "Your app uses background location without adequate justification",
                "steps": [
                    "Review why your app needs background location access",
                    "Ensure background location is essential to core functionality",
                    "Provide a clear explanation in your store listing",
                    "Consider whether foreground location would suffice",
                    "Implement clear user communication about background location use"
                ],
                "priority": "high"
            },
            "app_title_length": {
                "title": "Shorten App Title",
                "description": "Your app title exceeds the maximum length allowed",
                "steps": [
                    "Review your current app title",
                    "Identify non-essential words that can be removed",
                    "Consider using abbreviations where appropriate",
                    "Ensure the shortened title still conveys your app's purpose",
                    "Update the title in your store listing"
                ],
                "priority": "medium"
            },
            "description_length": {
                "title": "Shorten App Description",
                "description": "Your app description exceeds the maximum length allowed",
                "steps": [
                    "Review your current app description",
                    "Remove redundant information",
                    "Focus on key features and benefits",
                    "Use concise language and bullet points where appropriate",
                    "Consider moving some details to what's new sections or website"
                ],
                "priority": "medium"
            },
            "screenshots_present": {
                "title": "Add More Screenshots",
                "description": "Your app needs more screenshots to meet minimum requirements",
                "steps": [
                    "Capture additional screenshots showing different app features",
                    "Ensure screenshots show actual app functionality",
                    "Include screenshots of key user flows",
                    "Add screenshots that demonstrate core value proposition",
                    "Upload screenshots to your store listing"
                ],
                "priority": "medium"
            },
            "screenshot_content_quality": {
                "title": "Improve Screenshot Quality",
                "description": "Your screenshots may not accurately represent your app's actual functionality",
                "steps": [
                    "Review current screenshots for misleading elements",
                    "Remove any promotional text, fake UI, or watermarks",
                    "Ensure screenshots show real user interfaces and workflows",
                    "Consider using device frames for better presentation",
                    "Update screenshots in your store listing"
                ],
                "priority": "medium"
            },
            "icon_requirements": {
                "title": "Fix App Icon Issues",
                "description": "Your app icon doesn't meet technical or design requirements",
                "steps": [
                    "Ensure your icon is 512x512 pixels for Google Play or 1024x1024 for App Store",
                    "Use 32-bit PNG format with alpha channel",
                    "Follow platform-specific design guidelines (Material Design, Human Interface Guidelines)",
                    "Test icon at various sizes to ensure clarity",
                    "Update the icon in your store listing"
                ],
                "priority": "medium"
            },
            "content_rating_accuracy": {
                "title": "Correct Content Rating",
                "description": "Your declared content rating doesn't match your app's actual content",
                "steps": [
                    "Review your app's content for rating-relevant elements",
                    "Complete the content rating questionnaire accurately",
                    "Consider violence, language, themes, and interactive elements",
                    "Update your declared rating to match actual content",
                    "Ensure content descriptors accurately describe your content"
                ],
                "priority": "high"
            },
            "data_encryption_in_transit": {
                "title": "Encrypt Data in Transit",
                "description": "Your app is not encrypting user data when transmitted over networks",
                "steps": [
                    "Implement HTTPS/TLS for all network communications",
                    "Ensure API endpoints use valid SSL certificates",
                    "Consider certificate pinning for additional security",
                    "Encrypt sensitive data before transmission",
                    "Test network security with appropriate tools"
                ],
                "priority": "high"
            },
            "data_encryption_at_rest": {
                "title": "Encrypt Data at Rest",
                "description": "Your app is not encrypting sensitive user data stored on device",
                "steps": [
                    "Identify what sensitive data your app stores",
                    "Use platform-specific secure storage (Keychain, Keystore, etc)",
                    "Encryption should use strong algorithms (AES-256)",
                    "Ensure encryption keys are properly managed",
                    "Test that data remains encrypted when device is locked"
                ],
                "priority": "medium"
            },
            "data_deletion_available": {
                "title": "Add Data Deletion Option",
                "description": "Users cannot request deletion of their data from your app",
                "steps": [
                    "Decide on data deletion mechanism (in-app, web portal, email)",
                    "Implement a way for users to initiate data deletion",
                    "Ensure all user data is removed from your systems",
                    "Provide confirmation when deletion is complete",
                    "Document your data deletion process in your privacy policy"
                ],
                "priority": "medium"
            },
            "third_party_data_sharing_disclosed": {
                "title": "Disclose Third-Party Data Sharing",
                "description": "Your app shares data with third parties but doesn't disclose this practice",
                "steps": [
                    "Identify all third parties that receive user data",
                    "Determine what data is shared and for what purpose",
                    "Update your privacy policy to disclose these relationships",
                    "Consider whether data sharing is necessary",
                    "Provide opt-out mechanisms where appropriate"
                ],
                "priority": "high"
            },
            "tracking_disclosed": {
                "title": "Disclose Tracking Technologies",
                "description": "Your app uses tracking technologies but doesn't disclose this to users",
                "steps": [
                    "Identify all tracking technologies used (analytics, ads, etc.)",
                    "Determine what data is collected and how it's used",
                    "Update your privacy policy to disclose tracking practices",
                    "Consider providing users with opt-out mechanisms",
                    "Be transparent about third-party tracking through your app"
                ],
                "priority": "medium"
            },
            "tracking_user_consent": {
                "title": "Implement Tracking Consent",
                "description": "Your app uses tracking but doesn't obtain proper user consent",
                "steps": [
                    "Review applicable regulations (GDPR, CCPA, etc.) for tracking consent",
                    "Implement consent dialogs where legally required",
                    "Provide clear information about what tracking occurs",
                    "Offer granular controls when possible (separate consent for analytics vs ads)",
                    "Keep records of user consent decisions"
                ],
                "priority": "high"
            },
            "no_fingerprinting": {
                "title": "Remove Fingerprinting Techniques",
                "description": "Your app uses fingerprinting to track users without consent",
                "steps": [
                    "Identify any fingerprinting or device identification techniques",
                    "Remove canvas fingerprinting, font enumeration, or other tracking methods",
                    "Replace with privacy-preserving alternatives where needed",
                    "Ensure analytics tools aren't using fingerprinting without disclosure",
                    "Test that user privacy is respected"
                ],
                "priority": "high"
            },
            "category_accurate": {
                "title": "Select Correct App Category",
                "description": "Your app may not be listed in the most appropriate store category",
                "steps": [
                    "Review your app's primary functionality and use case",
                    "Browse available store categories",
                    "Select the category that best matches your app's main purpose",
                    "Consider where users would expect to find an app like yours",
                    "Update your category selection in the store console"
                ],
                "priority": "low"
            },
            "contact_information_current": {
                "title": "Update Contact Information",
                "description": "Your developer contact information is out of date or inaccessible",
                "steps": [
                    "Review current contact information in store console",
                    "Ensure email address is valid and monitored",
                    "Verify physical address if required",
                    "Update any outdated phone numbers or contact methods",
                    "Test that contact information works correctly"
                ],
                "priority": "low"
            },
            "website_url_valid": {
                "title": "Fix Website URL",
                "description": "The website URL provided in your store listing is invalid or inaccessible",
                "steps": [
                    "Verify the website URL is correctly entered",
                    "Ensure the website is accessible and loads properly",
                    "Fix any broken links or server issues",
                    "Consider using a simpler URL if the current one is problematic",
                    "Update the URL in your store listing once fixed"
                ],
                "priority": "low"
            },
            "platform_version_appropriate": {
                "title": "Update Platform Versions",
                "description": "Your app targets outdated platform versions",
                "steps": [
                    "Check current minimum platform versions for stores",
                    "Review what APIs your app actually uses",
                    "Update target SDK/minimum version to match your needs",
                    "Consider using AndroidX/Android Support libraries for backward compatibility",
                    "Test on oldest supported version to ensure compatibility"
                ],
                "priority": "medium"
            },
            "app_size_reasonable": {
                "title": "Reduce App Size",
                "description": "Your app's download size may be unnecessarily large",
                "steps": [
                    "Analyze what contributes to your app's size",
                    "Remove unused resources and libraries",
                    "Enable code shrinking (ProGuard/R8 for Android)",
                    "Use asset bundles or on-demand resources where appropriate",
                    "Consider WebP images instead of PNG for smaller file sizes",
                    "Compress audio and video assets appropriately"
                ],
                "priority": "medium"
            },
            "launch_time_acceptable": {
                "title": "Improve App Launch Time",
                "description": "Your app takes too long to launch, potentially leading to user abandonment",
                "steps": [
                    "Profile your app's launch time to identify bottlenecks",
                    "Move heavy initialization off the main thread",
                    "Use lazy loading for non-essential components",
                    "Consider showing a launch screen while loading",
                    "Optimize database queries and network calls during startup",
                    "Reduce the number of frameworks or heavy libraries loaded at startup"
                ],
                "priority": "medium"
            },
            "battery_efficient": {
                "title": "Improve Battery Efficiency",
                "description": "Your app may be draining battery excessively",
                "steps": [
                    "Profile battery usage using platform-specific tools",
                    "Optimize background services and scheduled tasks",
                    "Reduce frequency of location updates when possible",
                    "Use efficient algorithms for frequent operations",
                    "Ensure timers and listeners are properly cleaned up",
                    "Consider using job scheduling APIs for background work"
                ],
                "priority": "medium"
            },
            "memory_usage_reasonable": {
                "title": "Optimize Memory Usage",
                "description": "Your app may use excessive memory, causing crashes on low-end devices",
                "steps": [
                    "Profile memory usage to identify leaks or excessive consumption",
                    "Optimize image loading and caching strategies",
                    "Release unused resources and listeners promptly",
                    "Consider using more efficient data structures",
                    "Test on devices with limited memory",
                    "Implement memory warnings handling appropriately"
                ],
                "priority": "medium"
            },
            "no_illegal_content": {
                "title": "Remove Illegal Content",
                "description": "Your app contains or facilitates illegal activities",
                "steps": [
                    "Identify any content that facilitates or depicts illegal activities",
                    "Remove or modify this content to be legal",
                    "Ensure your app doesn't encourage unlawful behavior",
                    "Review user-generated content if applicable",
                    "Update any instructions or promotions that could be misinterpreted"
                ],
                "priority": "high"
            },
            "respects_intellectual_property": {
                "title": "Ensure IP Compliance",
                "description": "Your app may infringe on intellectual property rights",
                "steps": [
                    "Audit all content in your app for IP compliance",
                    "Ensure you have rights to all images, sounds, and text used",
                    "Verify that any trademarks are used appropriately",
                    "Check that you're not violating patents with your implementation",
                    "Replace any questionable content with properly licensed alternatives"
                ],
                "priority": "high"
            },
            "no_deceptive_behavior": {
                "title": "Eliminate Deceptive Behavior",
                "description": "Your app contains deceptive or misleading elements",
                "steps": [
                    "Identify any claims or features that don't work as advertised",
                    "Remove fake functionality or misleading UI elements",
                    "Ensure all advertised features are present and functional",
                    "Be clear about limitations and requirements",
                    "Avoid bait-and-switch tactics or hidden costs"
                ],
                "priority": "high"
            },
            "all_features_functional": {
                "title": "Fix Non-Functional Features",
                "description": "Some advertised features in your app are not working correctly",
                "steps": [
                    "Identify features mentioned in your store listing that don't work",
                    "Fix bugs or implementation issues preventing functionality",
                    "Consider removing features that cannot be made to work",
                    "Update your store listing to reflect actual capabilities",
                    "Test all features thoroughly before updating listing"
                ],
                "priority": "medium"
            },
            "ads_appropriate": {
                "title": "Ensure Ad Compliance",
                "description": "Ads in your app may not comply with platform policies",
                "steps": [
                    "Review platform-specific ad policies (AdMob, Apple Search Ads, etc.)",
                    "Ensure ad placement doesn't interfere with core functionality",
                    "Verify ads are appropriate for your app's audience",
                    "Check that ad frequency doesn't overwhelm user experience",
                    "Consider offering ad-free version via purchase or subscription"
                ],
                "priority": "medium"
            }
        }

    def generate_recommendations(
        self,
        check_results: List[Dict[str, Any]],
        max_recommendations: int = 10
    ) -> List[Dict[str, Any]]:
        """
        Generate prioritized fix recommendations based on check results.

        Args:
            check_results: List of compliance check results from ComplianceEngine
            max_recommendations: Maximum number of recommendations to return

        Returns:
            List of prioritized fix recommendations
        """
        # Filter to only failed checks
        failed_checks = [r for r in check_results if not r.get("is_passed", False)]

        # Sort by priority (fix_priority: 1=highest, 3=lowest) and severity
        failed_checks.sort(key=lambda x: (
            x.get("fix_priority", 3),  # Lower number = higher priority
            {"blocker": 0, "warning": 1, "info": 2}.get(x.get("severity", "info"), 2),
            x.get("check_name", "")
        ))

        # Generate recommendations
        recommendations = []
        for check in failed_checks[:max_recommendations]:
            recommendation = self._create_recommendation(check)
            if recommendation:
                recommendations.append(recommendation)

        return recommendations

    def _create_recommendation(
        self,
        check_result: Dict[str, Any]
    ) -> Optional[Dict[str, Any]]:
        """
        Create a fix recommendation from a failed check result.

        Args:
            check_result: A failed compliance check result

        Returns:
            Recommendation dictionary or None if no template available
        """
        check_name = check_result.get("check_name", "")
        check_category = check_result.get("check_category", "")

        # Try to get specific recommendation template
        template = self.recommendation_templates.get(check_name)

        if not template:
            # Generate generic recommendation based on check data
            template = self._generate_generic_template(check_result)

        # Create recommendation
        recommendation = {
            "check_name": check_name,
            "check_category": check_category,
            "title": template.get("title", f"Fix {check_name.replace('_', ' ').title()}"),
            "description": template.get("description", check_result.get("check_description", "")),
            "priority": template.get("priority", "medium"),
            "steps": template.get("steps", [
                "Review the specific requirement that failed",
                "Implement the necessary changes to pass this check",
                "Verify the fix resolves the issue"
            ]),
            "check_details": {
                "is_passed": check_result.get("is_passed", False),
                "severity": check_result.get("severity", "info"),
                "actual_value": check_result.get("actual_value"),
                "expected_value": check_result.get("expected_value"),
                "fix_priority": check_result.get("fix_priority", 3)
            }
        }

        return recommendation

    def _generate_generic_template(
        self,
        check_result: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Generate a generic recommendation template when specific one not available.

        Args:
            check_result: The failed check result

        Returns:
            Generic recommendation template
        """
        check_name = check_result.get("check_name", "").replace("_", " ").title()
        severity = check_result.get("severity", "info")
        check_description = check_result.get("check_description", "")

        # Determine priority based on severity
        priority_map = {
            "blocker": "high",
            "warning": "medium",
            "info": "low"
        }
        priority = priority_map.get(severity, "medium")

        # Generate steps based on check description
        steps = [
            f"Address the issue described: {check_description}",
            "Implement necessary changes to meet the requirement",
            "Verify the fix resolves the compliance issue",
            "Re-run submission audit to confirm improvement"
        ]

        return {
            "title": f"Fix {check_name}",
            "description": check_description or f"Address compliance issue with {check_name}",
            "priority": priority,
            "steps": steps
        }

    def get_recommendation_summary(
        self,
        recommendations: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Get a summary of generated recommendations.

        Args:
            recommendations: List of recommendation dictionaries

        Returns:
            Summary of recommendations by priority and category
        """
        if not recommendations:
            return {
                "total": 0,
                "by_priority": {"high": 0, "medium": 0, "low": 0},
                "by_category": {},
                "estimated_effort": "None"
            }

        # Count by priority
        priority_counts = {"high": 0, "medium": 0, "low": 0}
        category_counts = {}

        for rec in recommendations:
            priority = rec.get("priority", "medium").lower()
            if priority in priority_counts:
                priority_counts[priority] += 1

            category = rec.get("check_category", "unknown")
            category_counts[category] = category_counts.get(category, 0) + 1

        # Estimate effort
        high_count = priority_counts["high"]
        medium_count = priority_counts["medium"]
        low_count = priority_counts["low"]

        if high_count > 0:
            effort = "High" if high_count > 2 else "Medium-High"
        elif medium_count > 0:
            effort = "Medium" if medium_count > 2 else "Low-Medium"
        else:
            effort = "Low"

        return {
            "total": len(recommendations),
            "by_priority": priority_counts,
            "by_category": category_counts,
            "estimated_effort": effort
        }


# Convenience function for easy access
def generate_fix_recommendations(
    check_results: List[Dict[str, Any]],
    max_recommendations: int = 10
) -> List[Dict[str, Any]]:
    """
    Convenience function to generate fix recommendations.

    Args:
        check_results: List of compliance check results
        max_recommendations: Maximum number of recommendations to return

    Returns:
        List of prioritized fix recommendations
    """
    engine = FixRecommendationEngine()
    return engine.generate_recommendations(check_results, max_recommendations)


def get_recommendation_summary(
    recommendations: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """
    Convenience function to get recommendation summary.

    Args:
        recommendations: List of recommendation dictionaries

    Returns:
        Summary of recommendations
    """
    engine = FixRecommendationEngine()
    return engine.get_recommendation_summary(recommendations)