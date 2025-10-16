-- ============================================================================
-- CONTRACTS TABLE - Enhanced for Real Data Import
-- Created: 2025-09-30
-- Purpose: Manage contracts with admin access and alert support
-- Based on: Real data from KTT-IT-Works Management.xlsx
-- ============================================================================

-- Create contracts table with enhanced fields
CREATE TABLE IF NOT EXISTS contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Core fields
    contract_number VARCHAR(50) UNIQUE NOT NULL,
    contract_title TEXT NOT NULL,
    description TEXT,
    contract_type VARCHAR(20) NOT NULL CHECK (contract_type IN (
        'PURCHASE', 'SERVICE', 'MAINTENANCE', 'LEASE', 'SUPPORT', 'HOSTING', 'DOMAIN', 'OTHER'
    )) DEFAULT 'SERVICE',

    -- Partner/Vendor info
    counterparty_name TEXT NOT NULL,
    counterparty_contact TEXT,

    -- Location and Department
    department VARCHAR(50) NOT NULL DEFAULT 'IT',
    location TEXT,

    -- Status
    status VARCHAR(20) NOT NULL CHECK (status IN (
        'DRAFT', 'ACTIVE', 'EXPIRED', 'CANCELLED', 'COMPLETED', 'PENDING_RENEWAL'
    )) DEFAULT 'ACTIVE',

    -- Financial info
    contract_value DECIMAL(15,2),
    currency VARCHAR(10) DEFAULT 'VND',
    payment_terms TEXT,
    payment_schedule VARCHAR(20) CHECK (payment_schedule IN (
        'MONTHLY', 'QUARTERLY', 'YEARLY', 'ONE_TIME', 'OTHER'
    )),

    -- Dates
    start_date DATE,
    end_date DATE,

    -- Renewal
    auto_renewal BOOLEAN DEFAULT false,
    renewal_period INTEGER,
    renewal_notice_days INTEGER DEFAULT 30,

    -- Admin Access (NEW - from real data Note fields)
    admin_url TEXT,
    admin_username TEXT,
    admin_password TEXT, -- ⚠️ Store encrypted via app
    ftp_url TEXT,
    ftp_username TEXT,
    ftp_password TEXT, -- ⚠️ Store encrypted via app

    -- Technical Info (NEW - from real data)
    ip_addresses TEXT[],
    dns_config TEXT,
    nameservers TEXT[],

    -- Additional info
    terms_conditions TEXT,
    related_assets TEXT[],
    attachment_urls TEXT[],
    notes TEXT,

    -- Alert Support (NEW - for expiry alerts)
    days_until_expiry INTEGER,
    alert_status VARCHAR(20) CHECK (alert_status IN (
        'NONE', 'WARNING', 'CRITICAL', 'EXPIRED'
    )) DEFAULT 'NONE',
    last_alert_sent_at TIMESTAMP WITH TIME ZONE,
    next_alert_date DATE,

    -- Audit fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_contracts_contract_number ON contracts(contract_number);
CREATE INDEX IF NOT EXISTS idx_contracts_contract_type ON contracts(contract_type);
CREATE INDEX IF NOT EXISTS idx_contracts_department ON contracts(department);
CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts(status);
CREATE INDEX IF NOT EXISTS idx_contracts_end_date ON contracts(end_date);
CREATE INDEX IF NOT EXISTS idx_contracts_active_expiry ON contracts(status, end_date)
    WHERE status = 'ACTIVE';
CREATE INDEX IF NOT EXISTS idx_contracts_counterparty ON contracts(counterparty_name);
CREATE INDEX IF NOT EXISTS idx_contracts_alert_status ON contracts(alert_status);
CREATE INDEX IF NOT EXISTS idx_contracts_expiring_soon ON contracts(days_until_expiry)
    WHERE status = 'ACTIVE' AND days_until_expiry IS NOT NULL;

-- Function to calculate days until expiry
CREATE OR REPLACE FUNCTION calculate_contract_days_until_expiry()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.end_date IS NOT NULL THEN
        NEW.days_until_expiry := EXTRACT(DAY FROM (NEW.end_date - CURRENT_DATE));

        -- Update alert status
        IF NEW.days_until_expiry < 0 THEN
            NEW.alert_status := 'EXPIRED';
        ELSIF NEW.days_until_expiry <= 7 THEN
            NEW.alert_status := 'CRITICAL';
        ELSIF NEW.days_until_expiry <= 30 THEN
            NEW.alert_status := 'WARNING';
        ELSE
            NEW.alert_status := 'NONE';
        END IF;

        -- Calculate next alert date
        IF NEW.days_until_expiry > 30 THEN
            NEW.next_alert_date := NEW.end_date - INTERVAL '30 days';
        ELSIF NEW.days_until_expiry > 7 THEN
            NEW.next_alert_date := NEW.end_date - INTERVAL '7 days';
        ELSIF NEW.days_until_expiry > 0 THEN
            NEW.next_alert_date := NEW.end_date - INTERVAL '1 day';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_contracts_expiry_calc
    BEFORE INSERT OR UPDATE ON contracts
    FOR EACH ROW EXECUTE FUNCTION calculate_contract_days_until_expiry();

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_contracts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_contracts_updated_at
    BEFORE UPDATE ON contracts
    FOR EACH ROW EXECUTE FUNCTION update_contracts_updated_at();

-- Enable RLS
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "contracts_authenticated_read" ON contracts
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "contracts_authenticated_insert" ON contracts
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "contracts_authenticated_update" ON contracts
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "contracts_authenticated_delete" ON contracts
    FOR DELETE USING (
        auth.role() = 'authenticated' AND
        (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin')
    );

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON contracts TO authenticated;
GRANT DELETE ON contracts TO authenticated;

-- ============================================================================
-- CONTRACTS TABLE CREATED SUCCESSFULLY
-- Ready for real data import from KTT-IT-Works Management.xlsx
-- ⚠️ Remember to encrypt passwords before storing!
-- ============================================================================