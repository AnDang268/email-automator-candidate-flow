-- ============================================================================
-- USER_RESOURCES TABLE - Enhanced for Real Data Import
-- Created: 2025-09-30
-- Purpose: Manage user resources with full lifecycle including handover
-- Based on: 5 sheets from KTT-IT-Works Management.xlsx
-- Source sheets: Email Tflexvn, Misa Amis, Workspace, Email KTT, SIMs
-- ============================================================================

-- Create user_resources table
CREATE TABLE IF NOT EXISTS user_resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- User Info
    employee_id VARCHAR(20) NOT NULL,
    employee_name TEXT NOT NULL,
    department VARCHAR(50) NOT NULL,
    position TEXT,
    manager_name TEXT,

    -- Resource Info
    resource_type VARCHAR(30) NOT NULL CHECK (resource_type IN (
        'EMAIL_ACCOUNT',
        'SOFTWARE_LICENSE',
        'CLOUD_SERVICE',
        'HARDWARE_DEVICE',
        'SYSTEM_ACCESS',
        'APPLICATION_ACCESS',
        'DATABASE_ACCESS',
        'NETWORK_ACCESS',
        'SIM_CARD',
        'OTHER'
    )),
    resource_name TEXT NOT NULL,
    resource_description TEXT,

    -- Access Info
    username VARCHAR(100),
    email_assigned TEXT,
    password TEXT, -- ⚠️ NEW - Store encrypted via app (many sheets have passwords!)
    access_level VARCHAR(20) CHECK (access_level IN ('READ', 'WRITE', 'ADMIN', 'FULL', 'LIMITED')),
    permissions TEXT[],

    -- Device/License Info
    device_serial VARCHAR(100),
    license_key TEXT, -- ⚠️ Store encrypted via app
    software_version VARCHAR(50),
    license_type VARCHAR(20) CHECK (license_type IN ('PERPETUAL', 'SUBSCRIPTION', 'TRIAL', 'EDUCATIONAL')),

    -- SIM Card Info (NEW)
    phone_number VARCHAR(20),
    imei VARCHAR(20),
    carrier TEXT,
    data_plan TEXT,

    -- Dates
    allocated_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expiry_date DATE,
    installation_date DATE,
    activation_date DATE,

    -- Status
    status VARCHAR(20) NOT NULL CHECK (status IN (
        'ACTIVE', 'INACTIVE', 'EXPIRED', 'REVOKED', 'PENDING', 'SUSPENDED'
    )) DEFAULT 'ACTIVE',

    -- Handover Info (Important for Vietnamese workflow!)
    handover_status VARCHAR(20) CHECK (handover_status IN (
        'NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'NA'
    )) DEFAULT 'NOT_STARTED',
    handover_to_employee_id VARCHAR(20),
    handover_to_employee_name TEXT,
    handover_date DATE,
    handover_notes TEXT,
    handover_approved_by TEXT,
    handover_approval_date DATE,

    -- Support
    it_support_contact TEXT,
    documentation_url TEXT,
    support_url TEXT,
    backup_contact TEXT,

    -- Cost
    monthly_cost DECIMAL(15,2),
    annual_cost DECIMAL(15,2),
    currency VARCHAR(10) DEFAULT 'VND',
    cost_center VARCHAR(50),
    billing_account TEXT,

    -- Usage Tracking
    last_used_date DATE,
    usage_count INTEGER DEFAULT 0,
    concurrent_users INTEGER,

    -- Additional Info
    notes TEXT,
    tags TEXT[],
    related_resources TEXT[],

    -- Alert Support (NEW - for expiry alerts)
    days_until_expiry INTEGER,
    alert_status VARCHAR(20) CHECK (alert_status IN (
        'NONE', 'WARNING', 'CRITICAL', 'EXPIRED'
    )) DEFAULT 'NONE',
    last_alert_sent_at TIMESTAMP WITH TIME ZONE,

    -- Audit fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_user_resources_employee_id ON user_resources(employee_id);
CREATE INDEX IF NOT EXISTS idx_user_resources_employee_name ON user_resources(employee_name);
CREATE INDEX IF NOT EXISTS idx_user_resources_department ON user_resources(department);
CREATE INDEX IF NOT EXISTS idx_user_resources_resource_type ON user_resources(resource_type);
CREATE INDEX IF NOT EXISTS idx_user_resources_status ON user_resources(status);
CREATE INDEX IF NOT EXISTS idx_user_resources_allocated_date ON user_resources(allocated_date);
CREATE INDEX IF NOT EXISTS idx_user_resources_expiry_date ON user_resources(expiry_date);
CREATE INDEX IF NOT EXISTS idx_user_resources_handover_status ON user_resources(handover_status);
CREATE INDEX IF NOT EXISTS idx_user_resources_phone ON user_resources(phone_number);
CREATE INDEX IF NOT EXISTS idx_user_resources_expiring_soon ON user_resources(status, expiry_date)
    WHERE status = 'ACTIVE' AND expiry_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_user_resources_alert ON user_resources(days_until_expiry)
    WHERE status = 'ACTIVE' AND expiry_date IS NOT NULL;

-- Function to calculate days until expiry
CREATE OR REPLACE FUNCTION calculate_resource_days_until_expiry()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.expiry_date IS NOT NULL THEN
        NEW.days_until_expiry := EXTRACT(DAY FROM (NEW.expiry_date - CURRENT_DATE));

        -- Update alert status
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

-- Create updated_at trigger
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

-- Create RLS policies
CREATE POLICY "user_resources_authenticated_read" ON user_resources
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "user_resources_authenticated_insert" ON user_resources
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "user_resources_authenticated_update" ON user_resources
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "user_resources_authenticated_delete" ON user_resources
    FOR DELETE USING (
        auth.role() = 'authenticated' AND
        (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin')
    );

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON user_resources TO authenticated;
GRANT DELETE ON user_resources TO authenticated;

-- ============================================================================
-- USER_RESOURCES TABLE CREATED SUCCESSFULLY
-- Ready for real data import from 5 Excel sheets
-- Features: Full handover workflow, cost tracking, alert support
-- ⚠️ Remember to encrypt passwords/license_keys before storing!
-- ============================================================================