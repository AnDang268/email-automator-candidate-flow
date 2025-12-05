-- ===========================================================================
-- 🔧 FIX ALL PERMISSIONS - SIMPLE VERSION
-- ===========================================================================
-- This script grants permissions to super_admin role
-- Compatible with: Supabase, pgAdmin, any PostgreSQL client
-- ===========================================================================

-- Grant vote_show Permissions
DO $$
DECLARE
    super_admin_role_id uuid;
    perm_id uuid;
BEGIN
    -- Get super_admin role
    SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin' LIMIT 1;

    IF super_admin_role_id IS NULL THEN
        RAISE EXCEPTION 'super_admin role not found!';
    END IF;

    -- Grant vote_show module
    SELECT id INTO perm_id FROM permissions WHERE code = 'vote_show' AND level = 0 AND is_active = true LIMIT 1;
    IF perm_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id) VALUES (super_admin_role_id, perm_id) ON CONFLICT DO NOTHING;
    END IF;

    -- Grant vote_show.dashboard.view
    SELECT id INTO perm_id FROM permissions WHERE code = 'vote_show_dashboard_view' AND is_active = true LIMIT 1;
    IF perm_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id) VALUES (super_admin_role_id, perm_id) ON CONFLICT DO NOTHING;
    END IF;

    -- Grant vote_show.dashboard.edit
    SELECT id INTO perm_id FROM permissions WHERE code = 'vote_show_dashboard_edit' AND is_active = true LIMIT 1;
    IF perm_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id) VALUES (super_admin_role_id, perm_id) ON CONFLICT DO NOTHING;
    END IF;

    -- Grant vote_show.results.view
    SELECT id INTO perm_id FROM permissions WHERE code = 'vote_show_results_view' AND is_active = true LIMIT 1;
    IF perm_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id) VALUES (super_admin_role_id, perm_id) ON CONFLICT DO NOTHING;
    END IF;

    -- Grant vote_show.results.export
    SELECT id INTO perm_id FROM permissions WHERE code = 'vote_show_results_export' AND is_active = true LIMIT 1;
    IF perm_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id) VALUES (super_admin_role_id, perm_id) ON CONFLICT DO NOTHING;
    END IF;

    -- Grant email_automation.worker.view
    SELECT id INTO perm_id FROM permissions WHERE code = 'email_automation_worker_view' AND is_active = true LIMIT 1;
    IF perm_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id) VALUES (super_admin_role_id, perm_id) ON CONFLICT DO NOTHING;
    END IF;

    -- Grant email_automation.worker.edit
    SELECT id INTO perm_id FROM permissions WHERE code = 'email_automation_worker_edit' AND is_active = true LIMIT 1;
    IF perm_id IS NOT NULL THEN
        INSERT INTO role_permissions (role_id, permission_id) VALUES (super_admin_role_id, perm_id) ON CONFLICT DO NOTHING;
    END IF;

    RAISE NOTICE 'Permissions granted successfully!';
END $$;

-- Verify: Check granted permissions
SELECT
    p.module,
    p.code,
    p.name,
    p.path
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND (p.module = 'vote_show' OR p.path LIKE '%worker%')
ORDER BY p.module, p.code;
