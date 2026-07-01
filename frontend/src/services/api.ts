// Typed client for the FounderOS backend (FastAPI). Every route here is auth-gated,
// so this module transparently authenticates via the backend's service-session
// endpoint (no login UI, no credentials handled client-side).

import { AppModel, CompetitorItem } from '../types';

const BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:8000';
const TOKEN_STORAGE_KEY = 'founderos_session_token';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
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
