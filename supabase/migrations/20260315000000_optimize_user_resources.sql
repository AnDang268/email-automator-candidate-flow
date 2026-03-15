-- Migration: Optimize user_resources schema for upcoming UI improvements
-- Date: 2026-03-15
-- Summary: Adds core columns for filtering/lookup while relying on JSONB 'details' for dynamic fields.

ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS next_billing_date     DATE;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS purchase_price        NUMERIC(15,0);
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS software_license_id   UUID REFERENCES software_licenses(id) ON DELETE SET NULL;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS credential_vault_id   UUID; -- Will link to a separate credential_vaults table later if needed
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS receiver_confirmed    BOOLEAN DEFAULT false;

-- Add billing_cycle as a core column for cost analysis
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS billing_cycle         TEXT;
ALTER TABLE user_resources DROP CONSTRAINT IF EXISTS user_resources_billing_cycle_check;
ALTER TABLE user_resources ADD CONSTRAINT user_resources_billing_cycle_check
  CHECK (billing_cycle IN ('monthly', 'yearly', 'one_time', 'na'));

-- Index core columns for performance
CREATE INDEX IF NOT EXISTS idx_ur_next_billing ON user_resources(next_billing_date) WHERE next_billing_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ur_license_id ON user_resources(software_license_id) WHERE software_license_id IS NOT NULL;
