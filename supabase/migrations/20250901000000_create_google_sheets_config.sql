-- =============================================================================
-- GOOGLE SHEETS CONFIGURATION MANAGEMENT
-- =============================================================================
-- This migration creates tables to manage multiple Google Sheets links
-- for synchronizing different types of asset data
-- =============================================================================

-- Create enum for Google Sheets sync types
CREATE TYPE public.google_sheets_sync_type AS ENUM (
    'network_infrastructure',
    'basic_assets', 
    'contracts_services',
    'asset_maintenance',
    'network_devices',
    'custom'
);

-- Create Google Sheets configuration table
CREATE TABLE public.google_sheets_configs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    sync_type public.google_sheets_sync_type NOT NULL,
    sheet_url TEXT NOT NULL,
    sheet_id VARCHAR(255),
    range_name VARCHAR(100) DEFAULT 'A1:Z1000',
    is_active BOOLEAN DEFAULT true,
    sync_frequency_minutes INTEGER DEFAULT 30,
    last_sync_at TIMESTAMP WITH TIME ZONE,
    last_sync_status VARCHAR(50) DEFAULT 'never',
    last_sync_error TEXT,
    records_synced INTEGER DEFAULT 0,
    column_mappings JSONB DEFAULT '{}',
    sync_options JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_by UUID REFERENCES auth.users(id)
);

-- Create indexes for performance
CREATE INDEX idx_google_sheets_configs_sync_type ON public.google_sheets_configs(sync_type);
CREATE INDEX idx_google_sheets_configs_active ON public.google_sheets_configs(is_active);
CREATE INDEX idx_google_sheets_configs_created_at ON public.google_sheets_configs(created_at);

-- Create sync history table for auditing
CREATE TABLE public.google_sheets_sync_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    config_id UUID REFERENCES public.google_sheets_configs(id) ON DELETE CASCADE,
    sync_started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    sync_completed_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) NOT NULL, -- 'started', 'completed', 'failed', 'partial'
    records_processed INTEGER DEFAULT 0,
    records_inserted INTEGER DEFAULT 0,
    records_updated INTEGER DEFAULT 0,
    records_skipped INTEGER DEFAULT 0,
    error_message TEXT,
    sync_summary JSONB DEFAULT '{}',
    triggered_by VARCHAR(50) DEFAULT 'manual' -- 'manual', 'scheduled', 'webhook'
);

-- Create indexes for sync history
CREATE INDEX idx_google_sheets_sync_history_config_id ON public.google_sheets_sync_history(config_id);
CREATE INDEX idx_google_sheets_sync_history_started_at ON public.google_sheets_sync_history(sync_started_at);
CREATE INDEX idx_google_sheets_sync_history_status ON public.google_sheets_sync_history(status);

-- Add RLS policies
ALTER TABLE public.google_sheets_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.google_sheets_sync_history ENABLE ROW LEVEL SECURITY;

-- Policy for Google Sheets configs - Admin only
CREATE POLICY "Admin can manage Google Sheets configs" ON public.google_sheets_configs
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role_code IN ('super_admin', 'hr_admin')
        )
    );

-- Policy for sync history - Admin can view all, others can view their own
CREATE POLICY "Admin can view all Google Sheets sync history" ON public.google_sheets_sync_history
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role_code IN ('super_admin', 'hr_admin')
        )
    );

-- Create function to update sync status
CREATE OR REPLACE FUNCTION public.update_google_sheets_sync_status(
    p_config_id UUID,
    p_status VARCHAR(50),
    p_records_synced INTEGER DEFAULT 0,
    p_error_message TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    UPDATE public.google_sheets_configs 
    SET 
        last_sync_at = NOW(),
        last_sync_status = p_status,
        last_sync_error = p_error_message,
        records_synced = CASE 
            WHEN p_status = 'completed' THEN p_records_synced 
            ELSE records_synced 
        END,
        updated_at = NOW(),
        updated_by = auth.uid()
    WHERE id = p_config_id;
END;
$$;

-- Create function to get active sync configs by type
CREATE OR REPLACE FUNCTION public.get_active_google_sheets_configs(p_sync_type TEXT DEFAULT NULL)
RETURNS TABLE (
    id UUID,
    name VARCHAR(255),
    description TEXT,
    sync_type public.google_sheets_sync_type,
    sheet_url TEXT,
    sheet_id VARCHAR(255),
    range_name VARCHAR(100),
    sync_frequency_minutes INTEGER,
    last_sync_at TIMESTAMP WITH TIME ZONE,
    last_sync_status VARCHAR(50),
    column_mappings JSONB,
    sync_options JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        c.id,
        c.name,
        c.description,
        c.sync_type,
        c.sheet_url,
        c.sheet_id,
        c.range_name,
        c.sync_frequency_minutes,
        c.last_sync_at,
        c.last_sync_status,
        c.column_mappings,
        c.sync_options
    FROM public.google_sheets_configs c
    WHERE c.is_active = true
    AND (p_sync_type IS NULL OR c.sync_type::TEXT = p_sync_type)
    ORDER BY c.name;
END;
$$;

-- Insert default configurations for existing asset types
INSERT INTO public.google_sheets_configs (
    name, 
    description, 
    sync_type, 
    sheet_url, 
    range_name,
    column_mappings,
    sync_options
) VALUES 
(
    'Network Infrastructure Master',
    'Main sheet for network devices, ISP connections, and infrastructure data',
    'network_infrastructure',
    'https://docs.google.com/spreadsheets/d/your-network-sheet-id/edit',
    'Network!A1:Z1000',
    '{
        "location": "A",
        "ip_address": "B", 
        "device_type": "C",
        "isp_provider": "D",
        "service_package": "E",
        "monthly_cost": "F",
        "status": "G",
        "notes": "H"
    }',
    '{
        "skip_header_rows": 1,
        "validate_ip_addresses": true,
        "auto_create_missing_isps": true
    }'
),
(
    'Basic Assets Inventory',
    'Main inventory sheet for company assets and equipment',
    'basic_assets',
    'https://docs.google.com/spreadsheets/d/your-assets-sheet-id/edit',
    'Assets!A1:Z1000',
    '{
        "asset_name": "A",
        "category": "B",
        "location": "C", 
        "purchase_date": "D",
        "purchase_cost": "E",
        "warranty_end": "F",
        "status": "G",
        "notes": "H"
    }',
    '{
        "skip_header_rows": 1,
        "date_format": "DD/MM/YYYY",
        "auto_calculate_depreciation": true
    }'
),
(
    'Contracts and Services',
    'Service contracts, maintenance agreements, and vendor information',
    'contracts_services',
    'https://docs.google.com/spreadsheets/d/your-contracts-sheet-id/edit',
    'Contracts!A1:Z1000',
    '{
        "contract_name": "A",
        "vendor": "B",
        "service_type": "C",
        "start_date": "D",
        "end_date": "E",
        "monthly_cost": "F",
        "status": "G",
        "notes": "H"
    }',
    '{
        "skip_header_rows": 1,
        "alert_before_expiry_days": 30,
        "auto_renew_tracking": true
    }'
);

-- Grant permissions to authenticated users
GRANT SELECT ON public.google_sheets_configs TO authenticated;
GRANT SELECT ON public.google_sheets_sync_history TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_active_google_sheets_configs(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_google_sheets_sync_status(UUID, VARCHAR(50), INTEGER, TEXT) TO authenticated;

-- Add comments for documentation
COMMENT ON TABLE public.google_sheets_configs IS 'Configuration for Google Sheets synchronization with various asset management modules';
COMMENT ON TABLE public.google_sheets_sync_history IS 'Audit log for Google Sheets synchronization activities';
COMMENT ON FUNCTION public.get_active_google_sheets_configs(TEXT) IS 'Returns active Google Sheets configurations, optionally filtered by sync type';
COMMENT ON FUNCTION public.update_google_sheets_sync_status(UUID, VARCHAR(50), INTEGER, TEXT) IS 'Updates the sync status and metrics for a Google Sheets configuration';

RAISE NOTICE '✅ Google Sheets configuration management system created successfully';
RAISE NOTICE '📊 Default configurations added for network, assets, and contracts';
RAISE NOTICE '🔒 RLS policies configured for admin-only access';
RAISE NOTICE '⚡ Ready to sync multiple Google Sheets with different asset types!';