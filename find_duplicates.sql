-- Find duplicates for module "Báo cáo kiểm kho" or similar
SELECT id, code, name, path, module, level, is_active
FROM permissions
WHERE name ILIKE '%Kiểm kho%' OR name ILIKE '%Inventory Report%'
ORDER BY name, level;

-- Check active modules specifically
SELECT id, code, name, path, module
FROM permissions
WHERE level = 0
AND is_active = true;
