-- Software License Integration Migration
-- Date: 15/03/2026
-- Description: Adds software license management fields to assets and integrates with user_resources.

-- 1. ENHANCE TABLES
DO $$ 
BEGIN
    -- Add Software License specific columns to assets
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'asset_type') THEN
        ALTER TABLE public.assets ADD COLUMN asset_type TEXT DEFAULT 'hardware';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'total_seats') THEN
        ALTER TABLE public.assets ADD COLUMN total_seats INTEGER;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'renew_date') THEN
        ALTER TABLE public.assets ADD COLUMN renew_date DATE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'billing_cycle') THEN
        ALTER TABLE public.assets ADD COLUMN billing_cycle TEXT CHECK (billing_cycle IN ('monthly','yearly','one_time','free'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'vendor') THEN
        ALTER TABLE public.assets ADD COLUMN vendor TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'plan_name') THEN
        ALTER TABLE public.assets ADD COLUMN plan_name TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'admin_email') THEN
        ALTER TABLE public.assets ADD COLUMN admin_email TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'auto_renew') THEN
        ALTER TABLE public.assets ADD COLUMN auto_renew BOOLEAN DEFAULT true;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'seat_alert_threshold') THEN
        ALTER TABLE public.assets ADD COLUMN seat_alert_threshold INTEGER DEFAULT 2;
    END IF;

    -- Ensure USER_RESOURCES ASSET_ID FK exists BEFORE view creation
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_resources' AND column_name = 'asset_id') THEN
        ALTER TABLE public.user_resources ADD COLUMN asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_ur_asset_id ON user_resources(asset_id) WHERE asset_id IS NOT NULL;

-- 2. CREATE VIEW FOR SEAT TRACKING
CREATE OR REPLACE VIEW assets_with_seats AS
SELECT
  a.*,
  COALESCE(u.used_seats, 0)                                    AS used_seats,
  CASE
    WHEN a.total_seats IS NULL THEN NULL                       -- unlimited
    ELSE a.total_seats - COALESCE(u.used_seats, 0)
  END                                                           AS available_seats,
  CASE
    WHEN a.total_seats IS NULL                       THEN 'unlimited'
    WHEN COALESCE(u.used_seats,0) >= a.total_seats  THEN 'full'
    WHEN COALESCE(u.used_seats,0) >= a.total_seats
         - COALESCE(a.seat_alert_threshold, 2)      THEN 'low'
    ELSE 'ok'
  END                                                           AS seat_status
FROM assets a
LEFT JOIN (
  SELECT   asset_id, SUM(COALESCE(quantity, 1)) AS used_seats
  FROM     user_resources
  WHERE    status = 'ACTIVE'
    AND    asset_id IS NOT NULL
  GROUP BY asset_id
) u ON u.asset_id = a.id;

-- 3. SYNC TRIGGER: From Asset Renew Date to User Resource Expiry Date
CREATE OR REPLACE FUNCTION sync_license_renew_to_users()
RETURNS trigger AS $$
BEGIN
  IF NEW.asset_type = 'software_license'
     AND NEW.renew_date IS DISTINCT FROM OLD.renew_date THEN

    UPDATE user_resources
    SET    expiry_date = NEW.renew_date,
           updated_at  = now()
    WHERE  asset_id = NEW.id
      AND  status   = 'ACTIVE';

  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_license_renew ON assets;
CREATE TRIGGER trg_sync_license_renew
  AFTER UPDATE ON assets
  FOR EACH ROW
  EXECUTE FUNCTION sync_license_renew_to_users();
