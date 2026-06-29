"""
Apple App Store checklist requirements for Submission Copilot.
Requirements are stored in code as per architecture approval.
"""


def get_app_store_checklist():
    """
    Returns Apple App Store specific checklist requirements.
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
            "description": "App must provide a valid privacy policy URL (required for apps that collect user data)",
            "validation_function": "validate_privacy_policy_url"
        },
        {
            "name": "privacy_policy_content",
            "category": "privacy",
            "description": "Privacy policy must disclose data collection and usage practices per App Store Review Guidelines",
            "validation_function": "validate_privacy_policy_content"
        },
        {
            "name": "app_tracking_transparency",
            "category": "privacy",
            "description": "App must display App Tracking Transparency (ATT) prompt if using IDFA or tracking",
            "validation_function": "validate_app_tracking_transparency"
        },
        {
            "name": "nutrition_label",
            "category": "privacy",
            "description": "App Privacy details (nutrition label) must be completed in App Store Connect",
            "validation_function": "validate_nutrition_label"
        },

        # Permissions Requirements
        {
            "name": "purpose_strings",
            "category": "permissions",
            "description": "All permission requests must include clear purpose strings in Info.plist",
            "validation_function": "validate_purpose_strings"
        },
        {
            "name": "location_usage",
            "category": "permissions",
            "description": "Location access must be justified and used only for declared purposes",
            "validation_function": "validate_location_usage"
        },
        {
            "name": "camera_microphone_usage",
            "category": "permissions",
            "description": "Camera and microphone access must be essential to core app functionality",
            "validation_function": "validate_camera_microphone_usage"
        },
        {
            "name": "health_kit_usage",
            "category": "permissions",
            "description": "HealthKit usage must be clearly explained and strictly limited to health-related features",
            "validation_function": "validate_health_kit_usage"
        },

        # Metadata Requirements
        {
            "name": "app_name_length",
            "category": "metadata",
            "description": "App name must be 30 characters or less",
            "validation_function": "validate_app_name_length"
        },
        {
            "name": "subtitle_length",
            "category": "metadata",
            "description": "App subtitle must be 30 characters or less",
            "validation_function": "validate_subtitle_length"
        },
        {
            "name": "promotional_text_length",
            "category": "metadata",
            "description": "Promotional text must be 170 characters or less",
            "validation_function": "validate_promotional_text_length"
        },
        {
            "name": "description_length",
            "category": "metadata",
            "description": "Description must be 4000 characters or less",
            "validation_function": "validate_description_length"
        },
        {
            "name": "keywords_length",
            "category": "metadata",
            "description": "Keywords field must be 100 characters or less (comma-separated, max 100 chars)",
            "validation_function": "validate_keywords_length"
        },
        {
            "name": "screenshot_requirements",
            "category": "metadata",
            "description": "At least 1 screenshot required (max 10 per device size). Must show actual app UI.",
            "validation_function": "validate_screenshot_requirements"
        },
        {
            "name": "app_preview_video",
            "category": "metadata",
            "description": "App preview videos optional but must follow Apple's technical and content requirements",
            "validation_function": "validate_app_preview_video"
        },
        {
            "name": "icon_requirements",
            "category": "metadata",
            "description": "App icon must meet Apple's design specifications (1024x1024px, specific color profile)",
            "validation_function": "validate_icon_requirements"
        },

        # Content Rating Requirements
        {
            "name": "age_rating",
            "category": "content_rating",
            "description": "App must have appropriate age rating (4+, 9+, 12+, 17+) based on content",
            "validation_function": "validate_age_rating"
        },
        {
            "name": "content_descriptors",
            "category": "content_rating",
            "description": "Content descriptors must accurately reflect app content",
            "validation_function": "validate_content_descriptors"
        },

        # Data Safety Requirements
        {
            "name": "data_encryption",
            "category": "data_safety",
            "description": "User data must be encrypted in transit and at rest where applicable",
            "validation_function": "validate_data_encryption"
        },
        {
            "name": "data_minimization",
            "category": "data_safety",
            "description": "App must collect only data necessary for its stated functionality",
            "validation_function": "validate_data_minimization"
        },
        {
            "name": "data_retention",
            "category": "data_safety",
            "description": "App must have clear data retention and deletion policies",
            "validation_function": "validate_data_retention"
        },
        {
            "name": "children_privacy",
            "category": "data_safety",
            "description": "Apps targeting children must comply with COPPA and GDPR-K",
            "validation_function": "validate_children_privacy"
        },

        # Tracking Requirements
        {
            "name": "tracking_notice",
            "category": "tracking",
            "description": "App must provide clear notice if it tracks users across apps or websites",
            "validation_function": "validate_tracking_notice"
        },
        {
            "name": "tracking_consent",
            "category": "tracking",
            "description": "User must be able to opt-out of tracking where applicable",
            "validation_function": "validate_tracking_consent"
        },
        {
            "name": "fingerprinting_prohibition",
            "category": "tracking",
            "description": "App must not use fingerprinting or similar techniques to track users without consent",
            "validation_function": "validate_fingerprinting_prohibition"
        },

        # Store Listing Requirements
        {
            "name": "category_selection",
            "category": "store_listing",
            "description": "App must be placed in the most relevant App Store category",
            "validation_function": "validate_category_selection"
        },
        {
            "name": "secondary_category",
            "category": "store_listing",
            "description": "Secondary category optional but must be relevant if selected",
            "validation_function": "validate_secondary_category"
        },
        {
            "name": "age_rating_match",
            "category": "store_listing",
            "description": "Store listing age rating must match app content rating",
            "validation_function": "validate_age_rating_match"
        },
        {
            "name": "app_store_copyright",
            "category": "store_listing",
            "description": "Copyright field must be completed with valid format (YYYY Company Name)",
            "validation_function": "validate_app_store_copyright"
        },
        {
            "name": "trade_representative",
            "category": "store_listing",
            "description": "Trade representative information required for certain countries",
            "validation_function": "validate_trade_representative"
        },

        # Technical Requirements
        {
            "name": "minimum_os_version",
            "category": "technical",
            "description": "App must support minimum iOS version as declared",
            "validation_function": "validate_minimum_os_version"
        },
        {
            "name": "binary_size",
            "category": "technical",
            "description": "App binary size must be reasonable for functionality (watch for App Store size limits)",
            "validation_function": "validate_binary_size"
        },
        {
            "name": "launch_time",
            "category": "technical",
            "description": "App must launch quickly (typically under 4 seconds) to avoid termination",
            "validation_function": "validate_launch_time"
        },
        {
            "name": "responsiveness",
            "category": "technical",
            "description": "App must maintain 60fps scroll rate and respond to input within 16ms",
            "validation_function": "validate_responsiveness"
        },
        {
            "name": "memory_efficiency",
            "category": "technical",
            "description": "App must use memory efficiently and not cause excessive memory warnings",
            "validation_function": "validate_memory_efficiency"
        },
        {
            "name": "background_execution",
            "category": "technical",
            "description": "Background execution must be justified and follow Apple's background modes policies",
            "validation_function": "validate_background_execution"
        },

        # Policy Requirements
        {
            "name": "completed_functionality",
            "category": "policy",
            "description": "App must have all advertised features functional and accessible",
            "validation_function": "validate_completed_functionality"
        },
        {
            "name": "placeholder_content",
            "category": "policy",
            "description": "App must not contain placeholder content, non-functional menus, or misleading UI",
            "validation_function": "validate_placeholder_content"
        },
        {
            "name": "copycat_behavior",
            "category": "policy",
            "description": "App must not be a simple copy of another app with minor changes",
            "validation_function": "validate_copycat_behavior"
        },
        {
            "name": "illegal_content",
            "category": "policy",
            "description": "App must not facilitate or depict illegal activities",
            "validation_function": "validate_illegal_content"
        },
        {
            "name": "user_generated_content",
            "category": "policy",
            "description": "Apps with user-generated content must have moderation and reporting systems",
            "validation_function": "validate_user_generated_content"
        },
        {
            "name": "repeated_crashes",
            "category": "policy",
            "description": "App must not crash repeatedly on startup or during normal use",
            "validation_function": "validate_repeated_crashes"
        },
        {
            "name": "undocumented_features",
            "category": "policy",
            "description": "App must not contain undocumented or hidden features",
            "validation_function": "validate_undocumented_features"
        },
        {
            "name": "battery_notification",
            "category": "policy",
            "description": "App must not falsely claim to extend battery life or improve device performance",
            "validation_function": "validate_battery_notification"
        }
    ]