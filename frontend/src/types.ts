export type TabType =
  | 'mission'
  | 'approval'
  | 'execution'
  | 'overview'
  | 'apps'
  | 'launch'
  | 'competitors'
  | 'aso'
  | 'reviews'
  | 'keywords'
  | 'games'
  | 'alerts'
  | 'reports'
  | 'settings'
  | 'actions';

export interface AppModel {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  category: string;
  platform: 'iOS' | 'Android' | 'Both';
  rating: number;
  reviewsCount: string;
  downloads: string;
  downloadsTrend: number;
  revenue: string;
  revenueTrend: number;
  avgRatingTrend: number;
  conversionRate: string;
  conversionRateTrend: number;
  iconBg: string;
  iconName: string;
  keywords: string[];
  screenshots: string[];
}

export interface CompetitorItem {
  id: string;
  name: string;
  category: string;
  rating: number;
  reviewsCount: string;
  version: string;
  lastUpdated: string;
  releaseNotes: string;
  descriptionChanges: string;
  screenshotUpdates: string;
  latestSnapshotDate: string;
  estReach: string;
  iconBg: string;
  iconSymbol: string;
}

export interface KeywordItem {
  word: string;
  difficulty: number; // 0-100
  volume: number; // 0-100
  rank: number;
  trend: 'up' | 'down' | 'steady';
}

export interface AlertMessage {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'critical' | 'alert' | 'info';
  read: boolean;
}

/**
 * Resolves a raw numeric string/value into a standard premium estimate range.
 * Never implies exact counts, and aligns with credible store signal tiers.
 */
export function getEstimatedRange(val: string | number | undefined): string {
  if (val === undefined || val === null) return '100K+';
  const str = String(val).toUpperCase().trim();
  if (str === '0' || str === '0K' || str === '0') return '0+';
  
  // Extract number and unit
  const numPart = parseFloat(str.replace(/[^\d.]/g, ''));
  if (isNaN(numPart)) return '100K+';

  if (str.includes('M')) {
    if (numPart >= 100) return '100M+';
    if (numPart >= 50) return '50M+';
    if (numPart >= 10) return '10M+';
    if (numPart >= 5) return '5M+';
    return '1M+';
  }

  // If K is present, or value is small
  const isK = str.includes('K') || (numPart > 0 && numPart < 1000);
  const actualValue = isK ? numPart * 1000 : numPart;

  if (actualValue >= 100000000) return '100M+';
  if (actualValue >= 50000000) return '50M+';
  if (actualValue >= 10000000) return '10M+';
  if (actualValue >= 500000) return '100K+'; // round up/down to clean ranges requested by user: 100K+, 1M+, 10M+
  if (actualValue >= 100000) return '100K+';
  if (actualValue >= 50000) return '50K+';
  if (actualValue >= 10000) return '10K+';
  if (actualValue >= 5000) return '5K+';
  return '1K+';
}

