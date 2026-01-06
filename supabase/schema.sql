-- Supabase SQL Schema for Sales Engineering Dashboard
-- Run this in Supabase SQL Editor (Dashboard > SQL Editor > New Query)

-- ============================================
-- 1. Drop existing tables/views for clean slate
-- ============================================

DROP VIEW IF EXISTS monthly_performance;
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS quotas;
DROP TABLE IF EXISTS sales_reps;

-- ============================================
-- 2. Create Tables
-- ============================================

-- Sales Representatives
CREATE TABLE sales_reps (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  region TEXT NOT NULL,
  role TEXT CHECK (role IN ('AE', 'SDR', 'Manager')) DEFAULT 'AE',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Monthly Quotas
CREATE TABLE quotas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rep_id TEXT REFERENCES sales_reps(id) ON DELETE CASCADE,
  period_month INTEGER CHECK (period_month BETWEEN 1 AND 12),
  period_year INTEGER NOT NULL,
  target_amount DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(rep_id, period_month, period_year)
);

-- Sales Transactions
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rep_id TEXT REFERENCES sales_reps(id) ON DELETE CASCADE,
  deal_name TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  close_date DATE NOT NULL,
  status TEXT CHECK (status IN ('Closed Won', 'Pipeline', 'Lost')) DEFAULT 'Pipeline',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- 3. Enable Row Level Security (RLS)
-- ============================================

ALTER TABLE sales_reps ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotas ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Allow public read access for the demo (no auth)
CREATE POLICY "Allow public read" ON sales_reps FOR SELECT USING (true);
CREATE POLICY "Allow public read" ON quotas FOR SELECT USING (true);
CREATE POLICY "Allow public read" ON transactions FOR SELECT USING (true);

-- Allow public write for demo
CREATE POLICY "Allow public insert" ON quotas FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON quotas FOR UPDATE USING (true);
CREATE POLICY "Allow public insert" ON transactions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON transactions FOR UPDATE USING (true);

-- ============================================
-- 4. Create Indexes
-- ============================================

CREATE INDEX idx_quotas_rep_period ON quotas(rep_id, period_year, period_month);
CREATE INDEX idx_transactions_rep_date ON transactions(rep_id, close_date);
CREATE INDEX idx_transactions_status ON transactions(status);

-- ============================================
-- 5. Seed Demo Data - Sales Reps
-- ============================================

INSERT INTO sales_reps (id, name, region, role) VALUES
  ('rep-001', 'Sarah Chen', 'West', 'AE'),
  ('rep-002', 'Marcus Johnson', 'East', 'AE'),
  ('rep-003', 'Emily Rodriguez', 'Central', 'AE'),
  ('rep-004', 'David Kim', 'West', 'AE'),
  ('rep-005', 'Jessica Taylor', 'East', 'SDR'),
  ('rep-006', 'Michael Brown', 'Central', 'AE'),
  ('rep-007', 'Amanda Lee', 'West', 'SDR'),
  ('rep-008', 'Chris Martinez', 'East', 'AE'),
  ('rep-009', 'Nicole Wang', 'Central', 'AE'),
  ('rep-010', 'James Wilson', 'West', 'AE');

-- ============================================
-- 6. Seed Demo Data - Quotas (All 12 months)
-- ============================================

-- Base quotas per rep
INSERT INTO quotas (rep_id, period_month, period_year, target_amount)
SELECT 
  r.id,
  m.month_num,
  2025,
  CASE 
    WHEN r.role = 'SDR' THEN 27000
    WHEN r.id = 'rep-001' THEN 67500
    WHEN r.id = 'rep-002' THEN 72000
    WHEN r.id = 'rep-003' THEN 62000
    WHEN r.id = 'rep-004' THEN 70000
    WHEN r.id = 'rep-006' THEN 68000
    WHEN r.id = 'rep-008' THEN 65000
    WHEN r.id = 'rep-009' THEN 80000
    WHEN r.id = 'rep-010' THEN 58000
    ELSE 60000
  END
FROM sales_reps r
CROSS JOIN (
  SELECT generate_series(1, 12) AS month_num
) m;

-- ============================================
-- 7. Seed Demo Data - Sample Transactions
-- ============================================

-- January transactions
INSERT INTO transactions (rep_id, deal_name, amount, close_date, status) VALUES
  ('rep-001', 'Acme Corp Q1', 35000, '2025-01-10', 'Closed Won'),
  ('rep-001', 'TechStart Inc', 29125, '2025-01-22', 'Closed Won'),
  ('rep-002', 'Global Systems', 42000, '2025-01-15', 'Closed Won'),
  ('rep-002', 'DataFlow Ltd', 19200, '2025-01-28', 'Closed Won'),
  ('rep-003', 'SmallBiz Pro', 28000, '2025-01-12', 'Closed Won'),
  ('rep-003', 'LocalShop Inc', 16680, '2025-01-25', 'Closed Won'),
  ('rep-004', 'Enterprise Co', 52000, '2025-01-08', 'Closed Won'),
  ('rep-004', 'BigData Inc', 25000, '2025-01-18', 'Closed Won'),
  ('rep-005', 'StartupXYZ', 15000, '2025-01-14', 'Closed Won'),
  ('rep-005', 'NewVenture', 8640, '2025-01-26', 'Closed Won'),
  ('rep-006', 'MidMarket Co', 32000, '2025-01-11', 'Closed Won'),
  ('rep-006', 'GrowthTech', 19000, '2025-01-23', 'Closed Won'),
  ('rep-007', 'QuickStart', 18000, '2025-01-09', 'Closed Won'),
  ('rep-007', 'FastTrack Inc', 7560, '2025-01-27', 'Closed Won'),
  ('rep-008', 'LegacySys', 22000, '2025-01-16', 'Closed Won'),
  ('rep-008', 'OldSchool Co', 15860, '2025-01-29', 'Closed Won'),
  ('rep-009', 'Premium Corp', 58000, '2025-01-07', 'Closed Won'),
  ('rep-009', 'LuxuryBrand', 40000, '2025-01-19', 'Closed Won'),
  ('rep-010', 'Budget Inc', 28000, '2025-01-13', 'Closed Won'),
  ('rep-010', 'ValueCo', 19720, '2025-01-24', 'Closed Won');

-- ============================================
-- 8. Create View for Easy Querying
-- ============================================

CREATE VIEW monthly_performance AS
SELECT
  r.id as rep_id,
  r.name as rep_name,
  r.region,
  r.role,
  q.period_month,
  q.period_year,
  q.target_amount as quota,
  COALESCE(SUM(t.amount) FILTER (WHERE t.status = 'Closed Won'), 0) as actual,
  CASE 
    WHEN q.target_amount > 0 
    THEN (COALESCE(SUM(t.amount) FILTER (WHERE t.status = 'Closed Won'), 0) / q.target_amount) * 100 
    ELSE 0 
  END as achievement_rate
FROM sales_reps r
JOIN quotas q ON r.id = q.rep_id
LEFT JOIN transactions t ON r.id = t.rep_id 
  AND EXTRACT(MONTH FROM t.close_date) = q.period_month
  AND EXTRACT(YEAR FROM t.close_date) = q.period_year
GROUP BY r.id, r.name, r.region, r.role, q.period_month, q.period_year, q.target_amount;
