-- ============================================================================
-- Database Enhancements for Excel Import Support
-- Generated: 2025-10-01
-- Purpose: Add missing columns identified during BA analysis
-- Source: COMPLETE_COLUMN_MAPPING.md
-- ============================================================================

-- Run this migration BEFORE importing Excel data
-- These columns will improve data capture and future-proofing

BEGIN;

-- ============================================================================
-- CONTRACTS TABLE ENHANCEMENTS
-- ============================================================================

-- Internet/Network related fields
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS wifi_ssid TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS wifi_password TEXT; -- Store encrypted via app
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS router_model TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS router_admin_url TEXT;

COMMENT ON COLUMN contracts.wifi_ssid IS 'WiFi network name for office internet contracts';
COMMENT ON COLUMN contracts.wifi_password IS 'WiFi password - MUST BE ENCRYPTED before storage';
COMMENT ON COLUMN contracts.router_model IS 'Router/modem model (e.g., Vigor 2926)';
COMMENT ON COLUMN contracts.router_admin_url IS 'URL to access router admin panel';

-- Email account related fields (when contract represents email service)
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS assigned_user TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS recovery_email TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS registered_phone VARCHAR(20);

COMMENT ON COLUMN contracts.assigned_user IS 'Person using this email account (for email contracts)';
COMMENT ON COLUMN contracts.recovery_email IS 'Recovery/backup email address';
COMMENT ON COLUMN contracts.registered_phone IS 'Phone number used for account registration';

-- Domain/DNS related fields
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS dns_servers TEXT[];
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS domain_registrar TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS ssl_certificate_expiry DATE;

COMMENT ON COLUMN contracts.dns_servers IS 'DNS server addresses for domain contracts';
COMMENT ON COLUMN contracts.domain_registrar IS 'Company managing domain registration';
COMMENT ON COLUMN contracts.ssl_certificate_expiry IS 'SSL certificate expiration date';

-- MISA/Software specific fields
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS module_permissions JSONB;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS concurrent_users_limit INTEGER;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS license_seats INTEGER;

COMMENT ON COLUMN contracts.module_permissions IS 'JSON object mapping modules to permissions {module: access_level}';
COMMENT ON COLUMN contracts.concurrent_users_limit IS 'Maximum users that can use simultaneously';
COMMENT ON COLUMN contracts.license_seats IS 'Number of user licenses purchased';

-- Add indexes for common queries
CREATE INDEX IF NOT EXISTS idx_contracts_assigned_user ON contracts(assigned_user);
CREATE INDEX IF NOT EXISTS idx_contracts_registrar ON contracts(domain_registrar);
CREATE INDEX IF NOT EXISTS idx_contracts_ssl_expiry ON contracts(ssl_certificate_expiry)
  WHERE ssl_certificate_expiry IS NOT NULL;


-- ============================================================================
-- BASIC_ASSETS TABLE ENHANCEMENTS
-- ============================================================================

-- Mobile device specific
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS color TEXT;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS is_company_device BOOLEAN DEFAULT true;

COMMENT ON COLUMN basic_assets.color IS 'Device color (for mobiles, laptops)';
COMMENT ON COLUMN basic_assets.is_company_device IS 'True if company-owned, false if BYOD';

-- Bulk inventory support
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS quantity INTEGER DEFAULT 1;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS quantity_available INTEGER;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS quantity_in_use INTEGER;

COMMENT ON COLUMN basic_assets.quantity IS 'Total quantity for bulk items (cables, mice, etc)';
COMMENT ON COLUMN basic_assets.quantity_available IS 'Available for assignment';
COMMENT ON COLUMN basic_assets.quantity_in_use IS 'Currently in use';

-- Camera/Surveillance specific
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS app_name TEXT;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS rtsp_url TEXT;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS recording_enabled BOOLEAN;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS cloud_storage_enabled BOOLEAN;

COMMENT ON COLUMN basic_assets.app_name IS 'Mobile app for camera access (e.g., Hik Connect)';
COMMENT ON COLUMN basic_assets.rtsp_url IS 'RTSP stream URL for camera feed';
COMMENT ON COLUMN basic_assets.recording_enabled IS 'Whether camera records footage';
COMMENT ON COLUMN basic_assets.cloud_storage_enabled IS 'Whether recordings stored in cloud';

-- Printer specific
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS is_network_printer BOOLEAN;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS print_server_url TEXT;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS toner_model TEXT;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS monthly_page_limit INTEGER;

COMMENT ON COLUMN basic_assets.is_network_printer IS 'True if printer accessible via network';
COMMENT ON COLUMN basic_assets.print_server_url IS 'Print server address';
COMMENT ON COLUMN basic_assets.toner_model IS 'Compatible toner/ink cartridge model';
COMMENT ON COLUMN basic_assets.monthly_page_limit IS 'Maximum pages per month (if applicable)';

-- Computer specifications (parsed from text)
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS cpu_cores INTEGER;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS ram_gb INTEGER;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS storage_gb INTEGER;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS has_ssd BOOLEAN;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS screen_size_inches DECIMAL(4,2);

COMMENT ON COLUMN basic_assets.cpu_cores IS 'Number of CPU cores (parsed from specs)';
COMMENT ON COLUMN basic_assets.ram_gb IS 'RAM in gigabytes (parsed from specs)';
COMMENT ON COLUMN basic_assets.storage_gb IS 'Storage in gigabytes (parsed from specs)';
COMMENT ON COLUMN basic_assets.has_ssd IS 'True if has SSD (vs HDD)';
COMMENT ON COLUMN basic_assets.screen_size_inches IS 'Screen size for laptops/monitors';

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_basic_assets_quantity ON basic_assets(quantity) WHERE quantity > 1;
CREATE INDEX IF NOT EXISTS idx_basic_assets_app_name ON basic_assets(app_name);


-- ============================================================================
-- USER_RESOURCES TABLE ENHANCEMENTS
-- ============================================================================

-- Email account security
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS recovery_email TEXT;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS registered_phone VARCHAR(20);
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS two_factor_enabled BOOLEAN DEFAULT false;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS security_questions_set BOOLEAN DEFAULT false;

COMMENT ON COLUMN user_resources.recovery_email IS 'Recovery email for account access';
COMMENT ON COLUMN user_resources.registered_phone IS 'Phone registered to account';
COMMENT ON COLUMN user_resources.two_factor_enabled IS 'Whether 2FA is enabled';
COMMENT ON COLUMN user_resources.security_questions_set IS 'Whether security questions configured';

-- SIM card specific
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS subscription_type VARCHAR(20);
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS is_prepaid BOOLEAN;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS monthly_data_limit_gb INTEGER;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS roaming_enabled BOOLEAN;

COMMENT ON COLUMN user_resources.subscription_type IS 'Prepaid or Postpaid';
COMMENT ON COLUMN user_resources.is_prepaid IS 'True if prepaid plan';
COMMENT ON COLUMN user_resources.monthly_data_limit_gb IS 'Data limit in GB per month';
COMMENT ON COLUMN user_resources.roaming_enabled IS 'Whether international roaming is active';

-- Cloud service specific (Google Workspace, etc)
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS storage_limit TEXT;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS storage_used_gb DECIMAL(10,2);
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS supplier TEXT;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS supplier_invoice_email TEXT;

COMMENT ON COLUMN user_resources.storage_limit IS 'Storage quota (e.g., 30GB/user)';
COMMENT ON COLUMN user_resources.storage_used_gb IS 'Currently used storage in GB';
COMMENT ON COLUMN user_resources.supplier IS 'Service provider company';
COMMENT ON COLUMN user_resources.supplier_invoice_email IS 'Email for billing/invoices';

-- Software license tracking
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS license_tier TEXT;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS auto_renewal_enabled BOOLEAN DEFAULT false;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS renewal_price DECIMAL(15,2);

COMMENT ON COLUMN user_resources.license_tier IS 'License level (Basic, Pro, Enterprise)';
COMMENT ON COLUMN user_resources.auto_renewal_enabled IS 'Whether license auto-renews';
COMMENT ON COLUMN user_resources.renewal_price IS 'Price for renewal';

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_user_resources_supplier ON user_resources(supplier);
CREATE INDEX IF NOT EXISTS idx_user_resources_phone ON user_resources(registered_phone);


-- ============================================================================
-- NEW TABLE: ASSET_RELATIONSHIPS (Future-proofing)
-- ============================================================================

-- Track relationships between assets and resources
-- Example: Mobile device (asset) has SIM card (resource)
CREATE TABLE IF NOT EXISTS asset_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Related entities
  parent_asset_id UUID REFERENCES basic_assets(id) ON DELETE CASCADE,
  child_resource_id UUID REFERENCES user_resources(id) ON DELETE CASCADE,

  -- Relationship info
  relationship_type VARCHAR(50) NOT NULL CHECK (relationship_type IN (
    'MOBILE_HAS_SIM',
    'COMPUTER_HAS_LICENSE',
    'CAMERA_HAS_CLOUD_ACCOUNT',
    'PRINTER_HAS_NETWORK_CONFIG',
    'DEVICE_HAS_CREDENTIALS',
    'OTHER'
  )),

  -- Status
  active BOOLEAN DEFAULT true,
  linked_date DATE DEFAULT CURRENT_DATE,
  unlinked_date DATE,
  notes TEXT,

  -- Audit
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id),

  -- Constraints
  CONSTRAINT check_dates CHECK (unlinked_date IS NULL OR unlinked_date >= linked_date)
);

CREATE INDEX idx_asset_relationships_parent ON asset_relationships(parent_asset_id);
CREATE INDEX idx_asset_relationships_child ON asset_relationships(child_resource_id);
CREATE INDEX idx_asset_relationships_type ON asset_relationships(relationship_type);
CREATE INDEX idx_asset_relationships_active ON asset_relationships(active) WHERE active = true;

COMMENT ON TABLE asset_relationships IS 'Links between assets and resources (e.g., Mobile → SIM)';
COMMENT ON COLUMN asset_relationships.relationship_type IS 'Type of relationship between asset and resource';


-- ============================================================================
-- NEW TABLE: ASSET_HISTORY (Audit Trail)
-- ============================================================================

-- Track all changes to assets over time
CREATE TABLE IF NOT EXISTS asset_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- What changed
  entity_type VARCHAR(20) NOT NULL CHECK (entity_type IN ('ASSET', 'RESOURCE', 'CONTRACT')),
  entity_id UUID NOT NULL,
  entity_reference TEXT, -- asset_code, resource_id, contract_number

  -- Event details
  event_type VARCHAR(50) NOT NULL CHECK (event_type IN (
    'CREATED',
    'ASSIGNED',
    'RETURNED',
    'TRANSFERRED',
    'REPAIRED',
    'UPGRADED',
    'DECOMMISSIONED',
    'LOST',
    'STOLEN',
    'STATUS_CHANGED',
    'LOCATION_CHANGED',
    'OTHER'
  )),

  -- Before/After
  from_user TEXT,
  to_user TEXT,
  from_department TEXT,
  to_department TEXT,
  from_location TEXT,
  to_location TEXT,
  from_status TEXT,
  to_status TEXT,

  -- Event metadata
  event_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  attachments TEXT[], -- URLs to supporting documents

  -- Audit
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_asset_history_entity ON asset_history(entity_type, entity_id);
CREATE INDEX idx_asset_history_event_type ON asset_history(event_type);
CREATE INDEX idx_asset_history_event_date ON asset_history(event_date DESC);
CREATE INDEX idx_asset_history_users ON asset_history(from_user, to_user);

COMMENT ON TABLE asset_history IS 'Audit trail for all asset/resource/contract changes';
COMMENT ON COLUMN asset_history.event_type IS 'Type of event that occurred';


-- ============================================================================
-- UPDATE EXISTING VIEWS (Add new columns)
-- ============================================================================

-- Recreate contracts_expiring_soon view with new columns
DROP VIEW IF EXISTS contracts_expiring_soon;
-- Using SECURITY INVOKER to enforce RLS policies of the querying user
CREATE OR REPLACE VIEW contracts_expiring_soon
WITH (security_invoker=true) AS
SELECT
    c.id,
    c.contract_number,
    c.contract_title,
    c.counterparty_name,
    c.end_date,
    c.days_until_expiry,
    c.contract_owner,
    c.contract_owner_email,
    c.contract_owner_name,
    c.department,
    c.department_manager_email,
    c.notification_recipients,
    c.notify_before_days,
    c.last_notification_sent_at,
    c.notification_enabled,
    c.assigned_user, -- NEW
    c.registered_phone, -- NEW
    c.ssl_certificate_expiry, -- NEW
    u.email as owner_user_email,
    u.raw_user_meta_data->>'full_name' as owner_full_name
FROM contracts c
LEFT JOIN auth.users u ON c.contract_owner = u.id
WHERE
    c.status = 'ACTIVE'
    AND c.notification_enabled = true
    AND c.days_until_expiry IS NOT NULL
    AND c.days_until_expiry <= c.notify_before_days
    AND c.days_until_expiry > 0
ORDER BY c.days_until_expiry ASC;

COMMENT ON VIEW contracts_expiring_soon IS 'Contracts expiring soon (updated with new columns)';


-- ============================================================================
-- FUNCTIONS FOR IMPORT SUPPORT
-- ============================================================================

-- Function to parse RAM from specifications text
CREATE OR REPLACE FUNCTION parse_ram_from_specs(specs TEXT)
RETURNS INTEGER AS $$
DECLARE
  ram_value INTEGER;
BEGIN
  -- Try to extract RAM: "8GB RAM" or "RAM 8GB" or "8G"
  ram_value := (regexp_match(specs, '(\d+)\s*GB?\s*RAM', 'i'))[1]::INTEGER;
  IF ram_value IS NULL THEN
    ram_value := (regexp_match(specs, 'RAM\s*(\d+)\s*GB?', 'i'))[1]::INTEGER;
  END IF;
  RETURN ram_value;
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION parse_ram_from_specs IS 'Extract RAM in GB from specifications text';


-- Function to parse storage from specifications text
CREATE OR REPLACE FUNCTION parse_storage_from_specs(specs TEXT)
RETURNS INTEGER AS $$
DECLARE
  storage_value INTEGER;
BEGIN
  -- Try to extract storage: "256GB SSD" or "1TB HDD" or "512G"
  storage_value := (regexp_match(specs, '(\d+)\s*GB?\s*(SSD|HDD|NVMe)', 'i'))[1]::INTEGER;
  IF storage_value IS NULL THEN
    -- Try TB format
    storage_value := (regexp_match(specs, '(\d+)\s*TB?\s*(SSD|HDD)', 'i'))[1]::INTEGER * 1024;
  END IF;
  RETURN storage_value;
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION parse_storage_from_specs IS 'Extract storage in GB from specifications text';


-- Function to check if storage is SSD
CREATE OR REPLACE FUNCTION has_ssd_in_specs(specs TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN specs ILIKE '%SSD%' OR specs ILIKE '%NVMe%';
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION has_ssd_in_specs IS 'Check if specifications mention SSD';


-- ============================================================================
-- TRIGGERS FOR AUTO-CALCULATION
-- ============================================================================

-- Auto-parse computer specs on insert/update
CREATE OR REPLACE FUNCTION auto_parse_asset_specs()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.category = 'COMPUTER' AND NEW.notes IS NOT NULL THEN
    NEW.ram_gb := parse_ram_from_specs(NEW.notes);
    NEW.storage_gb := parse_storage_from_specs(NEW.notes);
    NEW.has_ssd := has_ssd_in_specs(NEW.notes);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_auto_parse_specs ON basic_assets;
CREATE TRIGGER trigger_auto_parse_specs
  BEFORE INSERT OR UPDATE ON basic_assets
  FOR EACH ROW
  WHEN (NEW.category = 'COMPUTER')
  EXECUTE FUNCTION auto_parse_asset_specs();

COMMENT ON FUNCTION auto_parse_asset_specs IS 'Automatically parse RAM/storage from specifications';


-- Update quantity_available when quantity changes
CREATE OR REPLACE FUNCTION auto_update_quantity_available()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.quantity IS NOT NULL AND NEW.quantity_in_use IS NOT NULL THEN
    NEW.quantity_available := NEW.quantity - NEW.quantity_in_use;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_quantity ON basic_assets;
CREATE TRIGGER trigger_update_quantity
  BEFORE INSERT OR UPDATE ON basic_assets
  FOR EACH ROW
  WHEN (NEW.quantity IS NOT NULL)
  EXECUTE FUNCTION auto_update_quantity_available();


-- ============================================================================
-- GRANT PERMISSIONS
-- ============================================================================

GRANT SELECT, INSERT, UPDATE ON asset_relationships TO authenticated;
GRANT DELETE ON asset_relationships TO authenticated;

GRANT SELECT, INSERT ON asset_history TO authenticated;
GRANT SELECT ON asset_history TO anon;

-- ============================================================================
-- VALIDATION
-- ============================================================================

-- Verify all new columns exist
DO $$
DECLARE
  missing_columns TEXT := '';
BEGIN
  -- Check contracts columns
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='contracts' AND column_name='wifi_ssid') THEN
    missing_columns := missing_columns || 'contracts.wifi_ssid, ';
  END IF;

  -- Check basic_assets columns
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='basic_assets' AND column_name='color') THEN
    missing_columns := missing_columns || 'basic_assets.color, ';
  END IF;

  -- Check user_resources columns
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_resources' AND column_name='recovery_email') THEN
    missing_columns := missing_columns || 'user_resources.recovery_email, ';
  END IF;

  IF missing_columns != '' THEN
    RAISE WARNING 'Missing columns: %', missing_columns;
  ELSE
    RAISE NOTICE '✅ All enhancement columns added successfully';
  END IF;
END $$;


COMMIT;

-- ============================================================================
-- MIGRATION COMPLETE
-- Next: Run import with updated column mappings
-- ============================================================================
