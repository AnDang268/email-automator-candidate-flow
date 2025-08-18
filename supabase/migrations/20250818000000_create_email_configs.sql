-- Create email configuration table for direct SMTP sending
-- This allows switching between N8N and direct SMTP methods

-- Create email_configs table
CREATE TABLE IF NOT EXISTS public.email_configs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    config_name TEXT NOT NULL UNIQUE,
    email_method TEXT NOT NULL CHECK (email_method IN ('N8N', 'DIRECT')),
    is_active BOOLEAN DEFAULT false,
    
    -- SMTP Configuration (for DIRECT method)
    smtp_host TEXT,
    smtp_port INTEGER DEFAULT 587,
    smtp_username TEXT,
    smtp_password TEXT, -- Will be encrypted in production
    smtp_from_email TEXT,
    smtp_from_name TEXT,
    smtp_use_tls BOOLEAN DEFAULT true,
    smtp_use_ssl BOOLEAN DEFAULT false,
    
    -- Rate limiting settings
    max_emails_per_hour INTEGER DEFAULT 100,
    max_emails_per_day INTEGER DEFAULT 1000,
    
    -- Template settings
    support_html BOOLEAN DEFAULT true,
    support_plaintext BOOLEAN DEFAULT true,
    
    -- Metadata
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Ensure only one config can be active at a time
CREATE UNIQUE INDEX idx_email_configs_active_unique 
ON public.email_configs (is_active) 
WHERE is_active = true;

-- Create index for performance
CREATE INDEX idx_email_configs_method ON public.email_configs (email_method);
CREATE INDEX idx_email_configs_active ON public.email_configs (is_active);

-- Insert default N8N config (current system)
INSERT INTO public.email_configs (
    config_name,
    email_method,
    is_active,
    description,
    created_at
) VALUES (
    'N8N Webhook (Default)',
    'N8N',
    true,
    'Current N8N webhook-based email system',
    NOW()
) ON CONFLICT (config_name) DO NOTHING;

-- Create function to get active email config
CREATE OR REPLACE FUNCTION public.get_active_email_config()
RETURNS TABLE (
    id UUID,
    config_name TEXT,
    email_method TEXT,
    smtp_host TEXT,
    smtp_port INTEGER,
    smtp_username TEXT,
    smtp_password TEXT,
    smtp_from_email TEXT,
    smtp_from_name TEXT,
    smtp_use_tls BOOLEAN,
    smtp_use_ssl BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ec.id,
        ec.config_name,
        ec.email_method,
        ec.smtp_host,
        ec.smtp_port,
        ec.smtp_username,
        ec.smtp_password,
        ec.smtp_from_email,
        ec.smtp_from_name,
        ec.smtp_use_tls,
        ec.smtp_use_ssl
    FROM public.email_configs ec
    WHERE ec.is_active = true
    LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to switch active config
CREATE OR REPLACE FUNCTION public.switch_email_config(config_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    config_exists BOOLEAN := false;
BEGIN
    -- Check if config exists
    SELECT EXISTS(
        SELECT 1 FROM public.email_configs 
        WHERE id = config_id
    ) INTO config_exists;
    
    IF NOT config_exists THEN
        RAISE EXCEPTION 'Email config not found: %', config_id;
    END IF;
    
    -- Deactivate all configs
    UPDATE public.email_configs SET is_active = false;
    
    -- Activate the specified config
    UPDATE public.email_configs 
    SET is_active = true, updated_at = NOW()
    WHERE id = config_id;
    
    RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add RLS policies
ALTER TABLE public.email_configs ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view all configs
CREATE POLICY "Users can view email configs" ON public.email_configs
    FOR SELECT USING (true);

-- Policy: Only authenticated users can insert/update/delete
CREATE POLICY "Authenticated users can manage email configs" ON public.email_configs
    FOR ALL USING (auth.role() = 'authenticated');

-- Grant permissions
GRANT SELECT ON public.email_configs TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.email_configs TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_active_email_config() TO authenticated;
GRANT EXECUTE ON FUNCTION public.switch_email_config(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.test_smtp_connection(TEXT, INTEGER, TEXT, TEXT, BOOLEAN) TO authenticated;

-- Add comments
COMMENT ON TABLE public.email_configs IS 'Email configuration settings for switching between N8N and direct SMTP';
COMMENT ON FUNCTION public.get_active_email_config() IS 'Get the currently active email configuration';
COMMENT ON FUNCTION public.switch_email_config(UUID) IS 'Switch to a different email configuration';
COMMENT ON FUNCTION public.test_smtp_connection(TEXT, INTEGER, TEXT, TEXT, BOOLEAN) IS 'Test SMTP connection settings';

-- Create function to test SMTP connection
CREATE OR REPLACE FUNCTION public.test_smtp_connection(
    p_host TEXT,
    p_port INTEGER,
    p_username TEXT,
    p_password TEXT,
    p_use_tls BOOLEAN DEFAULT true
) RETURNS JSONB AS $$
BEGIN
    -- This is a placeholder function
    -- In production, this would use an Edge Function to test SMTP
    RETURN jsonb_build_object(
        'success', true,
        'message', 'SMTP connection test would be performed via Edge Function',
        'host', p_host,
        'port', p_port,
        'username', p_username,
        'use_tls', p_use_tls
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
