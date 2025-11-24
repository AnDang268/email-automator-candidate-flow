-- ===========================================================================
-- QUICK FIX: Grant ALL permissions to Super Admin (URGENT)
-- ===========================================================================
-- Run this immediately to fix missing UI elements
-- ===========================================================================

-- Check current state
SELECT
    'BEFORE FIX' as status,
    COUNT(*) as super_admin_permissions
FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin';

-- Grant ALL permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT
    r.id,
    p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'super_admin'
AND p.is_active = true
AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp2
    WHERE rp2.role_id = r.id
    AND rp2.permission_id = p.id
)
ON CONFLICT DO NOTHING;

-- Verify
SELECT
    'AFTER FIX' as status,
    COUNT(*) as super_admin_permissions,
    (SELECT COUNT(*) FROM permissions WHERE is_active = true) as total_permissions
FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin';

-- Show what was granted
SELECT
    p.path,
    p.name,
    'NEWLY GRANTED' as status
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND rp.granted_at > NOW() - INTERVAL '1 minute'
ORDER BY p.path;
