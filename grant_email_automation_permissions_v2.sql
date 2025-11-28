-- ===========================================================================
-- Grant Email Automation Permissions (New System)
-- ===========================================================================
-- This script adds email_automation permissions to the permission system
-- and assigns them to appropriate roles
-- ===========================================================================

-- Step 1: Insert email_automation permissions into permissions table
INSERT INTO permissions (code, name, description, module) VALUES
('email_automation_view', 'View Scheduled Emails', 'Can view scheduled email list and tab', 'email_automation'),
('email_automation_add', 'Schedule Emails', 'Can schedule new emails for candidates', 'email_automation'),
('email_automation_edit', 'Edit Scheduled Emails', 'Can edit/trigger scheduled emails', 'email_automation'),
('email_automation_delete', 'Delete Scheduled Emails', 'Can cancel/delete scheduled emails', 'email_automation'),
('email_automation_worker', 'Manage Email Worker', 'Can access and configure scheduled email worker settings', 'email_automation')
ON CONFLICT (code) DO NOTHING;

-- Step 2: Assign permissions to roles via role_permissions table
DO $$
DECLARE
    super_admin_role_id uuid;
    hr_admin_role_id uuid;

    email_view_perm_id uuid;
    email_add_perm_id uuid;
    email_edit_perm_id uuid;
    email_delete_perm_id uuid;
    email_worker_perm_id uuid;
BEGIN
    -- Get role IDs
    SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin';
    SELECT id INTO hr_admin_role_id FROM roles WHERE code = 'hr_admin';

    -- Get permission IDs
    SELECT id INTO email_view_perm_id FROM permissions WHERE code = 'email_automation_view';
    SELECT id INTO email_add_perm_id FROM permissions WHERE code = 'email_automation_add';
    SELECT id INTO email_edit_perm_id FROM permissions WHERE code = 'email_automation_edit';
    SELECT id INTO email_delete_perm_id FROM permissions WHERE code = 'email_automation_delete';
    SELECT id INTO email_worker_perm_id FROM permissions WHERE code = 'email_automation_worker';

    -- Assign ALL permissions to super_admin
    IF super_admin_role_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id) VALUES
            (super_admin_role_id, email_view_perm_id),
            (super_admin_role_id, email_add_perm_id),
            (super_admin_role_id, email_edit_perm_id),
            (super_admin_role_id, email_delete_perm_id),
            (super_admin_role_id, email_worker_perm_id)
        ON CONFLICT (role_id, permission_id) DO NOTHING;

        RAISE NOTICE '✅ Granted all email_automation permissions to super_admin';
    END IF;

    -- Assign view/add/edit permissions to hr_admin (NO delete, NO worker)
    IF hr_admin_role_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id) VALUES
            (hr_admin_role_id, email_view_perm_id),
            (hr_admin_role_id, email_add_perm_id),
            (hr_admin_role_id, email_edit_perm_id)
        ON CONFLICT (role_id, permission_id) DO NOTHING;

        RAISE NOTICE '✅ Granted view/add/edit email_automation permissions to hr_admin';
    END IF;

    RAISE NOTICE ' ';
    RAISE NOTICE '✅ Email automation permissions granted successfully!';
    RAISE NOTICE ' ';
    RAISE NOTICE '📋 Permissions added:';
    RAISE NOTICE '   - email_automation_view (View scheduled emails tab)';
    RAISE NOTICE '   - email_automation_add (Schedule button)';
    RAISE NOTICE '   - email_automation_edit (Edit/Trigger emails)';
    RAISE NOTICE '   - email_automation_delete (Cancel/Delete emails)';
    RAISE NOTICE '   - email_automation_worker (Worker Settings tab)';
    RAISE NOTICE ' ';
    RAISE NOTICE '👥 Roles updated:';
    RAISE NOTICE '   - super_admin: ALL permissions';
    RAISE NOTICE '   - hr_admin: view/add/edit (NO delete, NO worker)';
END $$;

-- Step 3: ALSO update JSONB permissions for backward compatibility
UPDATE roles
SET permissions = jsonb_set(
  COALESCE(permissions, '{}'::jsonb),
  '{email_automation}',
  '{"view": true, "add": true, "edit": true, "delete": true}'::jsonb
)
WHERE code = 'super_admin';

UPDATE roles
SET permissions = jsonb_set(
  COALESCE(permissions, '{}'::jsonb),
  '{email_automation}',
  '{"view": true, "add": true, "edit": true, "delete": false}'::jsonb
)
WHERE code = 'hr_admin';

-- Update system.view for Worker Settings tab
UPDATE roles
SET permissions = jsonb_set(
  COALESCE(permissions, '{}'::jsonb),
  '{system}',
  '{"view": true, "add": false, "edit": false, "delete": false}'::jsonb
)
WHERE code IN ('hr_admin', 'super_admin');

-- Step 4: Verify the assignments
SELECT
    r.code as role_code,
    r.name as role_name,
    p.code as permission_code,
    p.name as permission_name,
    p.module
FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
JOIN permissions p ON p.id = rp.permission_id
WHERE p.module = 'email_automation'
ORDER BY r.code, p.code;
