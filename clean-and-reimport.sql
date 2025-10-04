-- Clean incorrect data and prepare for reimport
-- Run in Supabase SQL Editor

-- ============================================
-- STEP 1: BACKUP CURRENT DATA (OPTIONAL)
-- ============================================
-- Uncomment if you want to backup before cleaning
-- CREATE TABLE basic_assets_backup_20251002 AS SELECT * FROM basic_assets;
-- CREATE TABLE user_resources_backup_20251002 AS SELECT * FROM user_resources;
-- CREATE TABLE contracts_backup_20251002 AS SELECT * FROM contracts;

-- ============================================
-- STEP 2: DELETE INCORRECT DATA
-- ============================================

-- Delete software/app records that should be in user_resources or contracts
DELETE FROM basic_assets
WHERE department IN (
  'Google Workspace',
  'ZOOM',
  'Canva Pro',
  'ChatGPT',
  'MICROSOFT 365 FAMILY',
  'POWER BI ONLINE',
  'KamiMind',
  'PhotoRoom',
  'Capcut Pro',
  'Video Bolt',
  'ultraview',
  'SALEWORK ZALO',
  'Samsung Account',
  'NHAT TIN / Vietel Post',
  'MS Outlook accounts',
  'APP ĐIỆN THOẠI',
  'PC software'
);

-- Delete NAS/Server records (should be in separate table or contracts)
DELETE FROM basic_assets
WHERE department IN (
  'NAS KTT',
  'Cài đặt Misa nội bộ',
  'Ổ đĩa cứng cấu hình FileServer 16',
  'Administrator'
);

-- Delete meeting equipment if not properly categorized
DELETE FROM basic_assets
WHERE department = 'Phòng họp' AND category != 'MEETING_EQUIPMENT';

-- Delete records with "Unknown" department (likely imported incorrectly)
DELETE FROM basic_assets
WHERE department = 'Unknown';

-- ============================================
-- STEP 3: VERIFY CLEAN STATE
-- ============================================

-- Check remaining data
SELECT
  department,
  category,
  COUNT(*) as count
FROM basic_assets
GROUP BY department, category
ORDER BY count DESC;

-- Expected result: Should only have real departments like:
-- Sales, Accounting, Purchasing, Warehouse, Marketing, IT, HR, BOD

-- ============================================
-- STEP 4: CLEAN user_resources IF NEEDED
-- ============================================

-- Check current user_resources
SELECT
  resource_type,
  COUNT(*) as count
FROM user_resources
GROUP BY resource_type;

-- Delete test data or incorrect data in user_resources (if any)
-- DELETE FROM user_resources WHERE created_at >= '2025-10-01' AND resource_type = 'TEST';

-- ============================================
-- STEP 5: CLEAN contracts IF NEEDED
-- ============================================

-- Check current contracts
SELECT
  contract_type,
  COUNT(*) as count
FROM contracts
GROUP BY contract_type;

-- Delete test contracts (if any)
-- DELETE FROM contracts WHERE created_at >= '2025-10-01' AND contract_type = 'TEST';

-- ============================================
-- FINAL VERIFICATION
-- ============================================

SELECT 'FINAL STATE' as status;

SELECT
  'basic_assets' as table_name,
  COUNT(*) as remaining_records
FROM basic_assets

UNION ALL

SELECT
  'user_resources' as table_name,
  COUNT(*) as remaining_records
FROM user_resources

UNION ALL

SELECT
  'contracts' as table_name,
  COUNT(*) as remaining_records
FROM contracts;

-- Show what's left in basic_assets
SELECT
  department,
  category,
  COUNT(*) as count,
  STRING_AGG(DISTINCT asset_name, ', ') as sample_assets
FROM basic_assets
GROUP BY department, category
ORDER BY count DESC;

-- ============================================
-- READY FOR IMPORT
-- ============================================
-- After running this cleanup:
-- 1. Verify the results look correct
-- 2. Run: npx tsx scripts/import-initial-data.ts
-- ============================================
