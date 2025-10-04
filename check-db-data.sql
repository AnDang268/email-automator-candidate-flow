-- Check existing data in database
-- Run this in Supabase SQL Editor

-- ============================================
-- BASIC_ASSETS
-- ============================================
SELECT 'BASIC_ASSETS SUMMARY' as check_type;

SELECT COUNT(*) as total_assets FROM basic_assets;

SELECT
  category,
  COUNT(*) as count,
  COUNT(DISTINCT department) as departments,
  COUNT(DISTINCT assigned_to) as assigned_users
FROM basic_assets
GROUP BY category
ORDER BY count DESC;

-- Recent assets
SELECT
  asset_code,
  asset_name,
  category,
  department,
  assigned_to,
  created_at
FROM basic_assets
ORDER BY created_at DESC
LIMIT 10;

-- ============================================
-- USER_RESOURCES
-- ============================================
SELECT 'USER_RESOURCES SUMMARY' as check_type;

SELECT COUNT(*) as total_resources FROM user_resources;

SELECT
  resource_type,
  COUNT(*) as count,
  COUNT(DISTINCT department) as departments,
  COUNT(DISTINCT employee_name) as employees
FROM user_resources
GROUP BY resource_type
ORDER BY count DESC;

-- Recent resources
SELECT
  employee_name,
  resource_type,
  resource_name,
  department,
  status,
  created_at
FROM user_resources
ORDER BY created_at DESC
LIMIT 10;

-- ============================================
-- CONTRACTS
-- ============================================
SELECT 'CONTRACTS SUMMARY' as check_type;

SELECT COUNT(*) as total_contracts FROM contracts;

SELECT
  contract_type,
  status,
  COUNT(*) as count
FROM contracts
GROUP BY contract_type, status
ORDER BY count DESC;

-- Recent contracts
SELECT
  contract_number,
  contract_title,
  contract_type,
  counterparty_name,
  status,
  end_date,
  created_at
FROM contracts
ORDER BY created_at DESC
LIMIT 10;

-- ============================================
-- NETWORK_DEVICES
-- ============================================
SELECT 'NETWORK_DEVICES SUMMARY' as check_type;

SELECT COUNT(*) as total_network_devices FROM network_devices;

SELECT
  device_type,
  status,
  COUNT(*) as count
FROM network_devices
GROUP BY device_type, status
ORDER BY count DESC;

-- ============================================
-- DATA CREATED TODAY
-- ============================================
SELECT 'TODAY DATA' as check_type;

SELECT
  'basic_assets' as table_name,
  COUNT(*) as records_created_today
FROM basic_assets
WHERE created_at::date = CURRENT_DATE

UNION ALL

SELECT
  'user_resources' as table_name,
  COUNT(*) as records_created_today
FROM user_resources
WHERE created_at::date = CURRENT_DATE

UNION ALL

SELECT
  'contracts' as table_name,
  COUNT(*) as records_created_today
FROM contracts
WHERE created_at::date = CURRENT_DATE

UNION ALL

SELECT
  'network_devices' as table_name,
  COUNT(*) as records_created_today
FROM network_devices
WHERE created_at::date = CURRENT_DATE;

-- ============================================
-- DUPLICATE CHECK
-- ============================================
SELECT 'DUPLICATE CHECK' as check_type;

-- Duplicate asset codes
SELECT
  asset_code,
  COUNT(*) as duplicate_count
FROM basic_assets
GROUP BY asset_code
HAVING COUNT(*) > 1;

-- Duplicate contract numbers
SELECT
  contract_number,
  COUNT(*) as duplicate_count
FROM contracts
GROUP BY contract_number
HAVING COUNT(*) > 1;

-- Duplicate phone numbers in resources
SELECT
  phone_number,
  COUNT(*) as duplicate_count
FROM user_resources
WHERE phone_number IS NOT NULL
GROUP BY phone_number
HAVING COUNT(*) > 1;

-- ============================================
-- DATA QUALITY CHECK
-- ============================================
SELECT 'DATA QUALITY ISSUES' as check_type;

-- Assets with missing required fields
SELECT
  'Missing asset_code' as issue,
  COUNT(*) as count
FROM basic_assets
WHERE asset_code IS NULL OR asset_code = ''

UNION ALL

SELECT
  'Missing asset_name' as issue,
  COUNT(*) as count
FROM basic_assets
WHERE asset_name IS NULL OR asset_name = ''

UNION ALL

SELECT
  'Missing category' as issue,
  COUNT(*) as count
FROM basic_assets
WHERE category IS NULL OR category = ''

UNION ALL

SELECT
  'Missing department' as issue,
  COUNT(*) as count
FROM basic_assets
WHERE department IS NULL OR department = ''

UNION ALL

-- Resources with missing required fields
SELECT
  'Resources: Missing employee_id' as issue,
  COUNT(*) as count
FROM user_resources
WHERE employee_id IS NULL OR employee_id = ''

UNION ALL

SELECT
  'Resources: Missing resource_name' as issue,
  COUNT(*) as count
FROM user_resources
WHERE resource_name IS NULL OR resource_name = '';

-- ============================================
-- SUMMARY BY DEPARTMENT
-- ============================================
SELECT 'ASSETS BY DEPARTMENT' as check_type;

SELECT
  department,
  COUNT(*) as total_assets,
  COUNT(CASE WHEN category = 'COMPUTER' THEN 1 END) as computers,
  COUNT(CASE WHEN category = 'MOBILE' THEN 1 END) as mobiles,
  COUNT(CASE WHEN category = 'PRINTER' THEN 1 END) as printers,
  COUNT(CASE WHEN category = 'CAMERA' THEN 1 END) as cameras
FROM basic_assets
GROUP BY department
ORDER BY total_assets DESC;
