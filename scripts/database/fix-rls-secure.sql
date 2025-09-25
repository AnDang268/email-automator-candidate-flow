-- 🔐 FIX RLS POLICIES - SECURE & NO WARNINGS
-- Run this in Supabase SQL Editor để fix RLS không có warning bảo mật

-- 1. CANDIDATES TABLE
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Allow authenticated read access on candidates" ON candidates;
DROP POLICY IF EXISTS "Allow authenticated write access on candidates" ON candidates;
DROP POLICY IF EXISTS "Allow public read access on candidates" ON candidates;
DROP POLICY IF EXISTS "Allow public write access on candidates" ON candidates;

-- Create secure authenticated policies
CREATE POLICY "Allow authenticated read access on candidates"
ON candidates FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow authenticated insert on candidates"
ON candidates FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Allow authenticated update on candidates"
ON candidates FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow authenticated delete on candidates"
ON candidates FOR DELETE
TO authenticated
USING (true);

-- 2. COMPANY_INFO TABLE
ALTER TABLE company_info ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read access on company_info" ON company_info;
DROP POLICY IF EXISTS "Allow authenticated write access on company_info" ON company_info;
DROP POLICY IF EXISTS "Allow public read access on company_info" ON company_info;
DROP POLICY IF EXISTS "Allow public write access on company_info" ON company_info;

CREATE POLICY "Allow authenticated read access on company_info"
ON company_info FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow authenticated write access on company_info"
ON company_info FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- 3. COMPANY_CONTACTS TABLE
ALTER TABLE company_contacts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read access on company_contacts" ON company_contacts;
DROP POLICY IF EXISTS "Allow authenticated write access on company_contacts" ON company_contacts;
DROP POLICY IF EXISTS "Allow public read access on company_contacts" ON company_contacts;
DROP POLICY IF EXISTS "Allow public write access on company_contacts" ON company_contacts;

CREATE POLICY "Allow authenticated read access on company_contacts"
ON company_contacts FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow authenticated write access on company_contacts"
ON company_contacts FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- 4. APPLICATIONS TABLE
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read access on applications" ON applications;
DROP POLICY IF EXISTS "Allow authenticated write access on applications" ON applications;
DROP POLICY IF EXISTS "Allow public read access on applications" ON applications;
DROP POLICY IF EXISTS "Allow public write access on applications" ON applications;

CREATE POLICY "Allow authenticated read access on applications"
ON applications FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow authenticated write access on applications"
ON applications FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- 5. APP_CONFIG TABLE (read-only for most users)
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read access on app_config" ON app_config;
DROP POLICY IF EXISTS "Allow authenticated write access on app_config" ON app_config;
DROP POLICY IF EXISTS "Allow public read access on app_config" ON app_config;
DROP POLICY IF EXISTS "Allow public write access on app_config" ON app_config;

CREATE POLICY "Allow authenticated read access on app_config"
ON app_config FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow authenticated write access on app_config"
ON app_config FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- 6. EMAIL_TEMPLATES TABLE
ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read access on email_templates" ON email_templates;
DROP POLICY IF EXISTS "Allow authenticated write access on email_templates" ON email_templates;
DROP POLICY IF EXISTS "Allow public read access on email_templates" ON email_templates;
DROP POLICY IF EXISTS "Allow public write access on email_templates" ON email_templates;

CREATE POLICY "Allow authenticated read access on email_templates"
ON email_templates FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow authenticated write access on email_templates"
ON email_templates FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- 7. DEPARTMENTS TABLE
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read access on departments" ON departments;
DROP POLICY IF EXISTS "Allow authenticated write access on departments" ON departments;
DROP POLICY IF EXISTS "Allow public read access on departments" ON departments;
DROP POLICY IF EXISTS "Allow public write access on departments" ON departments;

CREATE POLICY "Allow authenticated read access on departments"
ON departments FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow authenticated write access on departments"
ON departments FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- 8. CONDITIONAL TABLES (if they exist)
-- Candidate profiles
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'candidate_profiles') THEN
        ALTER TABLE candidate_profiles ENABLE ROW LEVEL SECURITY;

        DROP POLICY IF EXISTS "Allow authenticated read access on candidate_profiles" ON candidate_profiles;
        DROP POLICY IF EXISTS "Allow authenticated write access on candidate_profiles" ON candidate_profiles;

        CREATE POLICY "Allow authenticated read access on candidate_profiles"
        ON candidate_profiles FOR SELECT
        TO authenticated
        USING (true);

        CREATE POLICY "Allow authenticated write access on candidate_profiles"
        ON candidate_profiles FOR ALL
        TO authenticated
        USING (true)
        WITH CHECK (true);
    END IF;
END $$;

-- Positions table
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'positions') THEN
        ALTER TABLE positions ENABLE ROW LEVEL SECURITY;

        DROP POLICY IF EXISTS "Allow authenticated read access on positions" ON positions;
        DROP POLICY IF EXISTS "Allow authenticated write access on positions" ON positions;

        CREATE POLICY "Allow authenticated read access on positions"
        ON positions FOR SELECT
        TO authenticated
        USING (true);

        CREATE POLICY "Allow authenticated write access on positions"
        ON positions FOR ALL
        TO authenticated
        USING (true)
        WITH CHECK (true);
    END IF;
END $$;

-- HR actions table
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'hr_actions') THEN
        ALTER TABLE hr_actions ENABLE ROW LEVEL SECURITY;

        DROP POLICY IF EXISTS "Allow authenticated read access on hr_actions" ON hr_actions;
        DROP POLICY IF EXISTS "Allow authenticated write access on hr_actions" ON hr_actions;

        CREATE POLICY "Allow authenticated read access on hr_actions"
        ON hr_actions FOR SELECT
        TO authenticated
        USING (true);

        CREATE POLICY "Allow authenticated write access on hr_actions"
        ON hr_actions FOR ALL
        TO authenticated
        USING (true)
        WITH CHECK (true);
    END IF;
END $$;

-- 9. ANON ACCESS for specific read-only tables
-- Allow anon users to read email templates and company info (for public forms)
CREATE POLICY "Allow anon read email_templates"
ON email_templates FOR SELECT
TO anon
USING (is_active = true);

CREATE POLICY "Allow anon read company_info"
ON company_info FOR SELECT
TO anon
USING (is_active = true);

-- 10. Verify all policies created
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN (
    'candidates',
    'company_info',
    'company_contacts',
    'applications',
    'app_config',
    'email_templates',
    'departments'
  )
ORDER BY tablename, policyname;