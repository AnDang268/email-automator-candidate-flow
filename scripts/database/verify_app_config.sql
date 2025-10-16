-- Run this in Supabase Dashboard SQL Editor to verify app_config table

-- 1. Check if table exists
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'app_config'
) as table_exists;

-- 2. Show table structure
\d public.app_config;

-- 3. Count records
SELECT 'Total records: ' || COUNT(*)::text as status FROM public.app_config;

-- 4. Show sample data
SELECT 
    key, 
    LEFT(value, 50) as value_preview,
    category, 
    data_type, 
    is_public, 
    is_active,
    created_at
FROM public.app_config 
ORDER BY created_at DESC
LIMIT 5;