
-- Add 'view_all' permission for mobile_scanner
DO $$
DECLARE
    module_id UUID;
    perm_id UUID;
BEGIN
    -- Get module ID
    SELECT id INTO module_id FROM permissions WHERE code = 'mobile_scanner' AND level = 0;

    -- Add 'view_all' if not exists
    INSERT INTO permissions (code, name, description, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'mobile_scanner_view_all',
        'Xem Tất Cả Phiếu',
        'Cho phép xem phiếu kiểm kê của tất cả mọi người',
        'mobile_scanner.view_all',
        'mobile_scanner',
        1,
        module_id,
        true,
        '{"ui_label": "Xem Tất Cả", "ui_order": 5}'::jsonb
    )
    ON CONFLICT (code) DO NOTHING;

    -- Get ID of new permission
    SELECT id INTO perm_id FROM permissions WHERE path = 'mobile_scanner.view_all';

    -- Grant to All Roles EXCEPT 'user' (Regular User)
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT id, perm_id, true
    FROM roles
    WHERE code != 'user'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

END $$;
