# Phase 3 Submission Copilot - Final Table Schemas and Service Interfaces

## Database Table Schemas

### 1. submission_audits Table
Tracks audit sessions for app submissions

```sql
CREATE TABLE submission_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES apps(id) NOT NULL,
    store_type VARCHAR(20) NOT NULL CHECK (store_type IN ('google_play', 'app_store')),
    audit_type VARCHAR(20) NOT NULL DEFAULT 'initial' CHECK (audit_type IN ('initial', 'update', 'compliance')),
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed')),
    readiness_score INTEGER DEFAULT 0 CHECK (readiness_score BETWEEN 0 AND 100),
    blocker_count INTEGER DEFAULT 0 CHECK (blocker_count >= 0),
    warning_count INTEGER DEFAULT 0 CHECK (warning_count >= 0),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_submission_audits_app_id ON submission_audits(app_id);
CREATE INDEX idx_submission_audits_store_type ON submission_audits(store_type);
CREATE INDEX idx_submission_audits_status ON submission_audits(status);
CREATE INDEX idx_submission_audits_created_at ON submission_audits(created_at);
```

### 2. audit_results Table
Stores results of compliance checks (privacy, screenshots, metadata, category)

```sql
CREATE TABLE audit_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_audit_id UUID REFERENCES submission_audits(id) ON DELETE CASCADE NOT NULL,
    check_category VARCHAR(50) NOT NULL CHECK (check_category IN ('privacy', 'screenshot', 'metadata', 'category')),
    check_name VARCHAR(100) NOT NULL,
    check_description TEXT,
    is_passed BOOLEAN NOT NULL,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('blocker', 'warning', 'info')),
    actual_value TEXT, -- What was found during audit
    expected_value TEXT, -- What was expected
    recommendation TEXT, -- Fix recommendation
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_audit_results_submission_audit_id ON audit_results(submission_audit_id);
CREATE INDEX idx_audit_results_check_category ON audit_results(check_category);
CREATE INDEX idx_audit_results_is_passed ON audit_results(is_passed);
CREATE INDEX idx_audit_results_severity ON audit_results(severity);
CREATE INDEX idx_audit_results_created_at ON audit_results(created_at);
```

### 3. checklist_results Table
Stores results of checklist evaluations (store-specific requirements)

```sql
CREATE TABLE checklist_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_audit_id UUID REFERENCES submission_audits(id) ON DELETE CASCADE NOT NULL,
    checklist_item_name VARCHAR(200) NOT NULL,
    checklist_category VARCHAR(50) NOT NULL,
    is_passed BOOLEAN NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_checklist_results_submission_audit_id ON checklist_results(submission_audit_id);
CREATE INDEX idx_checklist_results_is_passed ON checklist_results(is_passed);
CREATE INDEX idx_checklist_results_checklist_item_name ON checklist_results(checklist_item_name);
CREATE INDEX idx_checklist_results_created_at ON checklist_results(created_at);
```

## Service Interfaces

### 1. ChecklistEngine Interface
Handles store-specific requirements evaluation (Google Play and App Store)

```python
class ChecklistEngine:
    """
    Engine for evaluating store-specific submission requirements.
    Requirements are stored in code/config rather than database.
    """
    
    def __init__(self):
        """Initialize checklist requirements for both stores."""
        pass
    
    def get_google_play_checklist(self) -> List[Dict[str, Any]]:
        """
        Get Google Play submission requirements.
        
        Returns:
            List of checklist items with:
            - name: str - Human-readable requirement name
            - category: str - Category of requirement (privacy, screenshots, metadata, etc.)
            - description: str - Detailed description of requirement
            - is_required: bool - Whether requirement is mandatory
            - severity: str - 'blocker', 'warning', or 'info'
            - check_logic: Callable - Function that performs the check
        """
        pass
    
    def get_app_store_checklist(self) -> List[Dict[str, Any]]:
        """
        Get App Store submission requirements.
        
        Returns:
            List of checklist items with same structure as Google Play
        """
        pass
    
    def evaluate_checklist(
        self, 
        store_type: str, 
        app_data: Dict[str, Any],
        store_credentials: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        """
        Evaluate all checklist items for a specific store.
        
        Args:
            store_type: 'google_play' or 'app_store'
            app_data: Dictionary containing app information from database
            store_credentials: Optional credentials for API calls if needed
            
        Returns:
            List of results for each checklist item:
            - item_name: str
            - category: str
            - is_passed: bool
            - notes: str - Additional information or error details
        """
        pass
```

### 2. ComplianceEngine Interface
Performs compliance checks (privacy policy, screenshots, metadata, category)

```python
class ComplianceEngine:
    """
    Engine for performing compliance checks on app submission data.
    """
    
    def __init__(self):
        """Initialize compliance check rules."""
        pass
    
    def check_privacy_policy(self, privacy_policy_url: Optional[str]) -> Dict[str, Any]:
        """
        Check if privacy policy URL is valid and accessible.
        
        Args:
            privacy_policy_url: URL to privacy policy
            
        Returns:
            Dict with:
            - is_passed: bool
            - actual_value: str - What was found (URL or None)
            - expected_value: str - What was expected (valid URL)
            - recommendation: str - Fix recommendation if failed
            - severity: str - 'blocker' (required for both stores)
        """
        pass
    
    def check_screenshots(self, screenshots: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Check screenshots for compliance with store requirements.
        
        Args:
            screenshots: List of screenshot dictionaries with:
                - url: str
                - width: int
                - height: int
                - format: str
                
        Returns:
            List of results for each screenshot check:
            - check_name: str
            - is_passed: bool
            - actual_value: str
            - expected_value: str
            - recommendation: str
            - severity: str - Typically 'warning' for screenshot issues
        """
        pass
    
    def check_metadata(self, app_metadata: Dict[str, Any]) -> List[Dict[str, Any]]:
        """
        Check app metadata (title, description, keywords) for compliance.
        
        Args:
            app_metadata: Dictionary containing:
                - title: str
                - description: str
                - keywords: List[str]
                - category: str
                
        Returns:
            List of results for each metadata check:
            - check_name: str (e.g., 'title_length', 'description_length', 'keyword_count')
            - is_passed: bool
            - actual_value: str
            - expected_value: str
            - recommendation: str
            - severity: str - Usually 'warning'
        """
        pass
    
    def check_category(self, app_category: str, store_type: str) -> Dict[str, Any]:
        """
        Check if selected category is appropriate for the store.
        
        Args:
            app_category: Category selected for the app
            store_type: 'google_play' or 'app_store'
            
        Returns:
            Dict with:
            - is_passed: bool
            - actual_value: str - The category provided
            - expected_value: str - Valid categories or validation info
            - recommendation: str - Suggested categories if invalid
            - severity: str - Usually 'warning'
        """
        pass
    
    def run_all_compliance_checks(
        self, 
        app_data: Dict[str, Any], 
        store_type: str
    ) -> List[Dict[str, Any]]:
        """
        Run all compliance checks for an app.
        
        Args:
            app_data: App information from database
            store_type: Target store ('google_play' or 'app_store')
            
        Returns:
            List of all compliance check results
        """
        pass
```

### 3. ScoringEngine Interface
Calculates readiness scores and detects blockers/warnings

```python
class ScoringEngine:
    """
    Engine for calculating launch readiness scores and detecting issues.
    """
    
    def __init__(self):
        """Initialize scoring weights and thresholds."""
        pass
    
    def calculate_readiness_score(
        self, 
        checklist_results: List[Dict[str, Any]],
        compliance_results: List[Dict[str, Any]]
    ) -> int:
        """
        Calculate overall readiness score (0-100).
        
        Args:
            checklist_results: Results from checklist evaluation
            compliance_results: Results from compliance checks
            
        Returns:
            Integer score from 0-100 representing readiness percentage
        """
        pass
    
    def detect_blockers(
        self, 
        checklist_results: List[Dict[str, Any]],
        compliance_results: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """
        Detect blocker issues that prevent submission.
        
        Args:
            checklist_results: Results from checklist evaluation
            compliance_results: Results from compliance checks
            
        Returns:
            List of blocker issues with:
                - check_name: str
                - category: str
                - description: str
                - recommendation: str
        """
        pass
    
    def detect_warnings(
        self, 
        checklist_results: List[Dict[str, Any]],
        compliance_results: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """
        Detect warning issues that don't prevent submission but should be addressed.
        
        Args:
            checklist_results: Results from checklist evaluation
            compliance_results: Results from compliance checks
            
        Returns:
            List of warning issues with same structure as blockers
        """
        pass
    
    def count_issues_by_severity(
        self, 
        audit_results: List[Dict[str, Any]]
    ) -> Dict[str, int]:
        """
        Count issues by severity level.
        
        Args:
            audit_results: Combined list of checklist and compliance results
            
        Returns:
            Dictionary with counts for 'blocker', 'warning', 'info'
        """
        pass
```

### 4. FixRecommendationEngine Interface
Generates actionable fixes and step-by-step guidance

```python
class FixRecommendationEngine:
    """
    Engine for generating actionable fixes and guidance for failed checks.
    """
    
    def __init__(self):
        """Initialize fix recommendation templates."""
        pass
    
    def generate_fix_for_checklist_item(
        self,
        checklist_item_name: str,
        category: str,
        is_passed: bool,
        notes: str,
        store_type: str
    ) -> Optional[Dict[str, Any]]:
        """
        Generate fix recommendation for a failed checklist item.
        
        Args:
            checklist_item_name: Name of the checklist item
            category: Category of the item
            is_passed: Whether the check passed
            notes: Additional information from the check
            store_type: Target store ('google_play' or 'app_store')
            
        Returns:
            None if check passed, otherwise:
            - title: str - Short title for the fix
            - description: str - Detailed explanation of what needs to be fixed
            - steps: List[str] - Step-by-step instructions
            - priority: int - Priority level (1=highest)
            - estimated_effort: str - e.g., '5 minutes', '2 hours'
            - references: List[str] - Links to documentation or help articles
        """
        pass
    
    def generate_fix_for_compliance_check(
        self,
        check_category: str,
        check_name: str,
        is_passed: bool,
        actual_value: str,
        expected_value: str,
        store_type: str
    ) -> Optional[Dict[str, Any]]:
        """
        Generate fix recommendation for a failed compliance check.
        
        Args:
            check_category: Category of check ('privacy', 'screenshot', etc.)
            check_name: Specific name of the check
            is_passed: Whether the check passed
            actual_value: What was found during the check
            expected_value: What was expected
            store_type: Target store
            
        Returns:
            None if check passed, otherwise fix recommendation dict
        """
        pass
    
    def prioritize_fixes(
        self,
        fixes: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """
        Prioritize a list of fix recommendations.
        
        Args:
            fixes: List of fix recommendation dictionaries
            
        Returns:
            List sorted by priority (highest first), then by estimated effort
        """
        pass
    
    def generate_fix_summary(
        self,
        blockers: List[Dict[str, Any]],
        warnings: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Generate a summary of all required fixes.
        
        Args:
            blockers: List of blocker issues
            warnings: List of warning issues
            
        Returns:
            Dict with:
                - total_blockers: int
                - total_warnings: int
                - high_priority_fixes: List[Fix] - Top 3 most critical fixes
                - estimated_total_time: str - Total time to fix all issues
                - next_steps: List[str] - Immediate actions to take
        """
        pass
```

### 5. SubmissionCopilotService Interface
Main orchestrator service that coordinates all copilot functionality

```python
class SubmissionCopilotService:
    """
    Main service for orchestrating submission copilot functionality.
    Coordinates checklist engine, compliance engine, scoring engine, and fix recommendation engine.
    """
    
    def __init__(
        self,
        db_session: Session,
        checklist_engine: ChecklistEngine,
        compliance_engine: ComplianceEngine,
        scoring_engine: ScoringEngine,
        fix_recommendation_engine: FixRecommendationEngine
    ):
        """
        Initialize the submission copilot service.
        
        Args:
            db_session: Database session for persisting audit results
            checklist_engine: Engine for evaluating store requirements
            compliance_engine: Engine for compliance checks
            scoring_engine: Engine for calculating scores and detecting issues
            fix_recommendation_engine: Engine for generating fix recommendations
        """
        pass
    
    def start_audit(
        self,
        app_id: UUID,
        store_type: str,
        audit_type: str = 'initial'
    ) -> UUID:
        """
        Start a new submission audit for an app.
        
        Args:
            app_id: UUID of the app to audit
            store_type: Target store ('google_play' or 'app_store')
            audit_type: Type of audit ('initial', 'update', 'compliance')
            
        Returns:
            UUID of the created submission audit record
        """
        pass
    
    def run_audit(
        self,
        audit_id: UUID
    ) -> Dict[str, Any]:
        """
        Execute a complete submission audit.
        
        Args:
            audit_id: UUID of the submission audit to run
            
        Returns:
            Dict containing:
                - audit_id: UUID
                - status: str - 'completed' or 'failed'
                - readiness_score: int - 0-100 percentage
                - blocker_count: int
                - warning_count: int
                - started_at: datetime
                - completed_at: datetime
                - results: Dict - Detailed results from all engines
        """
        pass
    
    def get_audit_results(
        self,
        audit_id: UUID
    ) -> Dict[str, Any]:
        """
        Retrieve results for a specific audit.
        
        Args:
            audit_id: UUID of the submission audit
            
        Returns:
            Dict containing audit information and results
        """
        pass
    
    def get_audit_score(
        self,
        audit_id: UUID
    ) -> Dict[str, Any]:
        """
        Get readiness score and issue counts for an audit.
        
        Args:
            audit_id: UUID of the submission audit
            
        Returns:
            Dict with:
                - readiness_score: int
                - blocker_count: int
                - warning_count: int
                - status: str
        """
        pass
    
    def get_fix_recommendations(
        self,
        audit_id: UUID
    ) -> Dict[str, Any]:
        """
        Get fix recommendations for failed checks in an audit.
        
        Args:
            audit_id: UUID of the submission audit
            
        Returns:
            Dict with:
                - blockers: List[Dict] - Blocker issues with fix recommendations
                - warnings: List[Dict] - Warning issues with fix recommendations
                - prioritized_fixes: List[Dict] - All fixes sorted by priority
                - fix_summary: Dict - Summary of required actions
        """
        pass
    
    def get_audit_history(
        self,
        app_id: UUID,
        limit: int = 10
    ) -> List[Dict[str, Any]]:
        """
        Get audit history for an app.
        
        Args:
            app_id: UUID of the app
            limit: Maximum number of audits to return
            
        Returns:
            List of audit summaries ordered by most recent first
        """
        pass
```