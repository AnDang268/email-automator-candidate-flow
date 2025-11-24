-- ===========================================================================
-- ADD PERMISSION UI METADATA
-- ===========================================================================
-- This migration adds UI metadata to clearly identify:
-- - MENU: Sidebar menu items
-- - PAGE: Full pages/screens
-- - TAB: Tabs within pages
-- - ACTION: Buttons/actions (add, edit, delete, etc.)
-- ===========================================================================

-- =============================================================================
-- 1. Update permissions with UI type metadata
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE 'Adding UI type metadata to permissions...';

    -- ==========================================================================
    -- EMAIL AUTOMATION PERMISSIONS
    -- ==========================================================================

    -- Module (not directly visible, just for grouping)
    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'MODULE',
        'description', 'Email Automation module grouping'
    ) WHERE code = 'email_automation';

    -- TAB: "Email đã đặt lịch" in Dashboard
    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'TAB',
        'location', 'Dashboard > HR Management > Tab "Email đã đặt lịch"',
        'component', 'ScheduledEmailManagement',
        'visible_when', 'can.viewEmailAutomation()'
    ) WHERE code = 'email_automation_scheduled_view';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'ACTION',
        'location', 'Dashboard > Email đã đặt lịch > Button "Làm mới"',
        'component', 'ScheduledEmailDialog',
        'visible_when', 'can.addEmailAutomation()'
    ) WHERE code = 'email_automation_scheduled_add';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'ACTION',
        'location', 'Dashboard > Email đã đặt lịch > Edit button',
        'visible_when', 'can.editEmailAutomation()'
    ) WHERE code = 'email_automation_scheduled_edit';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'ACTION',
        'location', 'Dashboard > Email đã đặt lịch > Delete button',
        'visible_when', 'can.deleteEmailAutomation()'
    ) WHERE code = 'email_automation_scheduled_delete';

    -- TAB: "Scheduled Email Worker" in Email Config
    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'TAB',
        'location', 'Email Config > Tab "Scheduled Email Worker"',
        'component', 'ScheduledEmailWorkerSettings',
        'visible_when', 'can.viewEmailAutomationWorker()'
    ) WHERE code = 'email_automation_worker_view';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'ACTION',
        'location', 'Email Config > Worker tab > Edit settings',
        'visible_when', 'can.editEmailAutomationWorker()'
    ) WHERE code = 'email_automation_worker_edit';

    -- ==========================================================================
    -- EMAIL TEMPLATES PERMISSIONS
    -- ==========================================================================

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'MODULE',
        'description', 'Email Templates module grouping'
    ) WHERE code = 'email_templates';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'PAGE',
        'location', 'Email Config > Current Configurations tab',
        'visible_when', 'Always visible in Email Config page'
    ) WHERE code = 'email_templates_list_view';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'ACTION',
        'location', 'Email Config > Button "Create Template"'
    ) WHERE code = 'email_templates_create';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'ACTION',
        'location', 'Email Config > Edit template button'
    ) WHERE code = 'email_templates_edit';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'ACTION',
        'location', 'Email Config > Delete template button'
    ) WHERE code = 'email_templates_delete';

    -- ==========================================================================
    -- VOTE SHOW PERMISSIONS
    -- ==========================================================================

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'MODULE',
        'description', 'Vote Show module grouping'
    ) WHERE code = 'vote_show';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'PAGE',
        'location', 'Vote Show > Dashboard page',
        'route', '/vote-show/dashboard'
    ) WHERE code = 'vote_show_dashboard_view';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'PAGE',
        'location', 'Vote Show > Results page',
        'route', '/vote-show/results'
    ) WHERE code = 'vote_show_results_view';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'PAGE',
        'location', 'Vote Show > Admin page',
        'route', '/vote-show/admin'
    ) WHERE code = 'vote_show_admin_view';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'TAB',
        'location', 'Vote Show > Admin > Settings tab'
    ) WHERE code = 'vote_show_admin_settings_view';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'TAB',
        'location', 'Vote Show > Admin > Judges tab'
    ) WHERE code = 'vote_show_admin_judges_view';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'ACTION',
        'location', 'Vote Show > Admin > Judges > Add button'
    ) WHERE code = 'vote_show_admin_judges_add';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'TAB',
        'location', 'Vote Show > Admin > Acts tab'
    ) WHERE code = 'vote_show_admin_acts_view';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'TAB',
        'location', 'Vote Show > Admin > Categories tab'
    ) WHERE code = 'vote_show_admin_categories_view';

    UPDATE permissions SET metadata = jsonb_build_object(
        'ui_type', 'PAGE',
        'location', 'Vote Show > Analytics page'
    ) WHERE code = 'vote_show_analytics_view';

    RAISE NOTICE '✅ Updated permissions with UI metadata';

END $$;

-- =============================================================================
-- 2. Create view to easily see permission UI types
-- =============================================================================

CREATE OR REPLACE VIEW permission_ui_catalog AS
SELECT
    p.code,
    p.name,
    p.path,
    p.module,
    p.level,
    p.metadata->>'ui_type' as ui_type,
    p.metadata->>'location' as ui_location,
    p.metadata->>'route' as route,
    p.metadata->>'component' as component,
    p.metadata->>'visible_when' as visible_condition,
    p.is_active,
    -- Count how many roles have this permission
    COUNT(DISTINCT rp.role_id) FILTER (WHERE rp.granted = true) as granted_to_roles_count
FROM permissions p
LEFT JOIN role_permissions rp ON p.id = rp.permission_id AND rp.granted = true
GROUP BY p.id, p.code, p.name, p.path, p.module, p.level, p.metadata, p.is_active
ORDER BY
    p.module,
    CASE p.metadata->>'ui_type'
        WHEN 'MENU' THEN 1
        WHEN 'PAGE' THEN 2
        WHEN 'TAB' THEN 3
        WHEN 'ACTION' THEN 4
        ELSE 5
    END,
    p.path;

GRANT SELECT ON permission_ui_catalog TO authenticated;

COMMENT ON VIEW permission_ui_catalog IS 'Catalog of all permissions with UI type and location information';

-- =============================================================================
-- 3. Create helper function to get permission documentation
-- =============================================================================

CREATE OR REPLACE FUNCTION get_permission_documentation(p_module TEXT DEFAULT NULL)
RETURNS TABLE(
    permission_code TEXT,
    permission_name TEXT,
    ui_type TEXT,
    ui_location TEXT,
    granted_to_roles TEXT[]
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.code::TEXT,
        p.name::TEXT,
        (p.metadata->>'ui_type')::TEXT,
        (p.metadata->>'location')::TEXT,
        ARRAY_AGG(DISTINCT r.code) FILTER (WHERE rp.granted = true) as granted_to_roles
    FROM permissions p
    LEFT JOIN role_permissions rp ON p.id = rp.permission_id AND rp.granted = true
    LEFT JOIN roles r ON rp.role_id = r.id
    WHERE p_module IS NULL OR p.module = p_module
    GROUP BY p.id, p.code, p.name, p.metadata
    ORDER BY
        p.module,
        CASE p.metadata->>'ui_type'
            WHEN 'MENU' THEN 1
            WHEN 'PAGE' THEN 2
            WHEN 'TAB' THEN 3
            WHEN 'ACTION' THEN 4
            ELSE 5
        END,
        p.path;
END;
$$;

GRANT EXECUTE ON FUNCTION get_permission_documentation(TEXT) TO authenticated;

-- =============================================================================
-- 4. Verify sync is working
-- =============================================================================

DO $$
DECLARE
    sync_count INTEGER;
    role_record RECORD;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'Verifying permission sync...';
    RAISE NOTICE '==========================================';

    -- Check if sync function exists
    IF NOT EXISTS (
        SELECT 1 FROM pg_proc
        WHERE proname = 'sync_role_permissions_recursive'
    ) THEN
        RAISE WARNING 'Sync function sync_role_permissions_recursive not found!';
    ELSE
        RAISE NOTICE '✅ Sync function exists';
    END IF;

    -- Check if trigger exists
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'sync_permissions_trigger'
    ) THEN
        RAISE WARNING 'Trigger sync_permissions_trigger not found!';
    ELSE
        RAISE NOTICE '✅ Trigger exists';
    END IF;

    -- Count permissions in each role
    FOR role_record IN
        SELECT
            r.code,
            r.name,
            COUNT(rp.id) FILTER (WHERE rp.granted = true) as granted_count,
            jsonb_object_keys(r.permissions) as jsonb_keys_count
        FROM roles r
        LEFT JOIN role_permissions rp ON r.id = rp.role_id
        WHERE r.is_active = true
        GROUP BY r.id, r.code, r.name, r.permissions
    LOOP
        RAISE NOTICE 'Role %: % granted permissions in relational tables',
            role_record.code,
            role_record.granted_count;
    END LOOP;

    RAISE NOTICE '==========================================';
END $$;

-- =============================================================================
-- 5. Log completion
-- =============================================================================

DO $$
DECLARE
    total_with_metadata INTEGER;
    email_automation_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO total_with_metadata
    FROM permissions
    WHERE metadata->>'ui_type' IS NOT NULL;

    SELECT COUNT(*) INTO email_automation_count
    FROM permissions
    WHERE code LIKE 'email_automation%';

    RAISE NOTICE '==========================================';
    RAISE NOTICE '✅ PERMISSION UI METADATA ADDED';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'Permissions with UI metadata: %', total_with_metadata;
    RAISE NOTICE 'Email Automation permissions: %', email_automation_count;
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'New features:';
    RAISE NOTICE '  - permission_ui_catalog view';
    RAISE NOTICE '  - get_permission_documentation() function';
    RAISE NOTICE '  - UI type metadata (MENU/PAGE/TAB/ACTION)';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'Query examples:';
    RAISE NOTICE '  SELECT * FROM permission_ui_catalog WHERE module = ''email'';';
    RAISE NOTICE '  SELECT * FROM get_permission_documentation(''email'');';
    RAISE NOTICE '==========================================';
END $$;
