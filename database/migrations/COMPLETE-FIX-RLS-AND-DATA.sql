-- ============================================
-- COMPLETE FIX: RLS Policies + Sample Data
-- Run this in Supabase SQL Editor
-- ============================================

-- ============================================
-- PART 1: FIX RLS POLICIES
-- ============================================

-- BASIC_ASSETS: Drop old policies
DROP POLICY IF EXISTS "Users can create basic assets" ON basic_assets;
DROP POLICY IF EXISTS "Users can view basic assets" ON basic_assets;
DROP POLICY IF EXISTS "Users can update basic assets" ON basic_assets;
DROP POLICY IF EXISTS "Users can delete basic assets" ON basic_assets;
DROP POLICY IF EXISTS "basic_assets_authenticated_read" ON basic_assets;
DROP POLICY IF EXISTS "basic_assets_authenticated_insert" ON basic_assets;
DROP POLICY IF EXISTS "basic_assets_authenticated_update" ON basic_assets;

-- Create new permissive policies
CREATE POLICY "basic_assets_all_authenticated"
ON basic_assets FOR ALL
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- USER_RESOURCES: Drop old policies
DROP POLICY IF EXISTS "Users can create user resources" ON user_resources;
DROP POLICY IF EXISTS "Users can view user resources" ON user_resources;
DROP POLICY IF EXISTS "Users can update user resources" ON user_resources;
DROP POLICY IF EXISTS "user_resources_authenticated_all" ON user_resources;

-- Create new permissive policy
CREATE POLICY "user_resources_all_authenticated"
ON user_resources FOR ALL
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- CONTRACTS: Drop old policies
DROP POLICY IF EXISTS "Users can create contracts" ON contracts;
DROP POLICY IF EXISTS "Users can view contracts" ON contracts;
DROP POLICY IF EXISTS "contracts_authenticated_all" ON contracts;

-- Create new permissive policy
CREATE POLICY "contracts_all_authenticated"
ON contracts FOR ALL
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- CANDIDATES: Ensure permissive
DROP POLICY IF EXISTS "Users can create candidates" ON candidates;
DROP POLICY IF EXISTS "Users can view candidates" ON candidates;
DROP POLICY IF EXISTS "Users can update candidates" ON candidates;
DROP POLICY IF EXISTS "Users can delete candidates" ON candidates;
DROP POLICY IF EXISTS "candidates_authenticated_all" ON candidates;
DROP POLICY IF EXISTS "candidates_authenticated_read" ON candidates;
DROP POLICY IF EXISTS "candidates_authenticated_insert" ON candidates;
DROP POLICY IF EXISTS "candidates_authenticated_update" ON candidates;
DROP POLICY IF EXISTS "candidates_authenticated_delete" ON candidates;

CREATE POLICY "candidates_all_authenticated"
ON candidates FOR ALL
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- APPLICATIONS: Ensure permissive
DROP POLICY IF EXISTS "Users can create applications" ON applications;
DROP POLICY IF EXISTS "Users can view applications" ON applications;
DROP POLICY IF EXISTS "Users can update applications" ON applications;
DROP POLICY IF EXISTS "applications_authenticated_all" ON applications;

CREATE POLICY "applications_all_authenticated"
ON applications FOR ALL
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================
-- PART 2: CREATE SAMPLE DATA
-- ============================================

-- Sample Candidates
INSERT INTO candidates (full_name, email, phone, source, notes)
VALUES
  ('Nguyễn Văn A', 'nguyenvana@example.com', '0901234567', 'REFERRAL', 'Ứng viên giới thiệu từ nhân viên'),
  ('Trần Thị B', 'tranthib@example.com', '0912345678', 'LINKEDIN', 'Tìm trên LinkedIn'),
  ('Lê Văn C', 'levanc@example.com', '0923456789', 'CAREER_SITE', 'Nộp đơn qua website'),
  ('Phạm Thị D', 'phamthid@example.com', '0934567890', 'REFERRAL', 'Giới thiệu từ bạn bè'),
  ('Hoàng Văn E', 'hoangvane@example.com', '0945678901', 'LINKEDIN', 'Apply qua LinkedIn')
ON CONFLICT (email) DO NOTHING;

-- Sample Applications (assuming candidates were created)
WITH candidate_ids AS (
  SELECT id, email FROM candidates WHERE email IN (
    'nguyenvana@example.com',
    'tranthib@example.com',
    'levanc@example.com',
    'phamthid@example.com',
    'hoangvane@example.com'
  )
)
INSERT INTO applications (candidate_id, position, department, status, priority, hr_handler, notes)
SELECT
  c.id,
  CASE
    WHEN c.email = 'nguyenvana@example.com' THEN 'Software Engineer'
    WHEN c.email = 'tranthib@example.com' THEN 'UI/UX Designer'
    WHEN c.email = 'levanc@example.com' THEN 'Product Manager'
    WHEN c.email = 'phamthid@example.com' THEN 'Full Stack Developer'
    ELSE 'QA Engineer'
  END,
  'IT',
  CASE
    WHEN c.email IN ('nguyenvana@example.com', 'phamthid@example.com') THEN 'PENDING'
    WHEN c.email IN ('tranthib@example.com', 'hoangvane@example.com') THEN 'INTERVIEW'
    ELSE 'PENDING'
  END,
  'NORMAL',
  'HR Team',
  'Sample application for testing'
FROM candidate_ids c
ON CONFLICT DO NOTHING;

-- Sample Basic Assets
INSERT INTO basic_assets (asset_code, asset_name, category, department, status, condition, manufacturer, model, cpu, ram, storage, assigned_to)
VALUES
  ('LAP-001', 'Laptop Dell Latitude 5520', 'COMPUTER', 'IT', 'ACTIVE', 'GOOD', 'Dell', 'Latitude 5520', 'Intel Core i5', '16GB', '512GB SSD', 'Nguyễn Văn A'),
  ('LAP-002', 'Laptop MacBook Pro', 'COMPUTER', 'Design', 'ACTIVE', 'EXCELLENT', 'Apple', 'MacBook Pro 14"', 'M2 Pro', '16GB', '512GB SSD', 'Trần Thị B'),
  ('LAP-003', 'Laptop Lenovo ThinkPad', 'COMPUTER', 'Marketing', 'ACTIVE', 'GOOD', 'Lenovo', 'ThinkPad X1', 'Intel Core i7', '32GB', '1TB SSD', 'Lê Văn C'),
  ('MOB-001', 'iPhone 13 Pro', 'MOBILE', 'Sales', 'ACTIVE', 'GOOD', 'Apple', 'iPhone 13 Pro', NULL, NULL, '256GB', 'Phạm Thị D'),
  ('MOB-002', 'Samsung Galaxy S22', 'MOBILE', 'HR', 'ACTIVE', 'GOOD', 'Samsung', 'Galaxy S22', NULL, NULL, '128GB', 'Hoàng Văn E'),
  ('PRT-001', 'Máy in HP LaserJet', 'PRINTER', 'Admin', 'ACTIVE', 'GOOD', 'HP', 'LaserJet Pro M404dn', NULL, NULL, NULL, NULL)
ON CONFLICT (asset_code) DO NOTHING;

-- ============================================
-- PART 3: VERIFY
-- ============================================

-- Check candidates
SELECT 'Candidates' as table_name, COUNT(*) as record_count FROM candidates;

-- Check applications
SELECT 'Applications' as table_name, COUNT(*) as record_count FROM applications;

-- Check assets
SELECT 'Basic Assets' as table_name, COUNT(*) as record_count FROM basic_assets;

-- Check RLS policies
SELECT
  tablename,
  policyname,
  permissive,
  cmd
FROM pg_policies
WHERE tablename IN ('basic_assets', 'user_resources', 'contracts', 'candidates', 'applications')
ORDER BY tablename, policyname;

-- ============================================
-- DONE!
-- ============================================
SELECT '✅ Migration complete! Check the results above.' as status;
