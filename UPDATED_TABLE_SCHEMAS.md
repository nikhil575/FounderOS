# Updated Database Table Schemas for Phase 3 Submission Copilot

## 1. submission_audits Table
```sql
CREATE TABLE submission_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES apps(id) NOT NULL,
    store_type VARCHAR(20) NOT NULL CHECK (store_type IN ('google_play', 'app_store')),
    audit_type VARCHAR(20) NOT NULL DEFAULT 'initial' CHECK (audit_type IN ('initial', 'update', 'compliance')),
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed')),
    readiness_score INTEGER DEFAULT 0 CHECK (readiness_score BETWEEN 0 AND 100),
    rejection_risk INTEGER DEFAULT 0 CHECK (rejection_risk BETWEEN 0 AND 100),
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
CREATE INDEX idx_submission_audits_rejection_risk ON submission_audits(rejection_risk);
```

## 2. audit_results Table
```sql
CREATE TABLE audit_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_audit_id UUID REFERENCES submission_audits(id) ON DELETE CASCADE NOT NULL,
    check_category VARCHAR(50) NOT NULL CHECK (
        check_category IN (
            'privacy', 
            'permissions', 
            'metadata', 
            'screenshots', 
            'content_rating', 
            'data_safety', 
            'tracking', 
            'store_listing', 
            'technical', 
            'policy'
        )
    ),
    check_name VARCHAR(100) NOT NULL,
    check_description TEXT,
    is_passed BOOLEAN NOT NULL,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('blocker', 'warning', 'info')),
    actual_value TEXT,
    expected_value TEXT,
    recommendation TEXT,
    evidence JSONB,  -- Stores raw evidence from checks (screenshots, API responses, etc.)
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_audit_results_submission_audit_id ON audit_results(submission_audit_id);
CREATE INDEX idx_audit_results_check_category ON audit_results(check_category);
CREATE INDEX idx_audit_results_is_passed ON audit_results(is_passed);
CREATE INDEX idx_audit_results_severity ON audit_results(severity);
CREATE INDEX idx_audit_results_created_at ON audit_results(created_at);
```

## 3. checklist_results Table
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

## Implementation Order Confirmed:
1. Models (update SQLAlchemy models)
2. Alembic migration (create updated tables)
3. Pydantic schemas (API request/response models)
4. ChecklistEngine (store-specific requirements evaluation)
5. ComplianceEngine (privacy, permissions, metadata, screenshots, content_rating, data_safety, tracking, store_listing, technical, policy checks)
6. ScoringEngine (readiness score, rejection risk, blocker/warning detection)
7. FixRecommendationEngine (actionable fixes and guidance)
8. SubmissionCopilotService (main orchestrator)
9. API routes (endpoints for audit operations)
10. Endpoint tests (validate functionality)

## Goal Confirmed:
Generate launch readiness score, rejection risk, findings, evidence, and actionable fixes for app store submissions.