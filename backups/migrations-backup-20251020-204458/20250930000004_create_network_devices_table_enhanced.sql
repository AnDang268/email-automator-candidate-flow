-- ============================================================================
-- NETWORK_DEVICES TABLE - Enhanced for Real Data Import
-- Created: 2025-09-30
-- Purpose: Manage network infrastructure with WiFi and admin access
-- Based on: Sheet "Internet, vien thong" from KTT-IT-Works Management.xlsx
-- ============================================================================

-- Create network_devices table
CREATE TABLE IF NOT EXISTS network_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Location & Network Info
    location TEXT NOT NULL,
    ip_address TEXT NOT NULL,
    subnet_mask TEXT,
    gateway TEXT,
    dns_servers TEXT[],

    -- Admin Access
    admin_url TEXT,
    admin_username TEXT NOT NULL,
    admin_password TEXT NOT NULL, -- ⚠️ CRITICAL: Store encrypted via app
    admin_port INTEGER DEFAULT 80,

    -- WiFi Info
    wifi_name TEXT NOT NULL,
    wifi_password TEXT NOT NULL, -- ⚠️ CRITICAL: Store encrypted via app
    wifi_ssid TEXT,
    wifi_channel INTEGER,
    wifi_band VARCHAR(10) CHECK (wifi_band IN ('2.4GHz', '5GHz', 'DUAL')),
    wifi_security VARCHAR(20) CHECK (wifi_security IN ('WPA2', 'WPA3', 'WPA2/WPA3', 'OPEN')),

    -- ISP Info
    isp_provider TEXT NOT NULL,
    service_package TEXT,
    service_plan TEXT,
    bandwidth_download VARCHAR(20),
    bandwidth_upload VARCHAR(20),
    contract_number VARCHAR(50),
    account_number VARCHAR(50),

    -- Device Info
    device_type VARCHAR(20) NOT NULL CHECK (device_type IN (
        'ROUTER', 'SWITCH', 'ACCESS_POINT', 'MODEM', 'FIREWALL', 'GATEWAY', 'OTHER'
    )) DEFAULT 'ROUTER',
    device_model TEXT,
    manufacturer TEXT,
    serial_number TEXT,
    firmware_version TEXT,

    -- Status
    status VARCHAR(20) NOT NULL CHECK (status IN (
        'ACTIVE', 'MAINTENANCE', 'OFFLINE', 'TESTING', 'DECOMMISSIONED'
    )) DEFAULT 'ACTIVE',

    -- Network Configuration
    dhcp_enabled BOOLEAN DEFAULT true,
    dhcp_range_start TEXT,
    dhcp_range_end TEXT,
    mac_filtering_enabled BOOLEAN DEFAULT false,
    mac_address TEXT,

    -- Backup Device
    backup_device_id UUID,
    failover_enabled BOOLEAN DEFAULT false,
    failover_notes TEXT,

    -- Cost & Maintenance
    monthly_cost DECIMAL(15,2),
    annual_cost DECIMAL(15,2),
    installation_date DATE,
    last_maintenance_date DATE,
    next_maintenance_date DATE,
    warranty_end_date DATE,

    -- Performance Tracking
    uptime_percentage DECIMAL(5,2),
    last_downtime_date TIMESTAMP WITH TIME ZONE,
    downtime_reason TEXT,

    -- Additional Info
    notes TEXT,
    technical_notes TEXT,
    related_devices TEXT[],

    -- Audit fields
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_network_devices_location ON network_devices(location);
CREATE INDEX IF NOT EXISTS idx_network_devices_ip ON network_devices(ip_address);
CREATE INDEX IF NOT EXISTS idx_network_devices_wifi_name ON network_devices(wifi_name);
CREATE INDEX IF NOT EXISTS idx_network_devices_isp ON network_devices(isp_provider);
CREATE INDEX IF NOT EXISTS idx_network_devices_device_type ON network_devices(device_type);
CREATE INDEX IF NOT EXISTS idx_network_devices_status ON network_devices(status);
CREATE INDEX IF NOT EXISTS idx_network_devices_mac ON network_devices(mac_address);
CREATE INDEX IF NOT EXISTS idx_network_devices_active ON network_devices(status)
    WHERE status = 'ACTIVE';

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_network_devices_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_network_devices_updated_at
    BEFORE UPDATE ON network_devices
    FOR EACH ROW EXECUTE FUNCTION update_network_devices_updated_at();

-- Enable RLS
ALTER TABLE network_devices ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "network_devices_authenticated_read" ON network_devices
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "network_devices_authenticated_insert" ON network_devices
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "network_devices_authenticated_update" ON network_devices
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "network_devices_authenticated_delete" ON network_devices
    FOR DELETE USING (
        auth.role() = 'authenticated' AND
        (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin')
    );

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON network_devices TO authenticated;
GRANT DELETE ON network_devices TO authenticated;

-- ============================================================================
-- NETWORK_DEVICES TABLE CREATED SUCCESSFULLY
-- Ready for real data import from Excel sheet "Internet, vien thong"
-- ⚠️ CRITICAL: Must encrypt admin_password and wifi_password before storing!
-- ⚠️ Consider masking passwords in UI (show only *****)
-- ⚠️ Add audit log for password access
-- ============================================================================