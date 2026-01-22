-- Check if the permission exists
SELECT * FROM permissions WHERE name = 'Báo cáo Kiểm Kho' OR code = 'inventory_report';

-- Check if any role has this permission
SELECT r.name as role_name, p.name as permission_name, p.code
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE p.name = 'Báo cáo Kiểm Kho' OR p.code = 'inventory_report';

-- Check sidebar menu structure (simulate what the app sees)
-- We'll just look at level 0 permissions to see if it's there
SELECT * FROM permissions WHERE level = 0 AND is_active = true ORDER BY (metadata->>'ui_order')::int;
