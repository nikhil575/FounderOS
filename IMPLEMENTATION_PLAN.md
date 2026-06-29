# Phase 3 Implementation Plan

## Overview
Implement Phase 3 features focusing on practical features only, as directed.

## Priority Order
1. Real Google Play integration
2. Sync infrastructure
3. Review intelligence
4. AI Submission Copilot

## Restrictions
- Do not build competitor intelligence
- Do not build ASO engine
- Do not build market analytics
- No frontend work
- No competitor features
- No keyword ranking features
- No download estimation features

## Detailed Implementation

### 1. Real Google Play Integration
**Goal**: Replace mock responses with real Google Play API calls and store data in PostgreSQL.

**Current State Analysis**:
- Google Play service exists but has issues:
  - `get_app_metadata`: Creates edit but doesn't fetch actual app metadata
  - `get_ratings`: Returns placeholder, not implemented
  - API endpoints fetch data but don't store it in database

**Required Changes**:
- Fix `get_app_metadata` to fetch real app data (listing info, etc.)
- Implement `get_ratings` using Google Play Developer Reporting API or alternative approach
- Modify API endpoints to store fetched data in database tables:
  - Store app metadata in StoreApp table (name_in_store, primary_category, etc.)
  - Store reviews in StoreReview table (with sentiment analysis)
  * Store rating snapshots in StoreRatingSnapshot table

### 2. Sync Infrastructure
**Goal**: Implement reliable sync mechanism with retry support.

**Required Tables**:
- `sync_jobs`: Tracks what needs to be synced
- `sync_logs`: Tracks sync attempt history

**Sync Jobs Table Schema**:
- id (UUID, PK)
- job_type (ENUM: 'app_metadata', 'reviews', 'ratings', 'full_sync')
- store_account_id (UUID, FK to store_accounts)
- store_app_id (UUID, FK to store_apps)
- status (ENUM: 'pending', 'in_progress', 'success', 'failed', 'retrying')
- priority (INTEGER)
- scheduled_for (TIMESTAMP)
- started_at (TIMESTAMP, nullable)
- completed_at (TIMESTAMP, nullable)
- retry_count (INTEGER, default 0)
- max_retries (INTEGER, default 3)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

**Sync Logs Table Schema**:
- id (UUID, PK)
- sync_job_id (UUID, FK to sync_jobs)
- status (ENUM: 'started', 'success', 'failed')
- message (TEXT)
- error_details (JSONB, nullable)
- data_fetched (JSONB, nullable) - stores what was actually fetched
- created_at (TIMESTAMP)

**Sync Features**:
- Incremental sync (based on last sync timestamp)
- Retry mechanism with exponential backoff
- Priority-based job processing
- Concurrent sync job limits

### 3. Review Intelligence
**Goal**: Analyze reviews for insights.

**Implement in Google Play Service**:
- Sentiment analysis (using existing sentiment_score/sentiment_label fields)
- Complaint detection (identify negative reviews with specific keywords)
- Feature request detection (identify reviews requesting new features)

**Approach**:
- Use rule-based approach initially (keyword matching)
- Store results in StoreReview.detected_issues and StoreReview.feature_requests as JSON arrays
- Sentiment analysis: -100 to 100 scale, map to positive/neutral/negative

### 4. AI Submission Copilot
**Goal**: Provide readiness scoring and fix recommendations.

**Required Components**:
- App Store checklist engine
- Google Play checklist engine
- Readiness scoring algorithm
- Fix recommendations system

**Checklist Items** (examples):
- App Store:
  - App icon requirements (1024x1024px)
  - Screenshot requirements
  - Privacy policy URL
  - Age rating declaration
- Google Play:
  - Target API level requirements
  - Content rating questionnaire
  - Ads declaration
  - Data safety form

**Readiness Score**: Percentage of checklist items passed
**Fix Recommendations**: Specific actions to fix failing checklist items

## Implementation Sequence

### Phase 3A: Foundation
1. Create sync infrastructure tables (sync_jobs, sync_logs)
2. Fix Google Play service to properly fetch and store data
3. Implement basic data storage in API endpoints

### Phase 3B: Intelligence
1. Implement review intelligence (sentiment, complaints, feature requests)
2. Enhance Google Play service with intelligence features

### Phase 3C: Copilot
1. Implement checklist engines for both stores
2. Implement readiness scoring
3. Implement fix recommendations

## Database Changes Needed

### New Tables:
```sql
-- sync_jobs table
CREATE TABLE sync_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_type VARCHAR(50) NOT NULL,
    store_account_id UUID REFERENCES store_accounts(id),
    store_app_id UUID REFERENCES store_apps(id),
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    priority INTEGER DEFAULT 0,
    scheduled_for TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- sync_logs table
CREATE TABLE sync_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sync_job_id UUID REFERENCES sync_jobs(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL,
    message TEXT,
    error_details JSONB,
    data_fetched JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_sync_jobs_status ON sync_jobs(status);
CREATE INDEX idx_sync_jobs_scheduled_for ON sync_jobs(scheduled_for);
CREATE INDEX idx_sync_logs_sync_job_id ON sync_logs(sync_job_id);
```

### Existing Tables Enhancements:
No changes needed to existing tables as they already support the required fields.

## API Endpoints Changes
Modify stores.py endpoints to:
1. Create sync jobs for data fetching operations
2. Store fetched data in appropriate tables
3. Update sync logs with results

## Services to Create/Modify
1. `backend/app/services/sync_service.py` - Core sync orchestration
2. Enhance `backend/app/services/google_play_service.py` - Fix data fetching and add intelligence
3. Create `backend/app/services/checklist_service.py` - AI Submission Copilot
4. Update `backend/app/routers/stores.py` - Implement proper data storage

## Testing Approach
1. Unit tests for each service
2. Integration tests for API endpoints
3. Manual testing with real Google Play account (if available)