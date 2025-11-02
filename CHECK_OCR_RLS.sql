-- CHECK OCR RLS POLICIES
-- Run in Supabase SQL Editor

-- 1. Check if RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename IN ('ocr_provider_configs', 'ocr_instance_configs');

-- 2. List all policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename IN ('ocr_provider_configs', 'ocr_instance_configs')
ORDER BY tablename, policyname;

-- 3. Test SELECT from ocr_instance_configs
SELECT COUNT(*) as instance_count 
FROM ocr_instance_configs;

-- 4. Test SELECT from ocr_provider_configs  
SELECT COUNT(*) as provider_count 
FROM ocr_provider_configs;

-- 5. Test JOIN
SELECT 
  i.id,
  i.instance_name,
  i.provider_config_id,
  i.enabled,
  p.provider_id,
  p.provider_name,
  p.display_name
FROM ocr_instance_configs i
LEFT JOIN ocr_provider_configs p ON i.provider_config_id = p.id
LIMIT 5;

-- 6. Check user role
SELECT 
  auth.uid() as user_id,
  p.role,
  p.email
FROM profiles p
WHERE p.id = auth.uid();
