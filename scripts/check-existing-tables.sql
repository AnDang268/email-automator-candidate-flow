-- Check which tables already exist
SELECT
    tablename,
    schemaname
FROM pg_tables
WHERE schemaname = 'public'
    AND tablename IN ('assets', 'basic_assets', 'network_devices', 'user_resources', 'contracts', 'profiles')
ORDER BY tablename;

-- Check if assets table exists and its structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
    AND table_name = 'assets'
ORDER BY ordinal_position;
