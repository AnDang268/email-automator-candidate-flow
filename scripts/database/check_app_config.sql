-- Check if app_config table exists and show its structure
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'app_config' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Also check if any data was migrated
SELECT COUNT(*) as total_records FROM public.app_config;

-- Show sample records if any exist
SELECT key, category, data_type, is_public, is_active 
FROM public.app_config 
LIMIT 10;