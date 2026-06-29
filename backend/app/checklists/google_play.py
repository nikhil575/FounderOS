"""
Google Play Store checklist requirements for Submission Copilot.
Requirements are stored in code as per architecture approval.
"""


def get_google_play_checklist():
    """
    Returns Google Play Store specific checklist requirements.
    Each requirement includes:
    - name: Unique identifier for the checklist item
    - category: Checklist category (privacy, permissions, etc.)
    - description: Human-readable description of the requirement
    - validation_function: Function name to call for validation (to be implemented in engine)
    """
    return [
        # Privacy Requirements
        {
            "name": "privacy_policy_url",
            "category": "privacy",
            "description": "App must provide a valid privacy policy URL in the store listing",
            "validation_function": "validate_privacy_policy_url"
        },
        {
            "name": "privacy_policy_content",
            "category": "privacy",
            "description": "Privacy policy must disclose data collection and usage practices",
            "validation_function": "validate_privacy_policy_content"
        },
        {
            "name": "data_safety_section",
            "category": "privacy",
            "description": "Data safety section must be completed in Play Console",
            "validation_function": "validate_data_safety_section"
        },

        # Permissions Requirements
        {
            "name": "dangerous_permissions",
            "category": "permissions",
            "description": "App must justify use of dangerous permissions (Camera, Location, Microphone, etc.)",
            "validation_function": "validate_dangerous_permissions"
        },
        {
            "name": "permission_justification",
            "category": "permissions",
            "description": "All requested permissions must have clear justification in store listing",
            "validation_function": "validate_permission_justification"
        },
        {
            "name": "background_location",
            "category": "permissions",
            "description": "Background location access requires additional justification and approval",
            "validation_function": "validate_background_location"
        },

        # Metadata Requirements
        {
            "name": "app_title_length",
            "category": "metadata",
            "description": "App title must be 50 characters or less",
            "validation_function": "validate_app_title_length"
        },
        {
            "name": "short_description_length",
            "category": "metadata",
            "description": "Short description must be 80 characters or less",
            "validation_function": "validate_short_description_length"
        },
        {
            "name": "full_description_length",
            "category": "metadata",
            "description": "Full description must be 4000 characters or less",
            "validation_function": "validate_full_description_length"
        },
        {
            "name": "screenshot_requirements",
            "category": "metadata",
            "description": "At least 2 screenshots required, maximum 8. Must show actual app usage.",
            "validation_function": "validate_screenshot_requirements"
        },
        {
            "name": "video_requirements",
            "category": "metadata",
            "description": "Promotional video optional but must follow Google Play policies if provided",
            "validation_function": "validate_video_requirements"
        },
        {
            "name": "icon_requirements",
            "category": "metadata",
            "description": "App icon must be 512x512 pixels, 32-bit PNG with alpha",
            "validation_function": "validate_icon_requirements"
        },

        # Content Rating Requirements
        {
            "name": "content_rating_questionnaire",
            "category": "content_rating",
            "description": "Content rating questionnaire must be completed accurately",
            "validation_function": "validate_content_rating_questionnaire"
        },
        {
            "name": "content_rating_consistency",
            "category": "content_rating",
            "description": "App content must match declared content rating",
            "validation_function": "validate_content_rating_consistency"
        },

        # Data Safety Requirements
        {
            "name": "data_encryption",
            "category": "data_safety",
            "description": "User data must be encrypted in transit and at rest where applicable",
            "validation_function": "validate_data_encryption"
        },
        {
            "name": "data_deletion",
            "category": "data_safety",
            "description": "App must provide way for users to request data deletion",
            "validation_function": "validate_data_deletion"
        },
        {
            "name": "third_party_data_sharing",
            "category": "data_safety",
            "description": "Any third-party data sharing must be disclosed",
            "validation_function": "validate_third_party_data_sharing"
        },

        # Tracking Requirements
        {
            "name": "tracking_transparency",
            "category": "tracking",
            "description": "App must disclose use of tracking technologies",
            "validation_function": "validate_tracking_transparency"
        },
        {
            "name": "tracking_consent",
            "category": "tracking",
            "description": "User consent required for tracking where applicable",
            "validation_function": "validate_tracking_consent"
        },

        # Store Listing Requirements
        {
            "name": "category_accuracy",
            "category": "store_listing",
            "description": "App must be categorized in the correct Google Play category",
            "validation_function": "validate_category_accuracy"
        },
        {
            "name": "tags_accuracy",
            "category": "store_listing",
            "description": "App tags must accurately represent app functionality",
            "validation_function": "validate_tags_accuracy"
        },
        {
            "name": "contact_information",
            "category": "store_listing",
            "description": "Developer contact information must be current and accessible",
            "validation_function": "validate_contact_information"
        },
        {
            "name": "website_url",
            "category": "store_listing",
            "description": "Website URL must be valid and accessible if provided",
            "validation_function": "validate_website_url"
        },

        # Technical Requirements
        {
            "name": "target_api_level",
            "category": "technical",
            "description": "App must target API level within 1 year of latest Android release",
            "validation_function": "validate_target_api_level"
        },
        {
            "name": "crash_rate",
            "category": "technical",
            "description": "App crash rate must be below 2% across all devices",
            "validation_function": "validate_crash_rate"
        },
        {
            "name": "response_time",
            "category": "technical",
            "description": "App must respond to user input within 16ms for 60fps experience",
            "validation_function": "validate_response_time"
        },
        {
            "name": "memory_usage",
            "category": "technical",
            "description": "App memory usage must be reasonable for target device category",
            "validation_function": "validate_memory_usage"
        },
        {
            "name": "battery_efficiency",
            "category": "technical",
            "description": "App must not excessively drain battery",
            "validation_function": "validate_battery_efficiency"
        },

        # Policy Requirements
        {
            "name": "malware_free",
            "category": "policy",
            "description": "App must be free of malware, viruses, and harmful software",
            "validation_function": "validate_malware_free"
        },
        {
            "name": "intellectual_property",
            "category": "policy",
            "description": "App must not infringe on intellectual property rights",
            "validation_function": "validate_intellectual_property"
        },
        {
            "name": "deceptive_behavior",
            "category": "policy",
            "description": "App must not contain deceptive or misleading behavior",
            "validation_function": "validate_deceptive_behavior"
        },
        {
            "name": "inappropriate_content",
            "category": "policy",
            "description": "App must not contain inappropriate or harmful content",
            "validation_function": "validate_inappropriate_content"
        },
        {
            "name": "spam_frequency",
            "category": "policy",
            "description": "App must not contain excessive or spammy notifications",
            "validation_function": "validate_spam_frequency"
        },
        {
            "name": "ads_compliance",
            "category": "policy",
            "description": "If ads are present, they must comply with Google Play ads policies",
            "validation_function": "validate_ads_compliance"
        }
    ]