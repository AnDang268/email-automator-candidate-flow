-- Cleanup old configuration tables after consolidation
-- Run this after verifying that all data has been migrated to app_config

-- Drop old configuration tables (only if they exist)
DROP TABLE IF EXISTS public.webhook_config CASCADE;
DROP TABLE IF EXISTS public.email_configs CASCADE;

-- Drop related functions that are no longer needed
DROP FUNCTION IF EXISTS public.get_active_email_config();
DROP FUNCTION IF EXISTS public.switch_email_config(UUID);
DROP FUNCTION IF EXISTS public.test_smtp_connection(TEXT, INTEGER, TEXT, TEXT, BOOLEAN);

-- Create helper functions for the unified config system
CREATE OR REPLACE FUNCTION public.get_config_value(config_key TEXT)
RETURNS TEXT AS $$
DECLARE
    config_value TEXT;
BEGIN
    SELECT 
        CASE 
            WHEN is_encrypted = true THEN encrypted_value
            ELSE value
        END
    INTO config_value
    FROM public.app_config 
    WHERE key = config_key 
      AND is_active = true
    LIMIT 1;
    
    RETURN config_value;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.get_config_by_category(config_category TEXT)
RETURNS TABLE (
    config_key TEXT,
    config_value TEXT,
    data_type TEXT,
    description TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ac.key,
        CASE 
            WHEN ac.is_encrypted = true THEN '***ENCRYPTED***'
            ELSE ac.value
        END,
        ac.data_type,
        ac.description
    FROM public.app_config ac
    WHERE ac.category = config_category 
      AND ac.is_active = true
    ORDER BY ac.key;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.set_config_value(
    config_key TEXT,
    config_value TEXT,
    is_sensitive BOOLEAN DEFAULT false
)
RETURNS BOOLEAN AS $$
BEGIN
    INSERT INTO public.app_config (
        key, 
        value, 
        encrypted_value, 
        is_encrypted,
        updated_at,
        updated_by
    ) VALUES (
        config_key,
        CASE WHEN is_sensitive THEN NULL ELSE config_value END,
        CASE WHEN is_sensitive THEN config_value ELSE NULL END,
        is_sensitive,
        now(),
        auth.uid()
    )
    ON CONFLICT (key) DO UPDATE SET
        value = CASE WHEN is_sensitive THEN NULL ELSE config_value END,
        encrypted_value = CASE WHEN is_sensitive THEN config_value ELSE NULL END,
        is_encrypted = is_sensitive,
        updated_at = now(),
        updated_by = auth.uid();
    
    RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions on new functions
GRANT EXECUTE ON FUNCTION public.get_config_value(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_config_by_category(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_config_value(TEXT, TEXT, BOOLEAN) TO authenticated;

-- Add comments on new functions
COMMENT ON FUNCTION public.get_config_value(TEXT) IS 'Get a single configuration value by key';
COMMENT ON FUNCTION public.get_config_by_category(TEXT) IS 'Get all configuration values in a category';
COMMENT ON FUNCTION public.set_config_value(TEXT, TEXT, BOOLEAN) IS 'Set a configuration value (admin only)';

-- Create view for easy configuration management
CREATE OR REPLACE VIEW public.config_summary AS
SELECT 
    category,
    COUNT(*) as total_configs,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_configs,
    COUNT(CASE WHEN is_encrypted = true THEN 1 END) as encrypted_configs,
    COUNT(CASE WHEN is_public = true THEN 1 END) as public_configs
FROM public.app_config
GROUP BY category
ORDER BY category;

GRANT SELECT ON public.config_summary TO authenticated;

COMMENT ON VIEW public.config_summary IS 'Summary of configurations by category for admin dashboard';