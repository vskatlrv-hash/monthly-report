// Mock Data for Sales Engineering Dashboard Demo
// This provides realistic demo data for the portfolio project
// IMPORTANT: All data must be DETERMINISTIC to avoid React hydration errors

import { SalesRep, Quota, Transaction, MonthlyReportRow, getPerformanceStatus } from '@/types';

// Sales Representatives
export const salesReps: SalesRep[] = [
    { id: 'rep-001', name: 'Sarah Chen', region: 'West', role: 'AE' },
    { id: 'rep-002', name: 'Marcus Johnson', region: 'East', role: 'AE' },
    { id: 'rep-003', name: 'Emily Rodriguez', region: 'Central', role: 'AE' },
    { id: 'rep-004', name: 'David Kim', region: 'West', role: 'AE' },
    { id: 'rep-005', name: 'Jessica Taylor', region: 'East', role: 'SDR' },
    { id: 'rep-006', name: 'Michael Brown', region: 'Central', role: 'AE' },
    { id: 'rep-007', name: 'Amanda Lee', region: 'West', role: 'SDR' },
    { id: 'rep-008', name: 'Chris Martinez', region: 'East', role: 'AE' },
    { id: 'rep-009', name: 'Nicole Wang', region: 'Central', role: 'AE' },
    { id: 'rep-010', name: 'James Wilson', region: 'West', role: 'AE' },
];

// Base quotas for each rep
const baseQuotas: Record<string, number> = {
    'rep-001': 75000,
    'rep-002': 80000,
    'rep-003': 65000,
    'rep-004': 70000,
    'rep-005': 30000, // SDR, lower quota
    'rep-006': 72000,
    'rep-007': 28000, // SDR
    'rep-008': 68000,
    'rep-009': 85000,
    'rep-010': 60000,
};

// Performance variance by rep and month (deterministic - no randomness)
const performanceProfile: Record<string, number[]> = {
    'rep-001': [0.95, 1.10, 1.05, 0.88, 1.20, 1.15, 0.92, 1.08, 1.22, 0.97, 1.10, 1.25], // Strong
    'rep-002': [0.85, 0.90, 0.78, 0.92, 0.88, 0.95, 0.82, 0.89, 0.91, 0.87, 0.93, 0.96], // Consistent
    'rep-003': [0.72, 0.65, 0.58, 0.70, 0.75, 0.68, 0.62, 0.71, 0.69, 0.73, 0.67, 0.74], // Struggling
    'rep-004': [1.10, 1.05, 0.98, 1.15, 1.08, 1.12, 1.00, 1.18, 1.05, 1.10, 1.15, 1.20], // Top
    'rep-005': [0.88, 0.92, 0.95, 0.90, 0.87, 0.93, 0.91, 0.89, 0.94, 0.92, 0.88, 0.95], // SDR steady
    'rep-006': [0.75, 0.82, 0.88, 0.79, 0.85, 0.91, 0.87, 0.83, 0.90, 0.86, 0.92, 0.95], // Improving
    'rep-007': [0.95, 0.98, 1.02, 0.97, 1.05, 0.99, 1.01, 0.96, 1.03, 1.00, 0.98, 1.04], // SDR solid
    'rep-008': [0.55, 0.62, 0.48, 0.58, 0.65, 0.52, 0.60, 0.57, 0.63, 0.59, 0.54, 0.61], // At risk
    'rep-009': [1.15, 1.22, 1.18, 1.25, 1.10, 1.20, 1.28, 1.15, 1.22, 1.18, 1.25, 1.30], // Star
    'rep-010': [0.82, 0.78, 0.85, 0.80, 0.77, 0.83, 0.81, 0.79, 0.84, 0.82, 0.80, 0.86], // Average
};

// Pre-computed quotas (deterministic)
export const quotas: Quota[] = salesReps.flatMap((rep) =>
    Array.from({ length: 12 }, (_, i) => {
        const month = i + 1;
        const seasonalMultiplier = month === 12 ? 1.2 : month === 1 ? 0.9 : 1.0;
        return {
            id: `quota-${rep.id}-2025-${month}`,
            repId: rep.id,
            periodMonth: month,
            periodYear: 2025,
            targetAmount: Math.round(baseQuotas[rep.id] * seasonalMultiplier),
        };
    })
);

// Pre-computed transactions (deterministic - no Math.random())
// Each rep gets exactly 3 deals per month with fixed split ratios
export const transactions: Transaction[] = (() => {
    const txns: Transaction[] = [];
    let txnId = 1;

    // Fixed deal split ratios (sum to 1.0)
    const dealSplits = [0.35, 0.40, 0.25];
    // Fixed days per deal slot
    const dealDays = [5, 15, 25];

    salesReps.forEach((rep, repIndex) => {
        for (let month = 1; month <= 12; month++) {
            const quota = quotas.find(q => q.repId === rep.id && q.periodMonth === month);
            if (!quota) continue;

            const performanceMultiplier = performanceProfile[rep.id][month - 1];
            const totalActual = Math.round(quota.targetAmount * performanceMultiplier);

            // Create 3 deals with deterministic amounts based on rep index for variety
            dealSplits.forEach((split, dealIndex) => {
                // Use rep index to vary the split slightly for each rep
                const adjustedSplit = split + ((repIndex - 5) * 0.01 * (dealIndex - 1));
                const normalizedSplit = Math.max(0.15, Math.min(0.5, adjustedSplit));

                // Calculate deal amount (ensure they sum to totalActual on last deal)
                let dealAmount: number;
                if (dealIndex === dealSplits.length - 1) {
                    // Last deal: remainder
                    const previousSum = dealSplits.slice(0, -1).reduce((sum, s, idx) => {
                        const adjSplit = s + ((repIndex - 5) * 0.01 * (idx - 1));
                        return sum + Math.round(totalActual * Math.max(0.15, Math.min(0.5, adjSplit)));
                    }, 0);
                    dealAmount = totalActual - previousSum;
                } else {
                    dealAmount = Math.round(totalActual * normalizedSplit);
                }

                txns.push({
                    id: `txn-${txnId++}`,
                    repId: rep.id,
                    dealName: `Deal ${rep.name.split(' ')[0]}-${month.toString().padStart(2, '0')}-${dealIndex + 1}`,
                    amount: Math.max(0, dealAmount),
                    closeDate: `2025-${month.toString().padStart(2, '0')}-${dealDays[dealIndex].toString().padStart(2, '0')}`,
                    status: 'Closed Won',
                });
            });
        }
    });

    return txns;
})();

// Function to compute monthly report data from our mock data
export function computeMonthlyReportData(
    month?: number,
    year: number = 2025
): MonthlyReportRow[] {
    const reportRows: MonthlyReportRow[] = [];

    salesReps.forEach((rep) => {
        const monthsToProcess = month ? [month] : Array.from({ length: 12 }, (_, i) => i + 1);

        monthsToProcess.forEach((m) => {
            const quota = quotas.find(
                q => q.repId === rep.id && q.periodMonth === m && q.periodYear === year
            );

            const repTransactions = transactions.filter(
                t => t.repId === rep.id &&
                    t.status === 'Closed Won' &&
                    new Date(t.closeDate).getMonth() + 1 === m &&
                    new Date(t.closeDate).getFullYear() === year
            );

            const actual = repTransactions.reduce((sum, t) => sum + t.amount, 0);
            const target = quota?.targetAmount || 0;
            const achievementRate = target > 0 ? (actual / target) * 100 : 0;
            const remaining = Math.max(0, target - actual);

            reportRows.push({
                repId: rep.id,
                repName: rep.name,
                region: rep.region,
                periodMonth: m,
                periodYear: year,
                quota: target,
                actual,
                achievementRate,
                remaining,
                status: getPerformanceStatus(achievementRate, m, year),
            });
        });
    });

    return reportRows;
}

// Function to compute annual aggregated data
export function computeAnnualReportData(year: number = 2025) {
    const reportRows: MonthlyReportRow[] = computeMonthlyReportData(undefined, year);

    // Group by rep and aggregate
    const aggregated = salesReps.map((rep) => {
        const repRows = reportRows.filter(r => r.repId === rep.id);
        const totalQuota = repRows.reduce((sum, r) => sum + r.quota, 0);
        const totalActual = repRows.reduce((sum, r) => sum + r.actual, 0);
        const achievementRate = totalQuota > 0 ? (totalActual / totalQuota) * 100 : 0;

        return {
            repId: rep.id,
            repName: rep.name,
            region: rep.region,
            periodYear: year,
            totalQuota,
            totalActual,
            achievementRate,
            remaining: Math.max(0, totalQuota - totalActual),
            status: getPerformanceStatus(achievementRate) as MonthlyReportRow['status'],
        };
    });

    return aggregated;
}
