-- Check data in all asset-related tables

SELECT 'basic_assets' as table_name, COUNT(*) as record_count FROM basic_assets
UNION ALL
SELECT 'contracts', COUNT(*) FROM contracts
UNION ALL
SELECT 'user_resources', COUNT(*) FROM user_resources
UNION ALL
SELECT 'profiles', COUNT(*) FROM profiles
ORDER BY table_name;

-- Check basic_assets by category
SELECT
    category,
    COUNT(*) as count
FROM basic_assets
GROUP BY category
ORDER BY count DESC;

-- Check contracts by type
SELECT
    contract_type,
    COUNT(*) as count
FROM contracts
GROUP BY contract_type
ORDER BY count DESC;

-- Check user_resources by type
SELECT
    resource_type,
    COUNT(*) as count
FROM user_resources
GROUP BY resource_type
ORDER BY count DESC;
