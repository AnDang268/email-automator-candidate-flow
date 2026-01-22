-- ===========================================================================
-- 🛡️ CONFIGURE DELETION PERMISSIONS
-- ===========================================================================
-- This script ensures that 'mobile_scanner.delete' permission exists
-- and is ONLY granted to Admin/Super Admin roles.
-- ===========================================================================

-- 1. Ensure 'mobile_scanner.delete' permission exists
INSERT INTO permissions (code, name, path, module, description, level, is_active)
VALUES (
    'mobile_scanner.delete',
    'Xóa phiếu/chi tiết',
    'mobile_scanner.delete',
    'mobile_scanner',
    'Cho phép xóa phiếu kiểm kê và xóa chi tiết sản phẩm đã quét',
    3, -- Level 3 (Action)
    true
)
ON CONFLICT (code) DO UPDATE SET
    name = 'Xóa phiếu/chi tiết',
    description = 'Cho phép xóa phiếu kiểm kê và xóa chi tiết sản phẩm đã quét',
    module = 'mobile_scanner',
    is_active = true;

-- 2. Grant to Admin roles (super_admin, admin)
-- Get Permission ID
DO $$
DECLARE
    v_permission_id UUID;
    v_role_id UUID;
BEGIN
    SELECT id INTO v_permission_id FROM permissions WHERE code = 'mobile_scanner.delete';

    -- Grant to 'super_admin'
    SELECT id INTO v_role_id FROM roles WHERE code = 'super_admin';
    IF v_permission_id IS NOT NULL AND v_role_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id)
        VALUES (v_role_id, v_permission_id)
        ON CONFLICT (role_id, permission_id) DO NOTHING;
    END IF;

    -- Grant to 'admin' (if exists)
    SELECT id INTO v_role_id FROM roles WHERE code = 'admin';
    IF v_permission_id IS NOT NULL AND v_role_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id)
        VALUES (v_role_id, v_permission_id)
        ON CONFLICT (role_id, permission_id) DO NOTHING;
    END IF;

    -- OPTIONAL: Grant to 'hr_admin' if needed, otherwise skip
    -- We specifically DO NOT grant to 'user' or 'staff' roles here.
END $$;

-- 3. Revoke from 'user' or standard roles if they accidentally have it
DELETE FROM role_permissions
WHERE permission_id = (SELECT id FROM permissions WHERE code = 'mobile_scanner.delete')
AND role_id IN (
    SELECT id FROM roles WHERE code IN ('user', 'staff', 'viewer', 'employee')
);

SELECT 'Deletion permissions configured successfully (Admin only)' as result;
