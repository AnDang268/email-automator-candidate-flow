-- ============================================================================
-- BASIC_ASSETS TABLE - Enhanced for Real Data Import
-- Created: 2025-09-30
-- Purpose: Manage all physical/digital assets with technical specs
-- Based on: 8 sheets from KTT-IT-Works Management.xlsx
-- ============================================================================

-- Create basic_assets table
CREATE TABLE IF NOT EXISTS basic_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Core fields
    asset_code VARCHAR(50) UNIQUE NOT NULL,
    asset_name TEXT NOT NULL,
    description TEXT,

    -- Category - CRITICAL for distinguishing 8 asset types
    category VARCHAR(50) NOT NULL CHECK (category IN (
        'COMPUTER',          -- Laptops, PC (sheet 9)
        'SERVER',            -- Server (sheet 3)
        'MOBILE',            -- Mobiles (sheet 10)
        'PRINTER',           -- Printers (sheet 13)
        'CAMERA',            -- Camera (sheet 14)
        'MEETING_EQUIPMENT', -- Thiết bị phòng họp (sheet 12)
        'DIGITAL_ASSET',     -- Tài sản số (sheet 4)
        'SIM_CARD',          -- SIMs (sheet 11)
        'OTHER'              -- Ân Mua thiết bị (sheet 15)
    )),
    subcategory VARCHAR(50),

    -- Location & Assignment
    department VARCHAR(50) NOT NULL,
    location TEXT,
    assigned_to VARCHAR(100),
    assigned_date DATE,

    -- Status
    status VARCHAR(20) NOT NULL CHECK (status IN (
        'ACTIVE', 'MAINTENANCE', 'RETIRED', 'LOST',
        'DAMAGED', 'DISPOSED', 'TRANSFERRED', 'RESERVED', 'IN_STOCK'
    )) DEFAULT 'ACTIVE',

    condition VARCHAR(20) CHECK (condition IN (
        'NEW', 'EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'BROKEN'
    )) DEFAULT 'GOOD',

    -- Purchase Info
    purchase_date DATE,
    purchase_price DECIMAL(15,2),
    supplier TEXT,
    invoice_number VARCHAR(50),

    -- Device Info
    manufacturer TEXT,
    model TEXT,
    serial_number TEXT,

    -- Technical Specifications (NEW - for computers/servers)
    cpu TEXT,
    ram TEXT,
    storage TEXT,
    gpu TEXT,
    os TEXT,
    os_version TEXT,

    -- Network Info (NEW - for network equipment)
    ip_address TEXT,
    mac_address TEXT,
    hostname TEXT,

    -- Mobile/SIM Info (NEW)
    phone_number VARCHAR(20),
    imei VARCHAR(20),
    carrier TEXT,
    data_plan TEXT,

    -- Admin Access (NEW - many assets have passwords!)
    admin_password TEXT, -- ⚠️ Store encrypted via app
    pin_code TEXT, -- ⚠️ Store encrypted via app
    lock_pattern TEXT,
    biometric_enabled BOOLEAN DEFAULT false,

    -- Warranty Info
    warranty_start_date DATE,
    warranty_end_date DATE,
    warranty_provider TEXT,
    warranty_terms TEXT,

    -- Maintenance
    last_maintenance_date DATE,
    next_maintenance_date DATE,
    maintenance_schedule VARCHAR(20) CHECK (maintenance_schedule IN (
        'MONTHLY', 'QUARTERLY', 'SEMI_ANNUAL', 'ANNUAL', 'AS_NEEDED', 'NONE'
    )),

    -- Financial
    monthly_cost DECIMAL(15,2),
    annual_cost DECIMAL(15,2),
    depreciation_rate DECIMAL(5,2),
    current_value DECIMAL(15,2),

    -- Additional Info
    qr_code TEXT,
    barcode TEXT,
    photo_url TEXT,
    related_assets TEXT[],
    notes TEXT,

    -- Alert Support (NEW - for warranty expiry)
    days_until_warranty_expiry INTEGER,
    warranty_alert_status VARCHAR(20) CHECK (warranty_alert_status IN (
        'NONE', 'WARNING', 'CRITICAL', 'EXPIRED'
    )) DEFAULT 'NONE',
    warranty_alert_sent_at TIMESTAMP WITH TIME ZONE,

    -- Audit fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_basic_assets_asset_code ON basic_assets(asset_code);
CREATE INDEX IF NOT EXISTS idx_basic_assets_category ON basic_assets(category);
CREATE INDEX IF NOT EXISTS idx_basic_assets_subcategory ON basic_assets(subcategory);
CREATE INDEX IF NOT EXISTS idx_basic_assets_department ON basic_assets(department);
CREATE INDEX IF NOT EXISTS idx_basic_assets_status ON basic_assets(status);
CREATE INDEX IF NOT EXISTS idx_basic_assets_assigned_to ON basic_assets(assigned_to);
CREATE INDEX IF NOT EXISTS idx_basic_assets_serial ON basic_assets(serial_number);
CREATE INDEX IF NOT EXISTS idx_basic_assets_warranty_end ON basic_assets(warranty_end_date)
    WHERE status = 'ACTIVE';
CREATE INDEX IF NOT EXISTS idx_basic_assets_manufacturer ON basic_assets(manufacturer);
CREATE INDEX IF NOT EXISTS idx_basic_assets_phone ON basic_assets(phone_number);
CREATE INDEX IF NOT EXISTS idx_basic_assets_warranty_alert ON basic_assets(days_until_warranty_expiry)
    WHERE status = 'ACTIVE' AND warranty_end_date IS NOT NULL;

-- Function to calculate days until warranty expiry
CREATE OR REPLACE FUNCTION calculate_warranty_days()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.warranty_end_date IS NOT NULL THEN
        NEW.days_until_warranty_expiry := EXTRACT(DAY FROM (NEW.warranty_end_date - CURRENT_DATE));

        -- Update warranty alert status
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

CREATE TRIGGER trigger_warranty_calc
    BEFORE INSERT OR UPDATE ON basic_assets
    FOR EACH ROW EXECUTE FUNCTION calculate_warranty_days();

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_basic_assets_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_basic_assets_updated_at
    BEFORE UPDATE ON basic_assets
    FOR EACH ROW EXECUTE FUNCTION update_basic_assets_updated_at();

-- Enable RLS
ALTER TABLE basic_assets ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "basic_assets_authenticated_read" ON basic_assets
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "basic_assets_authenticated_insert" ON basic_assets
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "basic_assets_authenticated_update" ON basic_assets
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "basic_assets_authenticated_delete" ON basic_assets
    FOR DELETE USING (
        auth.role() = 'authenticated' AND
        (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin')
    );

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON basic_assets TO authenticated;
GRANT DELETE ON basic_assets TO authenticated;

-- ============================================================================
-- BASIC_ASSETS TABLE CREATED SUCCESSFULLY
-- Ready for real data import from 8 Excel sheets
-- Categories: COMPUTER, SERVER, MOBILE, PRINTER, CAMERA, MEETING_EQUIPMENT, etc.
-- ⚠️ Remember to encrypt passwords/PINs before storing!
-- ============================================================================