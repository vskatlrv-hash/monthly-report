// Supabase Database Types
// These types match the SQL schema in supabase/schema.sql

export interface Database {
    public: {
        Tables: {
            sales_reps: {
                Row: {
                    id: string;
                    name: string;
                    region: string;
                    role: 'AE' | 'SDR' | 'Manager';
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    name: string;
                    region: string;
                    role?: 'AE' | 'SDR' | 'Manager';
                    created_at?: string;
                };
                Update: {
                    id?: string;
                    name?: string;
                    region?: string;
                    role?: 'AE' | 'SDR' | 'Manager';
                    created_at?: string;
                };
            };
            quotas: {
                Row: {
                    id: string;
                    rep_id: string;
                    period_month: number;
                    period_year: number;
                    target_amount: number;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    rep_id: string;
                    period_month: number;
                    period_year: number;
                    target_amount: number;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    rep_id?: string;
                    period_month?: number;
                    period_year?: number;
                    target_amount?: number;
                    created_at?: string;
                    updated_at?: string;
                };
            };
            transactions: {
                Row: {
                    id: string;
                    rep_id: string;
                    deal_name: string;
                    amount: number;
                    close_date: string;
                    status: 'Closed Won' | 'Pipeline' | 'Lost';
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    rep_id: string;
                    deal_name: string;
                    amount: number;
                    close_date: string;
                    status?: 'Closed Won' | 'Pipeline' | 'Lost';
                    created_at?: string;
                };
                Update: {
                    id?: string;
                    rep_id?: string;
                    deal_name?: string;
                    amount?: number;
                    close_date?: string;
                    status?: 'Closed Won' | 'Pipeline' | 'Lost';
                    created_at?: string;
                };
            };
        };
        Views: {
            monthly_performance: {
                Row: {
                    rep_id: string;
                    rep_name: string;
                    region: string;
                    role: string;
                    period_month: number;
                    period_year: number;
                    quota: number;
                    actual: number;
                    achievement_rate: number;
                };
            };
        };
    };
}
