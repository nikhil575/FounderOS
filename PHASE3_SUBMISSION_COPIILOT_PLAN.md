# Phase 3 Implementation Plan: AI Submission Copilot

## Overview
Build the AI Submission Copilot with submission checklist engine, compliance engine, launch readiness scoring, and fix recommendation engine.

## Current State Analysis
- Backend has basic models: User, App, Analysis, Keyword, Competitor, Review, StoreCredential
- No existing tables related to submission copilot functionality
- Database connection is configured via SQLAlchemy with Alembic migrations
- Google Play and App Store services exist but are currently mocked (acceptable per new priority)

## Requirements Implementation Plan

### 1. Submission Checklist Engine
**Components:**
- Google Play requirements checklist
- App Store requirements checklist

**Database Tables Needed:**
- `submission_checklists`: Template definitions for each store
- `checklist_items`: Individual checklist requirements
- `checklist_results`: Results of checklist evaluations

### 2. Compliance Engine
**Components:**
- Privacy policy checks (URL validity, content presence)
- Screenshot checks (dimensions, format, count)
- Metadata checks (title length, description length, keywords)
- Category checks (appropriate category selection)

### 3. Launch Readiness Scoring
**Components:**
- Readiness score (0-100% based on passed checks)
- Blocker detection (critical failures preventing submission)
- Warning detection (non-critical issues)

### 4. Fix Recommendation Engine
**Components:**
- Actionable fixes for each failed check
- Step-by-step guidance for resolution
- Priority ordering of fixes

### 5. Database Support
**New Tables Required:**
- `submission_audits`: Tracks audit sessions
- `audit_results`: Stores results of compliance checks
- `checklist_results`: Stores results of checklist evaluations

## Detailed Implementation Plan

### Database Schema Changes

#### 1. submission_audits Table
```sql
CREATE TABLE submission_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES apps(id) NOT NULL,
    store_type VARCHAR(20) NOT NULL, -- 'google_play' or 'app_store'
    audit_type VARCHAR(20) NOT NULL, -- 'initial', 'update', 'compliance'
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending', 'in_progress', 'completed', 'failed'
    readiness_score INTEGER DEFAULT 0, -- 0-100 percentage
    blocker_count INTEGER DEFAULT 0,
    warning_count INTEGER DEFAULT 0,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_submission_audits_app_id ON submission_audits(app_id);
CREATE INDEX idx_submission_audits_store_type ON submission_audits(store_type);
CREATE INDEX idx_submission_audits_status ON submission_audits(status);
```

#### 2. audit_results Table
```sql
CREATE TABLE audit_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_audit_id UUID REFERENCES submission_audits(id) ON DELETE CASCADE,
    check_category VARCHAR(50) NOT NULL, -- 'privacy', 'screenshot', 'metadata', 'category'
    check_name VARCHAR(100) NOT NULL,
    check_description TEXT,
    is_passed BOOLEAN NOT NULL,
    severity VARCHAR(20) NOT NULL, -- 'blocker', 'warning', 'info'
    actual_value TEXT, -- What was found during audit
    expected_value TEXT, -- What was expected
    recommendation TEXT, -- Fix recommendation
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_results_submission_audit_id ON audit_results(submission_audit_id);
CREATE INDEX idx_audit_results_check_category ON audit_results(check_category);
CREATE INDEX idx_audit_results_is_passed ON audit_results(is_passed);
CREATE INDEX idx_audit_results_severity ON audit_results(severity);
```

#### 3. checklist_results Table
```sql
CREATE TABLE checklist_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_audit_id UUID REFERENCES submission_audits(id) ON DELETE CASCADE,
    checklist_item_id UUID NOT NULL, -- References checklist_items (to be created)
    is_passed BOOLEAN NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_checklist_results_submission_audit_id ON checklist_results(submission_audit_id);
CREATE INDEX idx_checklist_results_is_passed ON checklist_results(is_passed);
```

#### 4. Supporting Tables for Checklist Templates
```sql
CREATE TABLE submission_checklists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_type VARCHAR(20) NOT NULL, -- 'google_play' or 'app_store'
    name VARCHAR(100) NOT NULL, -- 'Basic Submission', 'Update Submission', etc.
    version VARCHAR(20) NOT NULL DEFAULT '1.0',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE checklist_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_checklist_id UUID REFERENCES submission_checklists(id) ON DELETE CASCADE,
    category VARCHAR(50) NOT NULL, -- 'privacy', 'screenshots', 'metadata', etc.
    item_name VARCHAR(100) NOT NULL,
    item_description TEXT,
    is_required BOOLEAN NOT NULL DEFAULT TRUE,
    check_logic TEXT, -- JSON or SQL-like logic for automated checking
    severity VARCHAR(20) NOT NULL DEFAULT 'warning', -- 'blocker', 'warning', 'info'
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_checklist_items_checklist_id ON checklist_items(submission_checklist_id);
CREATE INDEX idx_checklist_items_category ON checklist_items(category);
CREATE INDEX idx_checklist_items_is_required ON checklist_items(is_required);
```

### New Services to Create

#### 1. `backend/app/services/submission_copilot_service.py`
Main orchestrator service that coordinates all copilot functionality.

#### 2. `backend/app/services/checklist_engine.py`
Handles loading and evaluating checklist requirements for both stores.

#### 3. `backend/app/services/compliance_engine.py`
Performs privacy policy, screenshot, metadata, and category compliance checks.

#### 4. `backend/app/services/scoring_engine.py`
Calculates readiness scores, detects blockers/warnings.

#### 5. `backend/app/services/fix_recommendation_engine.py`
Generates actionable fixes and step-by-step guidance.

### New API Endpoints (in routers)

#### 1. `backend/app/routers/submission_copilot.py`
- POST `/api/v1/submission-copilot/audit/{app_id}` - Start a new audit
- GET `/api/v1/submission-copilot/audit/{audit_id}` - Get audit results
- GET `/api/v1/submission-copilot/audit/{audit_id}/score` - Get readiness score
- GET `/api/v1/submission-copilot/audit/{audit_id}/fixes` - Get fix recommendations
- GET `/api/v1/submission-copolot/checklists/{store_type}` - Get available checklists

### Implementation Sequence

#### Phase 3A: Database Foundation
1. Create Alembic migration for new tables
2. Run migration to create tables in database
3. Populate initial checklist templates for Google Play and App Store

#### Phase 3B: Core Engines
1. Create checklist_engine.py with store-specific requirements
2. Create compliance_engine.py with check implementations
3. Create scoring_engine.py with readiness algorithms
4. Create fix_recommendation_engine.py with guidance logic

#### Phase 3C: Service & API Integration
1. Create submission_copilot_service.py to orchestrate engines
2. Create submission_copilot.py router with API endpoints
3. Integrate with existing app and store models

#### Phase 3D: Initial Data Population
1. Seed submission_checklists table with Google Play and App Store templates
2. Populate checklist_items with known requirements
3. Test end-to-end audit flow

## Initial Checklist Data to Seed

### Google Play Checklist Items
- Target API level requirements
- Content rating questionnaire completed
- Ads declaration filled
- Data safety form completed
- Privacy policy URL provided
- Screenshots meet specifications (minimum 2, maximum 8)
- App icon meets specifications (512x512px, 32-bit PNG)
- No prohibited content in metadata
- Correct category selection

### App Store Checklist Items
- App icon requirements (1024x1024px minimum)
- Screenshot requirements (various device sizes)
- Privacy policy URL in app metadata
- Age rating declaration provided
- Export compliance documentation (if needed)
- App Store Connect compliance with guidelines
- Metadata length restrictions
- No misleading or false claims
- Correct primary and secondary category selection

## Integration Points
- Will integrate with existing `apps` table to associate audits with specific apps
- Will leverage existing `StoreCredential` store types for determining which checklist to use
- Will store results in new tables while maintaining referential integrity
- Will use existing database session dependency pattern

## Testing Approach
1. Unit tests for each engine component
2. Integration tests for API endpoints
3. Manual verification with sample app data
4. Validation of scoring algorithms against known benchmarks

## Deliverables
- Database migration script
- Four new service classes
- One new API router
- Initial checklist data seeded in database
- Updated documentation in Implementation Plan