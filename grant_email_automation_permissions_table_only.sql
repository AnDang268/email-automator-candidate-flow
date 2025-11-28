-- ===========================================================================
-- Grant Email Automation Permissions (Table-based ONLY - No JSONB)
-- ===========================================================================
-- Chỉ dùng bảng permissions + role_permissions
-- KHÔNG sử dụng JSONB
-- ===========================================================================

-- Step 1: Insert email_automation permissions vào bảng permissions
INSERT INTO permissions (code, name, description, module) VALUES
('email_automation_view', 'View Scheduled Emails', 'Can view scheduled email list and tab', 'email_automation'),
('email_automation_add', 'Schedule Emails', 'Can schedule new emails for candidates', 'email_automation'),
('email_automation_edit', 'Edit Scheduled Emails', 'Can edit/trigger scheduled emails', 'email_automation'),
('email_automation_delete', 'Delete Scheduled Emails', 'Can cancel/delete scheduled emails', 'email_automation'),
('system_view', 'View System Settings', 'Can view system settings and worker configuration', 'system')
ON CONFLICT (code) DO NOTHING;

-- Step 2: Gán permissions cho roles qua bảng role_permissions
DO $$
DECLARE
    super_admin_role_id uuid;
    hr_admin_role_id uuid;

    email_view_perm_id uuid;
    email_add_perm_id uuid;
    email_edit_perm_id uuid;
    email_delete_perm_id uuid;
    system_view_perm_id uuid;
BEGIN
    -- Get role IDs
    SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin';
    SELECT id INTO hr_admin_role_id FROM roles WHERE code = 'hr_admin';

    -- Get permission IDs
    SELECT id INTO email_view_perm_id FROM permissions WHERE code = 'email_automation_view';
    SELECT id INTO email_add_perm_id FROM permissions WHERE code = 'email_automation_add';
    SELECT id INTO email_edit_perm_id FROM permissions WHERE code = 'email_automation_edit';
    SELECT id INTO email_delete_perm_id FROM permissions WHERE code = 'email_automation_delete';
    SELECT id INTO system_view_perm_id FROM permissions WHERE code = 'system_view';

    -- Grant ALL permissions to super_admin
    IF super_admin_role_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id) VALUES
            (super_admin_role_id, email_view_perm_id),
            (super_admin_role_id, email_add_perm_id),
            (super_admin_role_id, email_edit_perm_id),
            (super_admin_role_id, email_delete_perm_id),
            (super_admin_role_id, system_view_perm_id)
        ON CONFLICT (role_id, permission_id) DO NOTHING;

        RAISE NOTICE '✅ Granted all email_automation + system_view permissions to super_admin';
    END IF;

    -- Grant view/add/edit + system_view to hr_admin (NO delete)
    IF hr_admin_role_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id) VALUES
            (hr_admin_role_id, email_view_perm_id),
            (hr_admin_role_id, email_add_perm_id),
            (hr_admin_role_id, email_edit_perm_id),
            (hr_admin_role_id, system_view_perm_id)
        ON CONFLICT (role_id, permission_id) DO NOTHING;

        RAISE NOTICE '✅ Granted email_automation (view/add/edit) + system_view to hr_admin';
    END IF;

    RAISE NOTICE ' ';
    RAISE NOTICE '✅ Email automation permissions granted successfully!';
    RAISE NOTICE ' ';
    RAISE NOTICE '📋 Permissions added:';
    RAISE NOTICE '   - email_automation_view → Xem tab Email đã đặt lịch';
    RAISE NOTICE '   - email_automation_add → Nút Đặt lịch';
    RAISE NOTICE '   - email_automation_edit → Edit/Trigger emails';
    RAISE NOTICE '   - email_automation_delete → Cancel/Delete emails';
    RAISE NOTICE '   - system_view → Xem Scheduled Email Worker tab';
    RAISE NOTICE ' ';
    RAISE NOTICE '👥 Roles updated:';
    RAISE NOTICE '   - super_admin: ALL permissions';
    RAISE NOTICE '   - hr_admin: view/add/edit + system_view (NO delete)';
END $$;

-- Step 3: Verify assignments
SELECT
    r.code as role_code,
    r.name as role_name,
    p.code as permission_code,
    p.name as permission_name,
    p.module
FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
JOIN permissions p ON p.id = rp.permission_id
WHERE p.module IN ('email_automation', 'system')
ORDER BY r.code, p.module, p.code;
