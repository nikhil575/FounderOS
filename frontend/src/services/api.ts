// Typed client for the FounderOS backend (FastAPI). Every route here is auth-gated,
// so this module transparently authenticates via the backend's service-session
// endpoint (no login UI, no credentials handled client-side).

import { AppModel, CompetitorItem } from '../types';

const BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://127.0.0.1:8124';
const TOKEN_STORAGE_KEY = 'founderos_session_token';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Turns a raw fetch/API error into plain language for display, while keeping
// the original technical detail available if it isn't one of the known cases.
export function getFriendlyErrorMessage(err: unknown): string {
  if (err instanceof TypeError && /fetch/i.test(err.message)) {
    return "We couldn't reach the server. Check your connection and try again.";
  }
  if (err instanceof ApiError) {
    if (err.status === 401) return 'Your session expired. Refreshing the page should fix this.';
    if (err.status >= 500) return "Something went wrong on our end. Please try again in a moment.";
    if (/no active store accounts/i.test(err.message)) {
      return "This app isn't connected to a live App Store or Google Play account yet, so there's nothing to analyze.";
    }
  }
  return err instanceof Error ? err.message : 'Something went wrong. Please try again.';
}

async function extractErrorMessage(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body?.detail === 'string') return body.detail;
    if (Array.isArray(body?.detail)) return body.detail.map((d: any) => d.msg).join('; ');
    return JSON.stringify(body);
  } catch {
    return res.statusText || `Request failed with status ${res.status}`;
  }
}

let cachedToken: string | null = localStorage.getItem(TOKEN_STORAGE_KEY);
let loginPromise: Promise<string> | null = null;

async function login(): Promise<string> {
  const res = await fetch(`${BASE_URL}/auth/session`, { method: 'POST' });

  if (!res.ok) {
    throw new ApiError(res.status, await extractErrorMessage(res));
  }

  const data = await res.json();
  cachedToken = data.access_token;
  localStorage.setItem(TOKEN_STORAGE_KEY, cachedToken!);
  return cachedToken!;
}

async function getToken(forceRefresh = false): Promise<string> {
  if (cachedToken && !forceRefresh) return cachedToken;
  if (!loginPromise) {
    loginPromise = login().finally(() => {
      loginPromise = null;
    });
  }
  return loginPromise;
}

async function request<T>(path: string, options: RequestInit = {}, isRetry = false): Promise<T> {
  const token = await getToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });

  if (res.status === 401 && !isRetry) {
    cachedToken = null;
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    return request<T>(path, options, true);
  }

  if (!res.ok) {
    throw new ApiError(res.status, await extractErrorMessage(res));
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

// ---- Apps ----

export type AppStatus = 'draft' | 'live' | 'rejected' | 'removed';

export interface AppRead {
  id: string;
  user_id: string;
  name: string;
  status: AppStatus;
  created_at: string;
  updated_at: string;
}

export function listApps(search?: string): Promise<AppRead[]> {
  const qs = search ? `?search=${encodeURIComponent(search)}` : '';
  return request(`/api/v1/apps/${qs}`);
}

export function createApp(name: string): Promise<AppRead> {
  return request('/api/v1/apps/', { method: 'POST', body: JSON.stringify({ name }) });
}

export function updateApp(id: string, patch: Partial<Pick<AppRead, 'name' | 'status'>>): Promise<AppRead> {
  return request(`/api/v1/apps/${id}`, { method: 'PUT', body: JSON.stringify(patch) });
}

export function deleteApp(id: string): Promise<void> {
  return request(`/api/v1/apps/${id}`, { method: 'DELETE' });
}

// ---- Competitors ----

export interface CompetitorRead {
  id: string;
  app_id: string;
  user_id: string;
  competitor_name: string;
  competitor_bundle_id_ios: string | null;
  competitor_package_name_android: string | null;
  primary_category_ios: string | null;
  primary_category_android: string | null;
  latest_data: string | null;
  created_at: string;
  updated_at: string;
}

export function listCompetitors(appId: string): Promise<CompetitorRead[]> {
  return request(`/api/v1/competitors/?app_id=${encodeURIComponent(appId)}`);
}

export function createCompetitor(payload: {
  app_id: string;
  competitor_name: string;
  competitor_bundle_id_ios?: string;
  competitor_package_name_android?: string;
  primary_category_ios?: string;
  primary_category_android?: string;
}): Promise<CompetitorRead> {
  return request('/api/v1/competitors/', { method: 'POST', body: JSON.stringify(payload) });
}

export function deleteCompetitor(id: string): Promise<void> {
  return request(`/api/v1/competitors/${id}`, { method: 'DELETE' });
}

export function snapshotCompetitor(id: string): Promise<{ message: string; snapshot_id: string; fetched_at: string | null }> {
  return request(`/api/v1/competitors/${id}/snapshot`, { method: 'POST' });
}

// ---- Launch Readiness ----

export interface AppData {
  app_name: string;
  package_name?: string;
  version?: string;
  description?: string;
  permissions?: string[];
  privacy_policy_url?: string;
  screenshots_count?: number;
  category?: string;
}

export interface LaunchReadinessResponse {
  launch_score: number;
  issues_found: string[];
  recommendations: string[];
  compliance_risks: string[];
  optimization_opportunities: string[];
  error?: string | null;
  app_id: string;
  analysis_id: string;
}

export function analyzeLaunchReadiness(appData: AppData): Promise<LaunchReadinessResponse> {
  return request('/api/v1/launch-readiness/analyze', { method: 'POST', body: JSON.stringify(appData) });
}

// ---- Store Assets (Action Engine) ----

export interface StoreAssetsResponse {
  app_store: Record<string, any>;
  google_play: Record<string, any>;
  reasoning: string[];
}

export function getStoreAssets(appId: string): Promise<StoreAssetsResponse> {
  return request(`/api/v1/action-engine/store-assets?app_id=${encodeURIComponent(appId)}`, { method: 'POST' });
}

// ---- Review Intelligence ----

export interface ReviewIntelligenceRead {
  id: string;
  app_id: string;
  user_id: string;
  top_complaints: string | null;
  top_requested_features: string | null;
  positive_themes: string | null;
  sentiment_summary: string | null;
  raw_analysis: string | null;
  created_at: string;
  updated_at: string;
}

export function analyzeReviews(appId: string): Promise<{ message: string; review_intelligence_id: string; analyzed_at: string }> {
  return request(`/api/v1/reviews/analyze/${encodeURIComponent(appId)}`, { method: 'POST' });
}

export function getReviewIntelligence(appId: string): Promise<ReviewIntelligenceRead> {
  return request(`/api/v1/reviews/intelligence/${encodeURIComponent(appId)}`);
}

function safeParseJsonArray(text: string | null): string[] {
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function parseReviewIntelligence(intel: ReviewIntelligenceRead) {
  return {
    topComplaints: safeParseJsonArray(intel.top_complaints),
    topRequestedFeatures: safeParseJsonArray(intel.top_requested_features),
    positiveThemes: safeParseJsonArray(intel.positive_themes),
  };
}

// ---- Mission Control data sources ----
// Typed clients for the workspace / brief / execution / workflow APIs the
// Mission Control dashboard consumes. All shapes mirror backend schemas.

export interface GrowthScoreRead {
  id: string;
  app_id: string;
  launch_score: number | null;
  visibility_score: number | null;
  conversion_score: number | null;
  metadata_score: number | null;
  reviews_score: number | null;
  competition_score: number | null;
  overall_score: number;
  ai_summary: string | null;
  recorded_at: string | null;
}

export interface ActionPlanRead {
  id: string;
  app_id: string;
  title: string;
  description: string | null;
  category: string | null;
  priority: string;
  estimated_impact: string | null;
  effort: string | null;
  status: 'pending' | 'in_progress' | 'completed' | 'dismissed';
  ai_reasoning: string | null;
  generated_from: string | null;
  completed_at: string | null;
  created_at: string | null;
}

export interface AIMemoryRead {
  id: string;
  app_id: string;
  app_summary: string | null;
  target_audience: string | null;
  category: string | null;
  positioning: string | null;
  tone_of_voice: string | null;
  competitors_summary: string | null;
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  risks: string[];
  current_growth_stage: string | null;
  confidence_score: number;
  last_updated: string | null;
  created_at: string | null;
}

export interface WorkspaceResponse {
  app_id: string;
  memory: AIMemoryRead | null;
  growth_score: GrowthScoreRead | null;
  open_tasks: ActionPlanRead[];
  completed_tasks: ActionPlanRead[];
  history_summary: {
    total_analyses: number;
    total_actions: number;
    completed_actions: number;
    dismissed_actions: number;
    score_snapshots: number;
    first_analysis_at: string | null;
    last_analysis_at: string | null;
  };
}

export interface GrowthHistoryResponse {
  app_id: string;
  scores: GrowthScoreRead[];
  trend: 'improving' | 'declining' | 'stable' | 'insufficient_data' | null;
}

export interface DailyBriefResponse {
  id: string;
  app_id: string;
  headline: string;
  status: string; // Healthy | Needs Attention | Critical
  executive_summary: {
    what_happened: string;
    what_changed: string;
    do_first: string;
    why_it_matters: string;
    if_ignored: string;
  };
  highest_priority: Record<string, any> | null;
  top_priorities: Record<string, any>[];
  quick_wins: Record<string, any>[];
  watchlist: Record<string, any>[];
  estimated_growth: string | null;
  recommended_focus: string | null;
  score: { overall: number | null; delta: number | null };
  recent_activity: {
    analyses_last_7_days: number;
    events_last_7_days: number;
    open_action_plans: number;
  };
  cached: boolean;
  generated_at: string | null;
  expires_at: string | null;
}

export interface ExecutionTaskRead {
  id: string;
  app_id: string;
  execution_type: string;
  priority: number;
  status: 'pending' | 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled';
  created_at: string | null;
  started_at: string | null;
  finished_at: string | null;
  retry_count: number;
  max_retries: number;
  failure_reason: string | null;
  duration_ms: number | null;
  generated_by: string;
  template_version: number;
  input_context: Record<string, any>;
  metadata: Record<string, any>;
}

export interface ExecutionTaskDetail extends ExecutionTaskRead {
  results: {
    attempt: number;
    succeeded: boolean;
    output: Record<string, any> | null;
    raw_output: string | null;
    error: string | null;
    engine: string;
    model_used: string | null;
    duration_ms: number | null;
    created_at: string | null;
  }[];
}

export interface ExecutionTypeInfo {
  execution_type: string;
  variables: Record<string, string>;
  required_variables: string[];
  expected_schema: Record<string, any>;
  model_preference: string | null;
  template_version: number;
  template_source: 'registry' | 'database';
}

export function listExecutionTypes(): Promise<ExecutionTypeInfo[]> {
  return request('/api/v1/executions/types');
}

export interface ExecutionCandidate {
  execution_type: string;
  suggested_priority: number;
  source_priority_rank: number;
  reason: string;
}

export interface WorkflowStepRead {
  id: string;
  step_index: number;
  name: string;
  node_type: string;
  status: 'pending' | 'running' | 'succeeded' | 'failed' | 'skipped' | 'waiting';
  execution_task_id: string | null;
  started_at: string | null;
  completed_at: string | null;
  error: string | null;
}

export interface WorkflowInstanceRead {
  id: string;
  app_id: string;
  workflow_type: string;
  status: string;
  decision_note: string | null;
  failure_reason: string | null;
  created_at: string | null;
  started_at: string | null;
  finished_at: string | null;
}

export interface WorkflowInstanceDetail extends WorkflowInstanceRead {
  steps: WorkflowStepRead[];
}

export function getDailyBrief(appId: string): Promise<DailyBriefResponse> {
  return request(`/api/v1/apps/${encodeURIComponent(appId)}/daily-brief`);
}

export function getWorkspace(appId: string): Promise<WorkspaceResponse> {
  return request(`/api/v1/apps/${encodeURIComponent(appId)}/workspace`);
}

export function getGrowthHistory(appId: string): Promise<GrowthHistoryResponse> {
  return request(`/api/v1/apps/${encodeURIComponent(appId)}/growth-history`);
}

export function listExecutions(appId: string, limit = 50): Promise<ExecutionTaskRead[]> {
  return request(`/api/v1/apps/${encodeURIComponent(appId)}/executions?limit=${limit}`);
}

export function getExecutionTask(taskId: string): Promise<ExecutionTaskDetail> {
  return request(`/api/v1/executions/${encodeURIComponent(taskId)}`);
}

export function getExecutionCandidates(appId: string): Promise<ExecutionCandidate[]> {
  return request(`/api/v1/apps/${encodeURIComponent(appId)}/execution-candidates`);
}

export function createExecution(
  appId: string,
  executionType: string,
  inputContext: Record<string, any> = {}
): Promise<ExecutionTaskRead> {
  return request(`/api/v1/apps/${encodeURIComponent(appId)}/executions`, {
    method: 'POST',
    body: JSON.stringify({ execution_type: executionType, input_context: inputContext }),
  });
}

export function runExecution(taskId: string): Promise<ExecutionTaskDetail> {
  return request(`/api/v1/executions/${encodeURIComponent(taskId)}/run`, { method: 'POST' });
}

export function listWorkflows(appId: string, limit = 20): Promise<WorkflowInstanceRead[]> {
  return request(`/api/v1/apps/${encodeURIComponent(appId)}/workflows?limit=${limit}`);
}

export function getWorkflow(instanceId: string): Promise<WorkflowInstanceDetail> {
  return request(`/api/v1/workflows/${encodeURIComponent(instanceId)}`);
}

export interface WorkflowHistoryEvent {
  id: string;
  instance_id: string;
  event: string;
  detail: Record<string, any>;
  created_at: string | null;
}

export function getWorkflowHistory(instanceId: string): Promise<WorkflowHistoryEvent[]> {
  return request(`/api/v1/workflows/${encodeURIComponent(instanceId)}/history`);
}

export function approveWorkflow(instanceId: string, note?: string): Promise<WorkflowInstanceRead> {
  return request(`/api/v1/workflows/${encodeURIComponent(instanceId)}/approve`, {
    method: 'POST',
    body: JSON.stringify({ note: note ?? null }),
  });
}

export function rejectWorkflow(instanceId: string, note?: string): Promise<WorkflowInstanceRead> {
  return request(`/api/v1/workflows/${encodeURIComponent(instanceId)}/reject`, {
    method: 'POST',
    body: JSON.stringify({ note: note ?? null }),
  });
}

export function createWorkflow(
  appId: string,
  workflowType: string,
  inputs: Record<string, any> = {}
): Promise<WorkflowInstanceDetail> {
  return request(`/api/v1/apps/${encodeURIComponent(appId)}/workflows`, {
    method: 'POST',
    body: JSON.stringify({ workflow_type: workflowType, inputs }),
  });
}

export interface ExecutionLogRead {
  id: string;
  task_id: string;
  level: string;
  event: string;
  detail: Record<string, any>;
  created_at: string | null;
}

export function getExecutionLogs(taskId: string): Promise<ExecutionLogRead[]> {
  return request(`/api/v1/executions/${encodeURIComponent(taskId)}/logs`);
}

// Full instance detail including context/approval_package (the backend sends
// these on the detail route; the lighter WorkflowInstanceDetail type above
// predates the Approval Center and omits them).
export interface WorkflowInstanceFull extends WorkflowInstanceDetail {
  context: Record<string, any>;
  approval_package: Record<string, any> | null;
  decided_at: string | null;
  template_version: number;
}

export function getWorkflowFull(instanceId: string): Promise<WorkflowInstanceFull> {
  return request(`/api/v1/workflows/${encodeURIComponent(instanceId)}`);
}

// Stale-while-revalidate cache for Mission Control sections: returns the
// cached copy (if any) via onStale immediately, then resolves with fresh
// data and updates the cache. Same pattern as the apps-list cache above.
export async function swrSection<T>(
  key: string,
  fetcher: () => Promise<T>,
  onStale?: (cached: T) => void
): Promise<T> {
  const storageKey = `founderos_mc_${key}`;
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw && onStale) onStale(JSON.parse(raw));
  } catch {
    // cache is best-effort
  }
  const fresh = await fetcher();
  try {
    localStorage.setItem(storageKey, JSON.stringify(fresh));
  } catch {
    // cache is best-effort
  }
  return fresh;
}

// ---- Local cache (stale-while-revalidate) ----
// The dashboard renders instantly from these cached copies while fresh data is
// fetched silently in the background. localStorage failures (private mode,
// quota) must never break the app, so every accessor swallows them.

const APPS_CACHE_KEY = 'founderos_apps_cache';
const SELECTED_APP_KEY = 'founderos_selected_app_id';
const USER_PROFILE_KEY = 'founderos_user_profile';

export function loadCachedApps(): AppRead[] | null {
  try {
    const raw = localStorage.getItem(APPS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCachedApps(apps: AppRead[]): void {
  try {
    localStorage.setItem(APPS_CACHE_KEY, JSON.stringify(apps));
  } catch {
    // Cache is best-effort only.
  }
}

export function loadSelectedAppId(): string | null {
  try {
    return localStorage.getItem(SELECTED_APP_KEY);
  } catch {
    return null;
  }
}

export function saveSelectedAppId(id: string | null): void {
  try {
    if (id) localStorage.setItem(SELECTED_APP_KEY, id);
    else localStorage.removeItem(SELECTED_APP_KEY);
  } catch {
    // Cache is best-effort only.
  }
}

export interface CachedUserProfile {
  name: string;
  email: string;
}

export function loadCachedUserProfile(): CachedUserProfile | null {
  try {
    const raw = localStorage.getItem(USER_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return typeof parsed?.name === 'string' && typeof parsed?.email === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCachedUserProfile(profile: CachedUserProfile): void {
  try {
    localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Cache is best-effort only.
  }
}

// ---- Shared model mappers ----
// The backend App/Competitor tables only store a handful of fields; these map
// real backend records into the richer frontend view-models with neutral
// placeholders for fields that have no backend equivalent yet.

export function appReadToModel(appRead: AppRead): AppModel {
  return {
    id: appRead.id,
    name: appRead.name,
    subtitle: '',
    description: '',
    category: 'Uncategorized',
    platform: 'Both',
    rating: 0,
    reviewsCount: '0',
    downloads: '0',
    downloadsTrend: 0,
    revenue: '$0',
    revenueTrend: 0,
    avgRatingTrend: 0,
    conversionRate: '0%',
    conversionRateTrend: 0,
    iconBg: 'bg-gradient-to-br from-slate-400 to-slate-600',
    iconName: 'apps',
    keywords: [],
    screenshots: []
  };
}

export function competitorReadToItem(c: CompetitorRead): CompetitorItem {
  return {
    id: c.id,
    name: c.competitor_name,
    category: c.primary_category_ios || c.primary_category_android || 'Uncategorized',
    rating: 0,
    reviewsCount: '0',
    version: '—',
    lastUpdated: '—',
    releaseNotes: '',
    descriptionChanges: '',
    screenshotUpdates: '',
    latestSnapshotDate: new Date(c.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    estReach: '—',
    iconBg: 'bg-slate-200/40',
    iconSymbol: 'apps'
  };
}
