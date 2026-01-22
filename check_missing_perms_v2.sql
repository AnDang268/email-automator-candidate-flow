-- CHECK PERMISSIONS STATUS

-- 1. Check Mobile Scanner permissions
SELECT id, code, name, level, path, is_active, parent_id, metadata 
FROM permissions 
WHERE code LIKE 'mobile_scanner%' OR name LIKE '%Mobile%';

-- 2. Check Inventory Report permissions
SELECT id, code, name, level, path, is_active, parent_id, metadata 
FROM permissions 
WHERE code LIKE 'inventory_report%' OR name LIKE '%Kiểm Kho%';

-- 3. Check if they are assigned to Super Admin
SELECT p.code, p.name, r.name as role_name
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE (p.code LIKE 'mobile_scanner%' OR p.code LIKE 'inventory_report%')
AND r.code = 'super_admin';
