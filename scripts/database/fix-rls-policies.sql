-- 🔧 Fix RLS Policies để enable CRUD operations
-- Run this in Supabase SQL Editor

-- 1. Enable RLS but allow public access for development
-- Candidates table
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access on candidates" ON candidates;
DROP POLICY IF EXISTS "Allow public write access on candidates" ON candidates;

CREATE POLICY "Allow public read access on candidates"
ON candidates FOR SELECT
TO public
USING (true);

CREATE POLICY "Allow public write access on candidates"
ON candidates FOR ALL
TO public
USING (true)
WITH CHECK (true);

-- 2. Company info table
ALTER TABLE company_info ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access on company_info" ON company_info;
DROP POLICY IF EXISTS "Allow public write access on company_info" ON company_info;

CREATE POLICY "Allow public read access on company_info"
ON company_info FOR SELECT
TO public
USING (true);

CREATE POLICY "Allow public write access on company_info"
ON company_info FOR ALL
TO public
USING (true)
WITH CHECK (true);

-- 3. Company contacts table
ALTER TABLE company_contacts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access on company_contacts" ON company_contacts;
DROP POLICY IF EXISTS "Allow public write access on company_contacts" ON company_contacts;

CREATE POLICY "Allow public read access on company_contacts"
ON company_contacts FOR SELECT
TO public
USING (true);

CREATE POLICY "Allow public write access on company_contacts"
ON company_contacts FOR ALL
TO public
USING (true)
WITH CHECK (true);

-- 4. Applications table
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access on applications" ON applications;
DROP POLICY IF EXISTS "Allow public write access on applications" ON applications;

CREATE POLICY "Allow public read access on applications"
ON applications FOR SELECT
TO public
USING (true);

CREATE POLICY "Allow public write access on applications"
ON applications FOR ALL
TO public
USING (true)
WITH CHECK (true);

-- 5. App config table
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access on app_config" ON app_config;
DROP POLICY IF EXISTS "Allow public write access on app_config" ON app_config;

CREATE POLICY "Allow public read access on app_config"
ON app_config FOR SELECT
TO public
USING (true);

CREATE POLICY "Allow public write access on app_config"
ON app_config FOR ALL
TO public
USING (true)
WITH CHECK (true);

-- 6. Email templates table
ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access on email_templates" ON email_templates;
DROP POLICY IF EXISTS "Allow public write access on email_templates" ON email_templates;

CREATE POLICY "Allow public read access on email_templates"
ON email_templates FOR SELECT
TO public
USING (true);

CREATE POLICY "Allow public write access on email_templates"
ON email_templates FOR ALL
TO public
USING (true)
WITH CHECK (true);

-- 7. Departments table
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access on departments" ON departments;
DROP POLICY IF EXISTS "Allow public write access on departments" ON departments;

CREATE POLICY "Allow public read access on departments"
ON departments FOR SELECT
TO public
USING (true);

CREATE POLICY "Allow public write access on departments"
ON departments FOR ALL
TO public
USING (true)
WITH CHECK (true);

-- 8. Candidate profiles table (if exists)
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'candidate_profiles') THEN
        ALTER TABLE candidate_profiles ENABLE ROW LEVEL SECURITY;

        DROP POLICY IF EXISTS "Allow public read access on candidate_profiles" ON candidate_profiles;
        DROP POLICY IF EXISTS "Allow public write access on candidate_profiles" ON candidate_profiles;

        CREATE POLICY "Allow public read access on candidate_profiles"
        ON candidate_profiles FOR SELECT
        TO public
        USING (true);

        CREATE POLICY "Allow public write access on candidate_profiles"
        ON candidate_profiles FOR ALL
        TO public
        USING (true)
        WITH CHECK (true);
    END IF;
END $$;

-- 9. Positions table (if exists)
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'positions') THEN
        ALTER TABLE positions ENABLE ROW LEVEL SECURITY;

        DROP POLICY IF EXISTS "Allow public read access on positions" ON positions;
        DROP POLICY IF EXISTS "Allow public write access on positions" ON positions;

        CREATE POLICY "Allow public read access on positions"
        ON positions FOR SELECT
        TO public
        USING (true);

        CREATE POLICY "Allow public write access on positions"
        ON positions FOR ALL
        TO public
        USING (true)
        WITH CHECK (true);
    END IF;
END $$;

-- 10. HR actions table (for logging)
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'hr_actions') THEN
        ALTER TABLE hr_actions ENABLE ROW LEVEL SECURITY;

        DROP POLICY IF EXISTS "Allow public read access on hr_actions" ON hr_actions;
        DROP POLICY IF EXISTS "Allow public write access on hr_actions" ON hr_actions;

        CREATE POLICY "Allow public read access on hr_actions"
        ON hr_actions FOR SELECT
        TO public
        USING (true);

        CREATE POLICY "Allow public write access on hr_actions"
        ON hr_actions FOR ALL
        TO public
        USING (true)
        WITH CHECK (true);
    END IF;
END $$;

-- Verify all policies are created
SELECT schemaname, tablename, policyname, permissive, roles, cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('candidates', 'company_info', 'company_contacts', 'applications', 'app_config', 'email_templates', 'departments')
ORDER BY tablename, policyname;