-- 🚀 DISABLE RLS FOR DEVELOPMENT (Tạm thời để test)
-- Run trong Supabase SQL Editor để tạm thời disable RLS cho development

-- OPTION 1: Completely disable RLS for development
ALTER TABLE candidates DISABLE ROW LEVEL SECURITY;
ALTER TABLE company_info DISABLE ROW LEVEL SECURITY;
ALTER TABLE company_contacts DISABLE ROW LEVEL SECURITY;
ALTER TABLE applications DISABLE ROW LEVEL SECURITY;
ALTER TABLE departments DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_templates DISABLE ROW LEVEL SECURITY;

-- Conditional disable for tables that might exist
DO $$
BEGIN
    -- Disable RLS for candidate_profiles if it exists
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'candidate_profiles') THEN
        ALTER TABLE candidate_profiles DISABLE ROW LEVEL SECURITY;
    END IF;

    -- Disable RLS for positions if it exists
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'positions') THEN
        ALTER TABLE positions DISABLE ROW LEVEL SECURITY;
    END IF;

    -- Disable RLS for hr_actions if it exists
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'hr_actions') THEN
        ALTER TABLE hr_actions DISABLE ROW LEVEL SECURITY;
    END IF;
END $$;

-- Keep app_config with limited RLS for security
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow anon read app_config" ON app_config;
CREATE POLICY "Allow anon read app_config"
ON app_config FOR SELECT
TO anon, authenticated
USING (is_public = true OR category IN ('email', 'company'));

-- Verify RLS status
SELECT
    schemaname,
    tablename,
    rowsecurity as rls_enabled,
    (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = t.tablename) as policy_count
FROM pg_tables t
WHERE schemaname = 'public'
  AND tablename IN (
    'candidates',
    'company_info',
    'company_contacts',
    'applications',
    'departments',
    'email_templates',
    'candidate_profiles',
    'positions',
    'hr_actions',
    'app_config'
  )
ORDER BY tablename;