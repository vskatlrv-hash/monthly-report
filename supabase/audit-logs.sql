-- Additional SQL for Audit Logs Feature
-- Run this AFTER the main schema.sql

-- ============================================
-- Create Audit Logs Table
-- ============================================

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  action TEXT CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')) NOT NULL,
  changed_by TEXT,  -- User who made the change (rep_id or 'manager')
  old_values JSONB,
  new_values JSONB,
  changed_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Allow public read for demo
CREATE POLICY "Allow public read" ON audit_logs FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON audit_logs FOR INSERT WITH CHECK (true);

-- Create index for fast lookups
CREATE INDEX idx_audit_logs_table_record ON audit_logs(table_name, record_id);
CREATE INDEX idx_audit_logs_changed_at ON audit_logs(changed_at DESC);

-- ============================================
-- Trigger Function for Quota Changes
-- ============================================

CREATE OR REPLACE FUNCTION log_quota_changes()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- Only log if target_amount actually changed
    IF OLD.target_amount IS DISTINCT FROM NEW.target_amount THEN
      INSERT INTO audit_logs (table_name, record_id, action, old_values, new_values)
      VALUES (
        'quotas',
        NEW.rep_id || '-' || NEW.period_month || '-' || NEW.period_year,
        'UPDATE',
        jsonb_build_object(
          'rep_id', OLD.rep_id,
          'period_month', OLD.period_month,
          'period_year', OLD.period_year,
          'target_amount', OLD.target_amount
        ),
        jsonb_build_object(
          'rep_id', NEW.rep_id,
          'period_month', NEW.period_month,
          'period_year', NEW.period_year,
          'target_amount', NEW.target_amount
        )
      );
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO audit_logs (table_name, record_id, action, new_values)
    VALUES (
      'quotas',
      NEW.rep_id || '-' || NEW.period_month || '-' || NEW.period_year,
      'INSERT',
      jsonb_build_object(
        'rep_id', NEW.rep_id,
        'period_month', NEW.period_month,
        'period_year', NEW.period_year,
        'target_amount', NEW.target_amount
      )
    );
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- Trigger Function for Transaction Changes
-- ============================================

CREATE OR REPLACE FUNCTION log_transaction_changes()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO audit_logs (table_name, record_id, action, new_values)
    VALUES (
      'transactions',
      NEW.id::text,
      'INSERT',
      jsonb_build_object(
        'rep_id', NEW.rep_id,
        'deal_name', NEW.deal_name,
        'amount', NEW.amount,
        'close_date', NEW.close_date,
        'status', NEW.status
      )
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO audit_logs (table_name, record_id, action, old_values, new_values)
    VALUES (
      'transactions',
      NEW.id::text,
      'UPDATE',
      jsonb_build_object(
        'rep_id', OLD.rep_id,
        'deal_name', OLD.deal_name,
        'amount', OLD.amount,
        'status', OLD.status
      ),
      jsonb_build_object(
        'rep_id', NEW.rep_id,
        'deal_name', NEW.deal_name,
        'amount', NEW.amount,
        'status', NEW.status
      )
    );
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- Attach Triggers
-- ============================================

DROP TRIGGER IF EXISTS quota_audit_trigger ON quotas;
CREATE TRIGGER quota_audit_trigger
AFTER INSERT OR UPDATE ON quotas
FOR EACH ROW
EXECUTE FUNCTION log_quota_changes();

DROP TRIGGER IF EXISTS transaction_audit_trigger ON transactions;
CREATE TRIGGER transaction_audit_trigger
AFTER INSERT OR UPDATE ON transactions
FOR EACH ROW
EXECUTE FUNCTION log_transaction_changes();
