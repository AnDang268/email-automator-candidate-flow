-- ============================================================================
-- CLEAN REBUILD: Asset Management System (REVISED)
-- Date: 2025-12-14
-- Purpose: Complete rebuild với schema tối ưu cho 4 modules
-- Strategy: Backup → Drop (except network_devices) → Recreate → Import
-- REVISED: Keep network_devices table separate due to specialized fields
-- ============================================================================

-- ============================================================================
-- STEP 1: BACKUP EXISTING DATA
-- ============================================================================

-- Backup basic_assets
CREATE TABLE IF NOT EXISTS basic_assets_backup_20251214 AS
SELECT * FROM basic_assets;

-- Backup assets (if exists)
CREATE TABLE IF NOT EXISTS assets_backup_20251214 AS
SELECT * FROM assets;

-- Backup contracts
CREATE TABLE IF NOT EXISTS contracts_backup_20251214 AS
SELECT * FROM contracts;

-- Backup user_resources
CREATE TABLE IF NOT EXISTS user_resources_backup_20251214 AS
SELECT * FROM user_resources;

-- Backup profiles
CREATE TABLE IF NOT EXISTS profiles_backup_20251214 AS
SELECT * FROM profiles;

-- Backup network_devices
CREATE TABLE IF NOT EXISTS network_devices_backup_20251214 AS
SELECT * FROM network_devices;

COMMENT ON TABLE basic_assets_backup_20251214 IS 'Backup before clean rebuild on 2025-12-14';
COMMENT ON TABLE assets_backup_20251214 IS 'Backup before clean rebuild on 2025-12-14';
COMMENT ON TABLE contracts_backup_20251214 IS 'Backup before clean rebuild on 2025-12-14';
COMMENT ON TABLE user_resources_backup_20251214 IS 'Backup before clean rebuild on 2025-12-14';
COMMENT ON TABLE profiles_backup_20251214 IS 'Backup before clean rebuild on 2025-12-14';
COMMENT ON TABLE network_devices_backup_20251214 IS 'Backup before clean rebuild on 2025-12-14';

-- ============================================================================
-- STEP 2: DROP OLD TABLES (KEEP network_devices)
-- ============================================================================

DROP TABLE IF EXISTS basic_assets CASCADE;
DROP TABLE IF EXISTS assets CASCADE;
DROP TABLE IF EXISTS user_resources CASCADE;
-- Keep contracts, network_devices - just extend them

-- ============================================================================
-- STEP 3: EXTEND PROFILES FOR EMPLOYEE MANAGEMENT
-- ============================================================================

-- Add employee fields to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone VARCHAR(20);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS department VARCHAR(50);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS position VARCHAR(100);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS employee_code VARCHAR(50) UNIQUE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS office_location VARCHAR(100);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS manager_id UUID REFERENCES profiles(id);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS job_title VARCHAR(100);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS team VARCHAR(50);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS hire_date DATE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS employment_status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (employment_status IN ('ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED'));

-- Indexes for profiles
CREATE INDEX IF NOT EXISTS idx_profiles_employee_code ON profiles(employee_code);
CREATE INDEX IF NOT EXISTS idx_profiles_department ON profiles(department);
CREATE INDEX IF NOT EXISTS idx_profiles_phone ON profiles(phone);
CREATE INDEX IF NOT EXISTS idx_profiles_manager ON profiles(manager_id);

-- ============================================================================
-- STEP 4: EXTEND NETWORK_DEVICES (Add profile linking)
-- ============================================================================

-- Add foreign key to profiles
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS managed_by_user_id UUID REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS assigned_to_user_id UUID REFERENCES profiles(id) ON DELETE SET NULL;

-- Add index
CREATE INDEX IF NOT EXISTS idx_network_devices_managed_by ON network_devices(managed_by_user_id);
CREATE INDEX IF NOT EXISTS idx_network_devices_assigned_to ON network_devices(assigned_to_user_id);

-- ============================================================================
-- STEP 5: CREATE NEW ASSETS TABLE (Physical assets only, NO network devices)
-- ============================================================================

CREATE TABLE assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Core identification
    asset_code VARCHAR(50) UNIQUE NOT NULL,
    asset_name TEXT NOT NULL,
    description TEXT,

    -- Classification
    asset_class VARCHAR(20) NOT NULL CHECK (asset_class IN (
        'PHYSICAL',    -- Tangible assets
        'DIGITAL',     -- Software/licenses
        'CONSUMABLE'   -- Cables, accessories
    )) DEFAULT 'PHYSICAL',

    category VARCHAR(50) NOT NULL CHECK (category IN (
        -- Physical IT Assets (NO network devices - they're in network_devices table)
        'COMPUTER',           -- Laptop, Desktop, Workstation
        'SERVER',             -- Physical server
        'MOBILE',             -- Phone, Tablet
        'PRINTER',            -- Printer, Scanner, Copier
        'CAMERA',             -- Camera, Webcam
        'MEETING_EQUIPMENT',  -- Projector, Conference phone

        -- Digital Assets
        'SOFTWARE',           -- Software installed on devices

        -- Consumables
        'CABLE',              -- Cables
        'ACCESSORY',          -- Mouse, Keyboard, etc.

        'OTHER'
    )),

    subcategory VARCHAR(50), -- More specific type

    -- Ownership & Location
    department VARCHAR(50) NOT NULL,
    location TEXT,
    assigned_to_user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    assigned_date DATE,
    assigned_by_user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,

    -- Status
    status VARCHAR(20) NOT NULL CHECK (status IN (
        'ACTIVE', 'MAINTENANCE', 'RETIRED', 'LOST',
        'DAMAGED', 'DISPOSED', 'TRANSFERRED', 'RESERVED', 'IN_STOCK'
    )) DEFAULT 'ACTIVE',

    condition VARCHAR(20) CHECK (condition IN (
        'NEW', 'EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'BROKEN'
    )) DEFAULT 'GOOD',

    -- Purchase Information
    purchase_date DATE,
    purchase_price DECIMAL(15,2),
    supplier TEXT,
    invoice_number VARCHAR(50),

    -- Device Information
    manufacturer TEXT,
    model TEXT,
    serial_number TEXT,

    -- Technical Specifications (for IT equipment)
    cpu TEXT,
    ram TEXT,
    storage TEXT,
    gpu TEXT,
    os TEXT,
    os_version TEXT,

    -- Network Information (for devices that connect to network)
    ip_address INET,
    mac_address MACADDR,
    hostname TEXT,

    -- Mobile/SIM Information
    phone_number VARCHAR(20),
    imei VARCHAR(20),
    carrier TEXT,
    data_plan TEXT,

    -- Security/Access
    admin_password TEXT, -- Should be encrypted by app
    pin_code TEXT, -- Should be encrypted by app
    lock_pattern TEXT,
    biometric_enabled BOOLEAN DEFAULT false,

    -- Warranty Information
    warranty_start_date DATE,
    warranty_end_date DATE,
    warranty_provider TEXT,
    warranty_terms TEXT,
    days_until_warranty_expiry INTEGER,
    warranty_alert_status VARCHAR(20) CHECK (warranty_alert_status IN (
        'NONE', 'WARNING', 'CRITICAL', 'EXPIRED'
    )) DEFAULT 'NONE',
    warranty_alert_sent_at TIMESTAMPTZ,

    -- Maintenance
    last_maintenance_date DATE,
    next_maintenance_date DATE,
    maintenance_schedule VARCHAR(20) CHECK (maintenance_schedule IN (
        'MONTHLY', 'QUARTERLY', 'SEMI_ANNUAL', 'ANNUAL', 'AS_NEEDED', 'NONE'
    )) DEFAULT 'NONE',

    -- Financial (for assets that don't have monthly payments)
    monthly_cost DECIMAL(15,2),
    annual_cost DECIMAL(15,2),
    depreciation_rate DECIMAL(5,2),
    current_value DECIMAL(15,2),

    -- Additional Information
    qr_code TEXT,
    barcode TEXT,
    photo_url TEXT,
    notes TEXT,
    tags TEXT[],
    related_assets UUID[], -- Array of asset IDs

    -- Audit fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id)
);

-- Indexes for assets
CREATE INDEX idx_assets_asset_code ON assets(asset_code);
CREATE INDEX idx_assets_category ON assets(category);
CREATE INDEX idx_assets_subcategory ON assets(subcategory);
CREATE INDEX idx_assets_department ON assets(department);
CREATE INDEX idx_assets_status ON assets(status);
CREATE INDEX idx_assets_assigned_to ON assets(assigned_to_user_id);
CREATE INDEX idx_assets_serial ON assets(serial_number);
CREATE INDEX idx_assets_ip ON assets(ip_address);
CREATE INDEX idx_assets_mac ON assets(mac_address);
CREATE INDEX idx_assets_phone ON assets(phone_number);
CREATE INDEX idx_assets_imei ON assets(imei);
CREATE INDEX idx_assets_warranty_end ON assets(warranty_end_date) WHERE status = 'ACTIVE';
CREATE INDEX idx_assets_manufacturer ON assets(manufacturer);

-- Warranty calculation trigger
CREATE OR REPLACE FUNCTION calculate_warranty_days_assets()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.warranty_end_date IS NOT NULL THEN
        NEW.days_until_warranty_expiry := EXTRACT(DAY FROM (NEW.warranty_end_date - CURRENT_DATE));

        IF NEW.days_until_warranty_expiry < 0 THEN
            NEW.warranty_alert_status := 'EXPIRED';
        ELSIF NEW.days_until_warranty_expiry <= 30 THEN
            NEW.warranty_alert_status := 'CRITICAL';
        ELSIF NEW.days_until_warranty_expiry <= 90 THEN
            NEW.warranty_alert_status := 'WARNING';
        ELSE
            NEW.warranty_alert_status := 'NONE';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_warranty_calc_assets
    BEFORE INSERT OR UPDATE ON assets
    FOR EACH ROW EXECUTE FUNCTION calculate_warranty_days_assets();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_assets_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_assets_updated_at
    BEFORE UPDATE ON assets
    FOR EACH ROW EXECUTE FUNCTION update_assets_updated_at();

-- Enable RLS
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assets_authenticated_read" ON assets
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "assets_authenticated_insert" ON assets
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "assets_authenticated_update" ON assets
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "assets_admin_delete" ON assets
    FOR DELETE USING (
        auth.role() = 'authenticated' AND
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'hr_admin'))
    );

GRANT SELECT, INSERT, UPDATE ON assets TO authenticated;
GRANT DELETE ON assets TO authenticated;

-- ============================================================================
-- STEP 6: CREATE ASSET_CONTRACT_RELATIONS TABLE
-- ============================================================================

CREATE TABLE asset_contract_relations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    contract_id UUID NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,

    relation_type VARCHAR(30) NOT NULL CHECK (relation_type IN (
        'COVERED_BY',      -- Asset covered by warranty/maintenance contract
        'PURCHASED_VIA',   -- Asset purchased through this contract
        'LICENSED_BY',     -- Software licensed by this contract
        'MAINTAINED_BY',   -- Asset maintained by this contract
        'HOSTED_ON'        -- Service hosted under this contract
    )),

    start_date DATE,
    end_date DATE,
    is_active BOOLEAN DEFAULT true,
    notes TEXT,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),

    UNIQUE(asset_id, contract_id, relation_type)
);

CREATE INDEX idx_asset_contract_asset ON asset_contract_relations(asset_id);
CREATE INDEX idx_asset_contract_contract ON asset_contract_relations(contract_id);
CREATE INDEX idx_asset_contract_type ON asset_contract_relations(relation_type);

-- Enable RLS
ALTER TABLE asset_contract_relations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "asset_contract_authenticated_read" ON asset_contract_relations
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "asset_contract_authenticated_write" ON asset_contract_relations
    FOR ALL USING (auth.role() = 'authenticated');

GRANT ALL ON asset_contract_relations TO authenticated;

-- ============================================================================
-- STEP 7: CREATE NETWORK_DEVICE_CONTRACT_RELATIONS TABLE
-- ============================================================================

CREATE TABLE network_device_contract_relations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    network_device_id UUID NOT NULL REFERENCES network_devices(id) ON DELETE CASCADE,
    contract_id UUID NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,

    relation_type VARCHAR(30) NOT NULL CHECK (relation_type IN (
        'ISP_SERVICE',     -- Internet service provider contract
        'MAINTENANCE',     -- Maintenance contract
        'WARRANTY',        -- Warranty contract
        'SUPPORT'          -- Support contract
    )),

    start_date DATE,
    end_date DATE,
    is_active BOOLEAN DEFAULT true,
    notes TEXT,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),

    UNIQUE(network_device_id, contract_id, relation_type)
);

CREATE INDEX idx_network_contract_device ON network_device_contract_relations(network_device_id);
CREATE INDEX idx_network_contract_contract ON network_device_contract_relations(contract_id);
CREATE INDEX idx_network_contract_type ON network_device_contract_relations(relation_type);

-- Enable RLS
ALTER TABLE network_device_contract_relations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "network_contract_authenticated_read" ON network_device_contract_relations
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "network_contract_authenticated_write" ON network_device_contract_relations
    FOR ALL USING (auth.role() = 'authenticated');

GRANT ALL ON network_device_contract_relations TO authenticated;

-- ============================================================================
-- STEP 8: CREATE UNIFIED PAYMENTS TABLE (for both assets and network devices)
-- ============================================================================

CREATE TABLE asset_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Can link to asset, network_device, or contract
    asset_id UUID REFERENCES assets(id) ON DELETE CASCADE,
    network_device_id UUID REFERENCES network_devices(id) ON DELETE CASCADE,
    contract_id UUID REFERENCES contracts(id) ON DELETE CASCADE,

    -- Payment details
    payment_date DATE,
    payment_period_start DATE NOT NULL,
    payment_period_end DATE NOT NULL,
    payment_type VARCHAR(20) NOT NULL CHECK (payment_type IN (
        'MONTHLY', 'QUARTERLY', 'SEMI_ANNUAL', 'ANNUAL', 'ONE_TIME'
    )),

    -- Amount
    amount DECIMAL(15,2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'VND',
    exchange_rate DECIMAL(10,4),
    amount_vnd DECIMAL(15,2),

    -- Status
    payment_status VARCHAR(20) NOT NULL CHECK (payment_status IN (
        'PENDING', 'PAID', 'OVERDUE', 'CANCELLED', 'REFUNDED'
    )) DEFAULT 'PENDING',

    -- Payment method
    payment_method VARCHAR(30) CHECK (payment_method IN (
        'BANK_TRANSFER', 'CREDIT_CARD', 'CASH', 'PAYPAL', 'CRYPTO', 'OTHER'
    )),

    -- Invoice
    invoice_number VARCHAR(50),
    invoice_url TEXT,
    invoice_date DATE,

    -- Transaction
    transaction_id VARCHAR(100),
    transaction_reference VARCHAR(100),
    bank_account VARCHAR(50),

    -- Vendor
    vendor_name TEXT,
    vendor_account TEXT,
    vendor_email TEXT,

    -- Due date
    due_date DATE,
    days_until_due INTEGER,
    reminder_sent BOOLEAN DEFAULT false,
    reminder_sent_at TIMESTAMPTZ,

    -- Approval
    approved_by UUID REFERENCES profiles(id),
    approved_at TIMESTAMPTZ,
    processed_by UUID REFERENCES profiles(id),
    processed_at TIMESTAMPTZ,

    -- Additional
    notes TEXT,
    attachments JSONB,
    tags TEXT[],

    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),

    CONSTRAINT payment_has_reference CHECK (
        asset_id IS NOT NULL OR network_device_id IS NOT NULL OR contract_id IS NOT NULL
    )
);

CREATE INDEX idx_asset_payments_asset ON asset_payments(asset_id);
CREATE INDEX idx_asset_payments_network_device ON asset_payments(network_device_id);
CREATE INDEX idx_asset_payments_contract ON asset_payments(contract_id);
CREATE INDEX idx_asset_payments_date ON asset_payments(payment_date);
CREATE INDEX idx_asset_payments_status ON asset_payments(payment_status);
CREATE INDEX idx_asset_payments_due ON asset_payments(due_date);
CREATE INDEX idx_asset_payments_vendor ON asset_payments(vendor_name);
CREATE INDEX idx_asset_payments_invoice ON asset_payments(invoice_number);
CREATE INDEX idx_asset_payments_overdue ON asset_payments(payment_status, due_date)
    WHERE payment_status IN ('PENDING', 'OVERDUE');

-- Due date calculation trigger
CREATE OR REPLACE FUNCTION calculate_payment_due_days()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.due_date IS NOT NULL THEN
        NEW.days_until_due := EXTRACT(DAY FROM (NEW.due_date - CURRENT_DATE));

        IF NEW.days_until_due < 0 AND NEW.payment_status = 'PENDING' THEN
            NEW.payment_status := 'OVERDUE';
        END IF;
    END IF;

    -- Auto-calculate VND amount if not provided
    IF NEW.amount_vnd IS NULL AND NEW.currency != 'VND' AND NEW.exchange_rate IS NOT NULL THEN
        NEW.amount_vnd := NEW.amount * NEW.exchange_rate;
    ELSIF NEW.currency = 'VND' THEN
        NEW.amount_vnd := NEW.amount;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_payment_due_calc
    BEFORE INSERT OR UPDATE ON asset_payments
    FOR EACH ROW EXECUTE FUNCTION calculate_payment_due_days();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_asset_payments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_asset_payments_updated_at
    BEFORE UPDATE ON asset_payments
    FOR EACH ROW EXECUTE FUNCTION update_asset_payments_updated_at();

-- Enable RLS
ALTER TABLE asset_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "asset_payments_authenticated_read" ON asset_payments
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "asset_payments_authenticated_write" ON asset_payments
    FOR ALL USING (auth.role() = 'authenticated');

GRANT ALL ON asset_payments TO authenticated;

-- ============================================================================
-- STEP 9: RECREATE USER_RESOURCES (Only for access rights, NOT hardware)
-- ============================================================================

CREATE TABLE user_resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Employee (FK to profiles)
    employee_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    employee_name TEXT NOT NULL, -- Denormalized for quick access
    department VARCHAR(50) NOT NULL,
    position TEXT,

    -- Resource type (ONLY access rights, no hardware!)
    resource_type VARCHAR(30) NOT NULL CHECK (resource_type IN (
        'EMAIL_ACCOUNT',
        'CLOUD_SERVICE',        -- Google Workspace, Microsoft 365
        'SOFTWARE_LICENSE',     -- License key (not the device)
        'SYSTEM_ACCESS',        -- Server access
        'APPLICATION_ACCESS',   -- Application login
        'DATABASE_ACCESS',      -- Database credential
        'NETWORK_ACCESS',       -- VPN, WiFi
        'API_KEY',
        'OTHER'
    )),

    resource_name TEXT NOT NULL,
    resource_description TEXT,

    -- Access info
    username VARCHAR(100),
    email_assigned TEXT,
    password TEXT, -- Encrypted
    access_level VARCHAR(20) CHECK (access_level IN ('READ', 'WRITE', 'ADMIN', 'FULL', 'LIMITED')),
    permissions TEXT[],

    -- License info (for software)
    license_key TEXT, -- Encrypted
    license_type VARCHAR(20) CHECK (license_type IN ('PERPETUAL', 'SUBSCRIPTION', 'TRIAL', 'EDUCATIONAL')),

    -- Links to related entities
    related_asset_id UUID REFERENCES assets(id) ON DELETE SET NULL,
    related_network_device_id UUID REFERENCES network_devices(id) ON DELETE SET NULL,
    related_contract_id UUID REFERENCES contracts(id) ON DELETE SET NULL,

    -- Dates
    allocated_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expiry_date DATE,

    -- Status
    status VARCHAR(20) NOT NULL CHECK (status IN (
        'ACTIVE', 'INACTIVE', 'EXPIRED', 'REVOKED', 'PENDING', 'SUSPENDED'
    )) DEFAULT 'ACTIVE',

    -- Handover (when employee leaves)
    handover_status VARCHAR(20) CHECK (handover_status IN (
        'NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'NA'
    )) DEFAULT 'NOT_STARTED',
    handover_to_user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    handover_date DATE,
    handover_notes TEXT,
    handover_approved_by UUID REFERENCES profiles(id),
    handover_approval_date DATE,

    -- Support
    support_contact TEXT,
    documentation_url TEXT,

    -- Cost (if applicable)
    monthly_cost DECIMAL(15,2),
    annual_cost DECIMAL(15,2),

    -- Alerts
    days_until_expiry INTEGER,
    alert_status VARCHAR(20) CHECK (alert_status IN (
        'NONE', 'WARNING', 'CRITICAL', 'EXPIRED'
    )) DEFAULT 'NONE',
    last_alert_sent_at TIMESTAMPTZ,

    -- Additional
    notes TEXT,
    tags TEXT[],

    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id)
);

-- Indexes
CREATE INDEX idx_user_resources_employee ON user_resources(employee_user_id);
CREATE INDEX idx_user_resources_type ON user_resources(resource_type);
CREATE INDEX idx_user_resources_status ON user_resources(status);
CREATE INDEX idx_user_resources_asset ON user_resources(related_asset_id);
CREATE INDEX idx_user_resources_network_device ON user_resources(related_network_device_id);
CREATE INDEX idx_user_resources_contract ON user_resources(related_contract_id);
CREATE INDEX idx_user_resources_handover ON user_resources(handover_status);
CREATE INDEX idx_user_resources_expiry ON user_resources(expiry_date) WHERE status = 'ACTIVE';

-- Expiry calculation trigger
CREATE OR REPLACE FUNCTION calculate_resource_days_until_expiry()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.expiry_date IS NOT NULL THEN
        NEW.days_until_expiry := EXTRACT(DAY FROM (NEW.expiry_date - CURRENT_DATE));

        IF NEW.days_until_expiry < 0 THEN
            NEW.alert_status := 'EXPIRED';
            NEW.status := 'EXPIRED';
        ELSIF NEW.days_until_expiry <= 7 THEN
            NEW.alert_status := 'CRITICAL';
        ELSIF NEW.days_until_expiry <= 30 THEN
            NEW.alert_status := 'WARNING';
        ELSE
            NEW.alert_status := 'NONE';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_resource_expiry_calc
    BEFORE INSERT OR UPDATE ON user_resources
    FOR EACH ROW EXECUTE FUNCTION calculate_resource_days_until_expiry();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_user_resources_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_user_resources_updated_at
    BEFORE UPDATE ON user_resources
    FOR EACH ROW EXECUTE FUNCTION update_user_resources_updated_at();

-- Enable RLS
ALTER TABLE user_resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_resources_authenticated_read" ON user_resources
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "user_resources_authenticated_write" ON user_resources
    FOR ALL USING (auth.role() = 'authenticated');

GRANT ALL ON user_resources TO authenticated;

-- ============================================================================
-- STEP 10: CREATE USEFUL VIEWS
-- ============================================================================

-- View: Employee Asset Allocation (including network devices)
CREATE OR REPLACE VIEW employee_asset_allocation AS
SELECT
    p.id as employee_id,
    p.employee_code,
    p.full_name,
    p.email,
    p.phone,
    p.department,
    p.position,

    -- Physical assets
    COUNT(DISTINCT a.id) as total_assets,
    SUM(CASE WHEN a.category = 'COMPUTER' THEN 1 ELSE 0 END) as computers,
    SUM(CASE WHEN a.category = 'MOBILE' THEN 1 ELSE 0 END) as mobiles,
    SUM(a.purchase_price) as total_asset_value,

    -- Network devices
    COUNT(DISTINCT nd.id) as total_network_devices,
    SUM(CASE WHEN nd.device_type = 'ROUTER' THEN 1 ELSE 0 END) as routers,
    SUM(CASE WHEN nd.device_type = 'SWITCH' THEN 1 ELSE 0 END) as switches,
    SUM(CASE WHEN nd.device_type = 'ACCESS_POINT' THEN 1 ELSE 0 END) as access_points,

    -- User resources
    COUNT(DISTINCT ur.id) as total_resources,
    SUM(CASE WHEN ur.resource_type = 'EMAIL_ACCOUNT' THEN 1 ELSE 0 END) as email_accounts,
    SUM(CASE WHEN ur.resource_type = 'SOFTWARE_LICENSE' THEN 1 ELSE 0 END) as software_licenses,

    MAX(a.assigned_date) as last_asset_assigned_date

FROM profiles p
LEFT JOIN assets a ON p.id = a.assigned_to_user_id
LEFT JOIN network_devices nd ON p.id = nd.assigned_to_user_id
LEFT JOIN user_resources ur ON p.id = ur.employee_user_id
GROUP BY p.id, p.employee_code, p.full_name, p.email, p.phone, p.department, p.position;

-- View: Asset Payment Summary
CREATE OR REPLACE VIEW asset_payment_summary AS
SELECT
    a.id as asset_id,
    a.asset_code,
    a.asset_name,
    a.category,

    COUNT(ap.id) as total_payments,
    SUM(CASE WHEN ap.payment_status = 'PAID' THEN 1 ELSE 0 END) as paid_count,
    SUM(CASE WHEN ap.payment_status = 'PENDING' THEN 1 ELSE 0 END) as pending_count,
    SUM(CASE WHEN ap.payment_status = 'OVERDUE' THEN 1 ELSE 0 END) as overdue_count,

    SUM(CASE WHEN ap.payment_status = 'PAID' THEN ap.amount_vnd ELSE 0 END) as total_paid,
    SUM(CASE WHEN ap.payment_status = 'PENDING' THEN ap.amount_vnd ELSE 0 END) as total_pending,
    SUM(CASE WHEN ap.payment_status = 'OVERDUE' THEN ap.amount_vnd ELSE 0 END) as total_overdue,

    MIN(CASE WHEN ap.payment_status = 'PENDING' THEN ap.due_date END) as next_payment_due,
    MAX(CASE WHEN ap.payment_status = 'PAID' THEN ap.payment_date END) as last_payment_date

FROM assets a
LEFT JOIN asset_payments ap ON a.id = ap.asset_id
GROUP BY a.id, a.asset_code, a.asset_name, a.category;

-- View: Network Device Payment Summary
CREATE OR REPLACE VIEW network_payment_summary AS
SELECT
    nd.id as network_device_id,
    nd.location,
    nd.wifi_name,
    nd.isp_provider,
    nd.device_type,

    COUNT(ap.id) as total_payments,
    SUM(CASE WHEN ap.payment_status = 'PAID' THEN 1 ELSE 0 END) as paid_count,
    SUM(CASE WHEN ap.payment_status = 'PENDING' THEN 1 ELSE 0 END) as pending_count,

    SUM(CASE WHEN ap.payment_status = 'PAID' THEN ap.amount_vnd ELSE 0 END) as total_paid,
    SUM(CASE WHEN ap.payment_status = 'PENDING' THEN ap.amount_vnd ELSE 0 END) as total_pending,

    MIN(CASE WHEN ap.payment_status = 'PENDING' THEN ap.due_date END) as next_payment_due

FROM network_devices nd
LEFT JOIN asset_payments ap ON nd.id = ap.network_device_id
GROUP BY nd.id, nd.location, nd.wifi_name, nd.isp_provider, nd.device_type;

-- View: Contract Relations (assets + network devices)
CREATE OR REPLACE VIEW contract_relations_summary AS
SELECT
    c.id as contract_id,
    c.contract_number,
    c.contract_title,
    c.contract_type,
    c.status as contract_status,
    c.end_date,

    COUNT(DISTINCT acr.asset_id) as total_assets,
    COUNT(DISTINCT ndcr.network_device_id) as total_network_devices,

    array_agg(DISTINCT a.asset_code) FILTER (WHERE a.asset_code IS NOT NULL) as asset_codes,
    array_agg(DISTINCT nd.location) FILTER (WHERE nd.location IS NOT NULL) as network_locations,

    SUM(a.purchase_price) as total_asset_value

FROM contracts c
LEFT JOIN asset_contract_relations acr ON c.id = acr.contract_id
LEFT JOIN network_device_contract_relations ndcr ON c.id = ndcr.contract_id
LEFT JOIN assets a ON acr.asset_id = a.id
LEFT JOIN network_devices nd ON ndcr.network_device_id = nd.id
GROUP BY c.id, c.contract_number, c.contract_title, c.contract_type, c.status, c.end_date;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Summary
DO $$
BEGIN
    RAISE NOTICE '============================================';
    RAISE NOTICE 'CLEAN REBUILD COMPLETE! (REVISED)';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'Tables created/modified:';
    RAISE NOTICE '  ✅ assets (NEW - physical assets only)';
    RAISE NOTICE '  ✅ network_devices (KEPT - extended with profile FKs)';
    RAISE NOTICE '  ✅ asset_contract_relations (NEW)';
    RAISE NOTICE '  ✅ network_device_contract_relations (NEW)';
    RAISE NOTICE '  ✅ asset_payments (NEW - unified for all)';
    RAISE NOTICE '  ✅ user_resources (RECREATED - access rights only)';
    RAISE NOTICE '  ✅ profiles (EXTENDED - employee management)';
    RAISE NOTICE '';
    RAISE NOTICE 'Backups created:';
    RAISE NOTICE '  📦 basic_assets_backup_20251214';
    RAISE NOTICE '  📦 contracts_backup_20251214';
    RAISE NOTICE '  📦 user_resources_backup_20251214';
    RAISE NOTICE '  📦 profiles_backup_20251214';
    RAISE NOTICE '  📦 network_devices_backup_20251214';
    RAISE NOTICE '';
    RAISE NOTICE 'Architecture:';
    RAISE NOTICE '  📦 assets - Physical assets (Computer, Mobile, Printer, etc.)';
    RAISE NOTICE '  📡 network_devices - Network infrastructure (Router, Switch, AP, ISP)';
    RAISE NOTICE '  📄 contracts - All contracts and services';
    RAISE NOTICE '  👤 user_resources - Access rights (Email, Software, VPN, etc.)';
    RAISE NOTICE '  👥 profiles - Employees and users';
    RAISE NOTICE '';
    RAISE NOTICE 'Next steps:';
    RAISE NOTICE '  1. Import employee data to profiles';
    RAISE NOTICE '  2. Import assets data';
    RAISE NOTICE '  3. Link assets/network devices with contracts';
    RAISE NOTICE '  4. Update frontend components';
    RAISE NOTICE '============================================';
END $$;
