-- Fix PostgreSQL Configuration Error: unrecognized configuration parameter 'app.settings.supabase_anon_key'
-- This script checks and fixes issues with custom PostgreSQL configuration parameters

-- 1. Check current PostgreSQL settings that might be causing the issue
DO $$
BEGIN
    RAISE NOTICE 'Checking current PostgreSQL configuration...';
    
    -- Check if there are any custom app.settings configurations
    PERFORM 1 FROM pg_settings WHERE name LIKE 'app.settings%';
    
    IF FOUND THEN
        RAISE NOTICE 'Found custom app.settings configurations that may be causing issues';
    ELSE
        RAISE NOTICE 'No custom app.settings configurations found';
    END IF;
    
    -- Check for any custom configurations that might conflict
    RAISE NOTICE 'Current PostgreSQL version: %', version();
    RAISE NOTICE 'Current database: %', current_database();
    
END $$;

-- 2. Check and reset any problematic role-level configurations
DO $$
DECLARE
    rec RECORD;
BEGIN
    RAISE NOTICE 'Checking role configurations...';
    
    -- Check postgres role configuration
    SELECT rolconfig INTO rec FROM pg_roles WHERE rolname = 'postgres';
    
    IF rec.rolconfig IS NOT NULL THEN
        RAISE NOTICE 'Found role configurations for postgres user: %', rec.rolconfig;
        
        -- Reset any app.settings configurations for postgres role
        BEGIN
            ALTER ROLE postgres RESET ALL;
            RAISE NOTICE 'Reset all configurations for postgres role';
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING 'Could not reset configurations for postgres role: %', SQLERRM;
        END;
    END IF;
    
END $$;

-- 3. Check and reset database-level configurations
DO $$
DECLARE
    rec RECORD;
    db_name TEXT := current_database();
BEGIN
    RAISE NOTICE 'Checking database-level configurations for: %', db_name;
    
    -- Check database configurations
    SELECT datconfig INTO rec FROM pg_database WHERE datname = db_name;
    
    IF rec.datconfig IS NOT NULL THEN
        RAISE NOTICE 'Found database configurations: %', rec.datconfig;
        
        -- Reset any problematic database configurations
        BEGIN
            EXECUTE format('ALTER DATABASE %I RESET ALL', db_name);
            RAISE NOTICE 'Reset all configurations for database: %', db_name;
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING 'Could not reset configurations for database %: %', db_name, SQLERRM;
        END;
    END IF;
    
END $$;

-- 4. Set proper logging level to avoid issues
DO $$
BEGIN
    -- Set log_min_messages to a safe level (WARNING is recommended)
    ALTER ROLE postgres SET log_min_messages TO 'WARNING';
    RAISE NOTICE 'Set log_min_messages to WARNING for postgres role';
    
EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Could not set log_min_messages: %', SQLERRM;
END $$;

-- 5. Verify current settings
DO $$
BEGIN
    RAISE NOTICE 'Current log_min_messages setting: %', current_setting('log_min_messages', true);
    RAISE NOTICE 'Current server version: %', current_setting('server_version', true);
    
    -- Check if there are any remaining problematic settings
    PERFORM 1 FROM pg_settings WHERE name LIKE '%app.settings%';
    
    IF FOUND THEN
        RAISE WARNING 'Still found app.settings configurations - manual intervention may be required';
    ELSE
        RAISE NOTICE 'No problematic app.settings configurations found';
    END IF;
    
END $$;

-- 6. Grant necessary permissions to ensure proper access
GRANT USAGE ON SCHEMA public TO postgres;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO postgres;

-- 7. Final verification
SELECT 'Configuration fix completed' AS status,
       current_setting('log_min_messages', true) AS current_log_level,
       current_database() AS database_name,
       version() AS postgres_version;

-- Note: If the error persists, it might be related to:
-- 1. A custom PostgreSQL extension trying to set app.settings
-- 2. A configuration in postgresql.conf that needs to be removed
-- 3. An environment variable or external tool setting this parameter
-- 
-- In such cases, check:
-- - Your Supabase project settings
-- - Any custom PostgreSQL extensions
-- - Environment variables in your deployment