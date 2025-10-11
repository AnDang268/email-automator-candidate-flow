-- Check existing data in all asset-related tables
-- Run this to see what data exists before migration

-- 1. Check basic_assets table
SELECT
  'basic_assets' as table_name,
  category,
  COUNT(*) as record_count,
  STRING_AGG(DISTINCT status, ', ') as statuses
FROM basic_assets
GROUP BY category
ORDER BY category;

-- 2. Check assets table
SELECT
  'assets' as table_name,
  category::text as category,
  COUNT(*) as record_count,
  STRING_AGG(DISTINCT status::text, ', ') as statuses
FROM assets
GROUP BY category
ORDER BY category;

-- 3. Check network_devices table
SELECT
  'network_devices' as table_name,
  device_type as category,
  COUNT(*) as record_count,
  STRING_AGG(DISTINCT status, ', ') as statuses
FROM network_devices
GROUP BY device_type
ORDER BY device_type;

-- 4. Check user_resources table
SELECT
  'user_resources' as table_name,
  resource_type as category,
  COUNT(*) as record_count,
  STRING_AGG(DISTINCT status, ', ') as statuses
FROM user_resources
GROUP BY resource_type
ORDER BY resource_type;

-- 5. Check contracts table
SELECT
  'contracts' as table_name,
  contract_type as category,
  COUNT(*) as record_count,
  STRING_AGG(DISTINCT status, ', ') as statuses
FROM contracts
GROUP BY contract_type
ORDER BY contract_type;

-- 6. Summary report
SELECT
  'TOTAL SUMMARY' as report,
  (SELECT COUNT(*) FROM basic_assets) as basic_assets_count,
  (SELECT COUNT(*) FROM assets) as assets_count,
  (SELECT COUNT(*) FROM network_devices) as network_devices_count,
  (SELECT COUNT(*) FROM user_resources) as user_resources_count,
  (SELECT COUNT(*) FROM contracts) as contracts_count;

-- 7. Check for data overlap between assets and basic_assets
SELECT
  'Data Overlap Check' as check_name,
  COUNT(*) as overlapping_codes
FROM assets a
INNER JOIN basic_assets ba ON a.asset_code = ba.asset_code;

-- 8. Sample data from each table
SELECT 'basic_assets samples' as info, asset_code, asset_name, category, status
FROM basic_assets
LIMIT 5;

SELECT 'assets samples' as info, asset_code, asset_name, category::text, status::text
FROM assets
LIMIT 5;

SELECT 'network_devices samples' as info, location, device_type, wifi_name, status
FROM network_devices
LIMIT 5;

SELECT 'user_resources samples' as info, resource_name, resource_type, employee_name, status
FROM user_resources
LIMIT 5;

SELECT 'contracts samples' as info, contract_number, contract_title, contract_type, status
FROM contracts
LIMIT 5;
