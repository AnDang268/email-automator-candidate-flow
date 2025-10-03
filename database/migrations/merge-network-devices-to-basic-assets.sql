-- Migration: Merge network_devices table into basic_assets
-- Purpose: Consolidate all physical assets into single table
-- Date: 2025-10-04

-- Step 1: Add NETWORK_DEVICE category to basic_assets if not exists
DO $$
BEGIN
  -- Check if constraint exists and update it
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'basic_assets_category_check'
  ) THEN
    -- Drop old constraint
    ALTER TABLE basic_assets DROP CONSTRAINT basic_assets_category_check;

    -- Add new constraint with NETWORK_DEVICE
    ALTER TABLE basic_assets ADD CONSTRAINT basic_assets_category_check
    CHECK (category::text = ANY (ARRAY[
      'COMPUTER'::character varying,
      'SERVER'::character varying,
      'MOBILE'::character varying,
      'PRINTER'::character varying,
      'CAMERA'::character varying,
      'MEETING_EQUIPMENT'::character varying,
      'DIGITAL_ASSET'::character varying,
      'SIM_CARD'::character varying,
      'NETWORK_DEVICE'::character varying,
      'OTHER'::character varying
    ]::text[]));
  END IF;
END $$;

-- Step 2: Migrate data from network_devices to basic_assets
INSERT INTO basic_assets (
  asset_code,
  asset_name,
  description,
  category,
  subcategory,
  department,
  location,
  status,
  ip_address,
  mac_address,
  hostname,
  manufacturer,
  model,
  serial_number,
  purchase_date,
  monthly_cost,
  installation_date,
  last_maintenance_date,
  next_maintenance_date,
  warranty_end_date,
  notes,
  admin_password,
  created_at,
  updated_at,
  created_by,
  updated_by
)
SELECT
  -- Generate asset_code from device_type and location
  CONCAT(
    CASE
      WHEN device_type = 'ROUTER' THEN 'RTR'
      WHEN device_type = 'SWITCH' THEN 'SWT'
      WHEN device_type = 'ACCESS_POINT' THEN 'AP'
      WHEN device_type = 'MODEM' THEN 'MDM'
      WHEN device_type = 'FIREWALL' THEN 'FW'
      WHEN device_type = 'GATEWAY' THEN 'GW'
      ELSE 'NET'
    END,
    '-',
    LPAD(ROW_NUMBER() OVER (PARTITION BY device_type ORDER BY created_at)::TEXT, 3, '0')
  ) as asset_code,

  -- Asset name from location and device type
  CONCAT(device_type, ' - ', location) as asset_name,

  -- Description with key network info
  CONCAT(
    'ISP: ', isp_provider,
    ' | Service: ', COALESCE(service_package, 'N/A'),
    ' | WiFi: ', wifi_name,
    CASE WHEN ip_address IS NOT NULL THEN CONCAT(' | IP: ', ip_address) ELSE '' END
  ) as description,

  'NETWORK_DEVICE'::character varying as category,
  device_type as subcategory,
  'IT'::character varying as department,
  location,
  status,
  ip_address,
  mac_address,
  NULL as hostname, -- network_devices doesn't have hostname
  manufacturer,
  device_model as model,
  serial_number,
  installation_date as purchase_date,
  monthly_cost,
  installation_date,
  last_maintenance_date,
  next_maintenance_date,
  warranty_end_date,

  -- Consolidate technical notes
  CONCAT(
    'WiFi Password: ', wifi_password, E'\n',
    'Admin URL: ', COALESCE(admin_url, 'N/A'), E'\n',
    'Admin User: ', admin_username, E'\n',
    CASE WHEN notes IS NOT NULL THEN CONCAT('Notes: ', notes, E'\n') ELSE '' END,
    CASE WHEN technical_notes IS NOT NULL THEN CONCAT('Technical: ', technical_notes) ELSE '' END
  ) as notes,

  admin_password,
  created_at,
  updated_at,
  created_by,
  updated_by
FROM network_devices
WHERE NOT EXISTS (
  -- Avoid duplicates
  SELECT 1 FROM basic_assets ba
  WHERE ba.ip_address = network_devices.ip_address
  AND ba.location = network_devices.location
);

-- Step 3: Create backup table before dropping
CREATE TABLE IF NOT EXISTS network_devices_backup_20251004 AS
SELECT * FROM network_devices;

-- Step 4: Add comment
COMMENT ON TABLE network_devices_backup_20251004 IS 'Backup of network_devices table before merging into basic_assets on 2025-10-04';

-- Step 5: Report migration results
DO $$
DECLARE
  migrated_count INTEGER;
  backup_count INTEGER;
  new_network_devices_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO backup_count FROM network_devices_backup_20251004;
  SELECT COUNT(*) INTO new_network_devices_count FROM basic_assets WHERE category = 'NETWORK_DEVICE';
  migrated_count := new_network_devices_count;

  RAISE NOTICE '=== Migration Summary ===';
  RAISE NOTICE 'Original network_devices records: %', backup_count;
  RAISE NOTICE 'Migrated to basic_assets: %', migrated_count;
  RAISE NOTICE 'Network devices in basic_assets now: %', new_network_devices_count;

  IF migrated_count > 0 THEN
    RAISE NOTICE 'Migration completed successfully!';
    RAISE NOTICE 'Backup table created: network_devices_backup_20251004';
  ELSE
    RAISE NOTICE 'No records migrated. Check for duplicates or data issues.';
  END IF;
END $$;

-- Step 6: Instructions for dropping original table (Manual step)
-- After verifying the migration is successful, you can drop the original table:
-- DROP TABLE network_devices CASCADE;
--
-- WARNING: Only run the above command after thorough verification!
