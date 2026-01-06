// Domain Types for Sales Engineering Dashboard

export interface SalesRep {
  id: string;
  name: string;
  region: string;
  role: 'AE' | 'SDR' | 'Manager';
}

export interface Quota {
  id: string;
  repId: string;
  periodMonth: number; // 1-12
  periodYear: number;
  targetAmount: number;
}

export interface Transaction {
  id: string;
  repId: string;
  dealName: string;
  amount: number;
  closeDate: string; // ISO date string
  status: 'Closed Won' | 'Pipeline' | 'Lost';
}

// Aggregated report row for display
export interface MonthlyReportRow {
  repId: string;
  repName: string;
  region: string;
  periodMonth: number;
  periodYear: number;
  quota: number;
  actual: number;
  // Calculated fields
  achievementRate: number; // (actual / quota) * 100
  remaining: number; // Math.max(0, quota - actual)
  status: 'Overachiever' | 'On Track' | 'At Risk' | 'Behind';
}

export interface AnnualReportRow {
  repId: string;
  repName: string;
  region: string;
  periodYear: number;
  totalQuota: number;
  totalActual: number;
  achievementRate: number;
  remaining: number;
  status: 'Overachiever' | 'On Track' | 'At Risk' | 'Behind';
}

export type ViewMode = 'monthly' | 'annual';

// Get the number of days in a month
function getDaysInMonth(month: number, year: number): number {
  return new Date(year, month, 0).getDate();
}

// Get current day of month (1-31)
function getCurrentDayOfMonth(): number {
  return new Date().getDate();
}

// Calculate time progress percentage for a given month
export function getTimeProgress(month: number, year: number): number {
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth() + 1;
  const currentYear = currentDate.getFullYear();

  // If viewing a past month, time progress is 100%
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return 100;
  }

  // If viewing a future month, time progress is 0%
  if (year > currentYear || (year === currentYear && month > currentMonth)) {
    return 0;
  }

  // Current month - calculate based on days elapsed
  const totalDays = getDaysInMonth(month, year);
  const daysElapsed = getCurrentDayOfMonth();
  return (daysElapsed / totalDays) * 100;
}

/**
 * Time-Adjusted Status Logic
 * 
 * Time Progress (%) = Days Elapsed ÷ Total Days
 * Expected Achievement (%) = Time Progress (%)
 * 
 * Status Rules:
 * - Overachiever: Achievement ≥ 100%
 * - On Track: Achievement ≥ (Time Progress − 5 percentage points)
 * - At Risk: Achievement ≥ (Time Progress − 15 percentage points)
 * - Behind: Achievement < (Time Progress − 15 percentage points)
 */
export function getPerformanceStatus(
  achievementRate: number,
  month?: number,
  year?: number
): MonthlyReportRow['status'] {
  // If already at or above 100%, they're an overachiever
  if (achievementRate >= 100) return 'Overachiever';

  // If month/year not provided, use simple thresholds (for annual view or uploaded data)
  if (!month || !year) {
    if (achievementRate >= 80) return 'On Track';
    if (achievementRate >= 50) return 'At Risk';
    return 'Behind';
  }

  // Calculate time-adjusted expected achievement
  const timeProgress = getTimeProgress(month, year);

  // Apply buffer thresholds
  const onTrackThreshold = timeProgress - 5;
  const atRiskThreshold = timeProgress - 15;

  if (achievementRate >= onTrackThreshold) return 'On Track';
  if (achievementRate >= atRiskThreshold) return 'At Risk';
  return 'Behind';
}

// Legacy simple status function for backward compatibility
export function getSimplePerformanceStatus(achievementRate: number): MonthlyReportRow['status'] {
  if (achievementRate >= 100) return 'Overachiever';
  if (achievementRate >= 80) return 'On Track';
  if (achievementRate >= 50) return 'At Risk';
  return 'Behind';
}

// Calculate annual quota from monthly quota
export function calculateAnnualQuota(monthlyQuota: number): number {
  return monthlyQuota * 12;
}
