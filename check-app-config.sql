-- Check app_config table structure and existing AI configs
-- Run this to see current state before adding new configs

-- 1. Check table structure
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'app_config' 
ORDER BY ordinal_position;

-- 2. Check existing AI-related configs
SELECT config_key, config_value, config_type, is_sensitive, description, created_at
FROM app_config 
WHERE config_key LIKE 'ai%' 
ORDER BY config_key;

-- 3. Check all config keys to avoid conflicts
SELECT config_key, config_type 
FROM app_config 
ORDER BY config_key;