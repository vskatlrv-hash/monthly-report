'use server';

import { createClient } from '@/lib/supabase/server';
import { MonthlyReportRow, getPerformanceStatus } from '@/types';
import { revalidatePath } from 'next/cache';

// Check if Supabase is configured
export async function isSupabaseConfigured(): Promise<boolean> {
    return !!(
        process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
        !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('your-project-url')
    );
}

// Fetch monthly performance data from Supabase
export async function fetchMonthlyPerformance(
    year: number = 2025,
    repId?: string
): Promise<MonthlyReportRow[]> {
    const supabase = await createClient();

    // Build query
    let query = supabase
        .from('monthly_performance')
        .select('*')
        .eq('period_year', year);

    // Filter by rep if specified
    if (repId) {
        query = query.eq('rep_id', repId);
    }

    const { data, error } = await query.order('rep_name').order('period_month');

    if (error) {
        console.error('Supabase fetch error:', error);
        throw new Error(error.message);
    }

    // Transform to MonthlyReportRow format
    return (data || []).map(row => ({
        repId: row.rep_id,
        repName: row.rep_name,
        region: row.region,
        periodMonth: row.period_month,
        periodYear: row.period_year,
        quota: Number(row.quota),
        actual: Number(row.actual),
        achievementRate: Number(row.achievement_rate),
        remaining: Math.max(0, Number(row.quota) - Number(row.actual)),
        status: getPerformanceStatus(Number(row.achievement_rate), row.period_month, row.period_year),
    }));
}

// Update quota in Supabase
export async function updateQuota(
    repId: string,
    month: number,
    year: number,
    newAmount: number
): Promise<{ success: boolean; error?: string }> {
    const supabase = await createClient();

    const { error } = await supabase
        .from('quotas')
        .update({
            target_amount: newAmount,
            updated_at: new Date().toISOString(),
        })
        .eq('rep_id', repId)
        .eq('period_month', month)
        .eq('period_year', year);

    if (error) {
        console.error('Quota update error:', error);
        return { success: false, error: error.message };
    }

    revalidatePath('/dashboard');
    return { success: true };
}

// Add a new transaction (deal)
export async function addTransaction(
    repId: string,
    dealName: string,
    amount: number,
    closeDate: string,
    status: 'Closed Won' | 'Pipeline' | 'Lost' = 'Closed Won'
): Promise<{ success: boolean; error?: string }> {
    const supabase = await createClient();

    const { error } = await supabase
        .from('transactions')
        .insert({
            rep_id: repId,
            deal_name: dealName,
            amount,
            close_date: closeDate,
            status,
        });

    if (error) {
        console.error('Transaction insert error:', error);
        return { success: false, error: error.message };
    }

    revalidatePath('/dashboard');
    return { success: true };
}

// Get sales reps list
export async function getSalesReps(): Promise<{ id: string; name: string; region: string; role: string }[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('sales_reps')
        .select('id, name, region, role')
        .order('name');

    if (error) {
        console.error('Sales reps fetch error:', error);
        throw new Error(error.message);
    }

    return data || [];
}

// Audit log entry type
export interface AuditLogEntry {
    id: string;
    table_name: string;
    record_id: string;
    action: 'INSERT' | 'UPDATE' | 'DELETE';
    changed_by: string | null;
    old_values: Record<string, unknown> | null;
    new_values: Record<string, unknown> | null;
    changed_at: string;
}

// Fetch audit logs
export async function fetchAuditLogs(limit: number = 50): Promise<AuditLogEntry[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('changed_at', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Audit logs fetch error:', error);
        return []; // Return empty array instead of throwing
    }

    return data || [];
}
