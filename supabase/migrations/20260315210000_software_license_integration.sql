-- Software License Integration Migration
-- Date: 15/03/2026
-- Description: Adds software license management fields to assets and integrates with user_resources.

-- 1. ENHANCE TABLES
DO $$ 
BEGIN
    -- Software License specific columns to assets (Matching Frontend fields)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'software_license_id') THEN
        ALTER TABLE public.assets ADD COLUMN software_license_id TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'licensing_type') THEN
        ALTER TABLE public.assets ADD COLUMN licensing_type TEXT; -- SUBSCRIPTION, PERPETUAL
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'seat_count') THEN
        ALTER TABLE public.assets ADD COLUMN seat_count INTEGER;
    END IF;

    -- Remove old check constraint if it exists (it restricts values to lowercase which causes 23514 errors)
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'assets_billing_cycle_check') THEN
        ALTER TABLE public.assets DROP CONSTRAINT assets_billing_cycle_check;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'billing_cycle') THEN
        ALTER TABLE public.assets ADD COLUMN billing_cycle TEXT; -- MONTHLY, QUARTERLY, YEARLY
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'vendor_name') THEN
        ALTER TABLE public.assets ADD COLUMN vendor_name TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'subscription_renew_date') THEN
        ALTER TABLE public.assets ADD COLUMN subscription_renew_date DATE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'is_subscription') THEN
        ALTER TABLE public.assets ADD COLUMN is_subscription BOOLEAN DEFAULT true;
    END IF;

    -- Standard maintenance fields that might be useful
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'asset_type') THEN
        ALTER TABLE public.assets ADD COLUMN asset_type TEXT DEFAULT 'hardware';
    END IF;

    -- Ensure USER_RESOURCES ASSET_ID FK exists BEFORE view creation
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'asset_id') THEN
        ALTER TABLE public.user_resources ADD COLUMN asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_ur_asset_id ON user_resources(asset_id) WHERE asset_id IS NOT NULL;

-- 2. CREATE VIEW FOR SEAT TRACKING
-- Drop view first to avoid column name/type conflict errors with OR REPLACE
DROP VIEW IF EXISTS assets_with_seats CASCADE;
CREATE VIEW assets_with_seats AS
SELECT
  a.*,
  COALESCE(u.used_seats, 0)                                    AS used_seats,
  CASE
    WHEN a.seat_count IS NULL THEN NULL                        -- unlimited
    ELSE a.seat_count - COALESCE(u.used_seats, 0)
  END                                                           AS available_seats,
  CASE
    WHEN a.seat_count IS NULL                       THEN 'unlimited'
    WHEN COALESCE(u.used_seats,0) >= a.seat_count  THEN 'full'
    WHEN COALESCE(u.used_seats,0) >= a.seat_count - 2 THEN 'low'
    ELSE 'ok'
  END                                                           AS seat_status
FROM public.assets a
LEFT JOIN (
  SELECT   asset_id, SUM(COALESCE(quantity, 1)) AS used_seats
  FROM     public.user_resources
  WHERE    status = 'ACTIVE'
    AND    asset_id IS NOT NULL
  GROUP BY asset_id
) u ON u.asset_id = a.id;

-- 3. SYNC TRIGGER: From Asset Renew Date to User Resource Expiry Date
CREATE OR REPLACE FUNCTION sync_license_renew_to_users()
RETURNS trigger AS $$
BEGIN
  -- Synchronize renewal date if the asset is a software license/subscription
  IF (NEW.category = 'SOFTWARE' OR NEW.asset_type = 'software_license')
     AND NEW.subscription_renew_date IS DISTINCT FROM OLD.subscription_renew_date THEN

    UPDATE public.user_resources
    SET    expiry_date = NEW.subscription_renew_date,
           updated_at  = now()
    WHERE  asset_id = NEW.id
      AND  status   = 'ACTIVE';

  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_license_renew ON assets;
CREATE TRIGGER trg_sync_license_renew
  AFTER UPDATE ON public.assets
  FOR EACH ROW
  EXECUTE FUNCTION sync_license_renew_to_users();
