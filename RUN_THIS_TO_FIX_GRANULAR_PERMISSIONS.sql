-- ===========================================================================
-- 🔧 FIX: Granular Permissions Display Issue
-- ===========================================================================
-- Run this SQL in Supabase SQL Editor to fix the empty Pages & Tabs section
-- This script adds action-level permissions for all granular modules
-- ===========================================================================

-- STEP 1: Add actions for candidates.scheduled_emails page
DO $$
DECLARE
    scheduled_emails_page_id UUID;
BEGIN
    RAISE NOTICE '=== Processing candidates.scheduled_emails ===';

    SELECT id INTO scheduled_emails_page_id
    FROM permissions
    WHERE code = 'candidates_scheduled_emails' AND level = 1;

    IF scheduled_emails_page_id IS NULL THEN
        RAISE WARNING 'candidates_scheduled_emails page not found, skipping';
        RETURN;
    END IF;

    -- Add all actions
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata) VALUES
    ('candidates_scheduled_emails_view', 'View', 'candidates.scheduled_emails.view', 'candidates', 2, scheduled_emails_page_id, true, '{"ui_label": "Xem", "ui_order": 1}'::jsonb),
    ('candidates_scheduled_emails_add', 'Add', 'candidates.scheduled_emails.add', 'candidates', 2, scheduled_emails_page_id, true, '{"ui_label": "Thêm", "ui_order": 2}'::jsonb),
    ('candidates_scheduled_emails_edit', 'Edit', 'candidates.scheduled_emails.edit', 'candidates', 2, scheduled_emails_page_id, true, '{"ui_label": "Sửa", "ui_order": 3}'::jsonb),
    ('candidates_scheduled_emails_delete', 'Delete', 'candidates.scheduled_emails.delete', 'candidates', 2, scheduled_emails_page_id, true, '{"ui_label": "Xóa", "ui_order": 4}'::jsonb)
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = EXCLUDED.parent_id,
        path = EXCLUDED.path,
        module = EXCLUDED.module,
        is_active = true;

    RAISE NOTICE '✅ Added 4 actions for candidates.scheduled_emails';
END $$;

-- STEP 2: Add actions for vote_show.dashboard page
DO $$
DECLARE
    dashboard_page_id UUID;
BEGIN
    RAISE NOTICE '=== Processing vote_show.dashboard ===';

    SELECT id INTO dashboard_page_id
    FROM permissions
    WHERE code = 'vote_show_dashboard' AND level = 1;

    IF dashboard_page_id IS NULL THEN
        RAISE WARNING 'vote_show_dashboard page not found, skipping';
        RETURN;
    END IF;

    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata) VALUES
    ('vote_show_dashboard_view', 'View', 'vote_show.dashboard.view', 'vote_show', 2, dashboard_page_id, true, '{"ui_label": "Xem", "ui_order": 1}'::jsonb),
    ('vote_show_dashboard_edit', 'Edit', 'vote_show.dashboard.edit', 'vote_show', 2, dashboard_page_id, true, '{"ui_label": "Sửa", "ui_order": 2}'::jsonb)
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = EXCLUDED.parent_id,
        path = EXCLUDED.path,
        module = EXCLUDED.module,
        is_active = true;

    RAISE NOTICE '✅ Added 2 actions for vote_show.dashboard';
END $$;

-- STEP 3: Add actions for vote_show.results page
DO $$
DECLARE
    results_page_id UUID;
BEGIN
    RAISE NOTICE '=== Processing vote_show.results ===';

    SELECT id INTO results_page_id
    FROM permissions
    WHERE code = 'vote_show_results' AND level = 1;

    IF results_page_id IS NULL THEN
        RAISE WARNING 'vote_show_results page not found, skipping';
        RETURN;
    END IF;

    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata) VALUES
    ('vote_show_results_view', 'View', 'vote_show.results.view', 'vote_show', 2, results_page_id, true, '{"ui_label": "Xem", "ui_order": 1}'::jsonb),
    ('vote_show_results_export', 'Export', 'vote_show.results.export', 'vote_show', 2, results_page_id, true, '{"ui_label": "Xuất", "ui_order": 2}'::jsonb)
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = EXCLUDED.parent_id,
        path = EXCLUDED.path,
        module = EXCLUDED.module,
        is_active = true;

    RAISE NOTICE '✅ Added 2 actions for vote_show.results';
END $$;

-- STEP 4: Add actions for email_automation.worker page
DO $$
DECLARE
    worker_page_id UUID;
BEGIN
    RAISE NOTICE '=== Processing email_automation.worker ===';

    SELECT id INTO worker_page_id
    FROM permissions
    WHERE code = 'email_automation_worker' AND level = 1;

    IF worker_page_id IS NULL THEN
        RAISE WARNING 'email_automation_worker page not found, skipping';
        RETURN;
    END IF;

    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata) VALUES
    ('email_automation_worker_view', 'View', 'email_automation.worker.view', 'email_automation', 2, worker_page_id, true, '{"ui_label": "Xem", "ui_order": 1}'::jsonb),
    ('email_automation_worker_edit', 'Edit', 'email_automation.worker.edit', 'email_automation', 2, worker_page_id, true, '{"ui_label": "Sửa", "ui_order": 2}'::jsonb)
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = EXCLUDED.parent_id,
        path = EXCLUDED.path,
        module = EXCLUDED.module,
        is_active = true;

    RAISE NOTICE '✅ Added 2 actions for email_automation.worker';
END $$;

-- STEP 5: Grant all new permissions to super_admin
DO $$
DECLARE
    super_admin_role_id UUID;
    permission_count INT;
BEGIN
    RAISE NOTICE '=== Granting permissions to super_admin ===';

    SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin';

    IF super_admin_role_id IS NULL THEN
        RAISE WARNING 'super_admin role not found, skipping grants';
        RETURN;
    END IF;

    -- Grant all level 2 permissions
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT super_admin_role_id, p.id, true
    FROM permissions p
    WHERE p.level = 2
    AND p.module IN ('candidates', 'vote_show', 'email_automation')
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    SELECT COUNT(*) INTO permission_count
    FROM role_permissions
    WHERE role_id = super_admin_role_id;

    RAISE NOTICE '✅ Granted all action permissions to super_admin (total: %)', permission_count;
END $$;

-- STEP 6: VERIFY THE FIX
DO $$
DECLARE
    structure JSONB;
    module_count INT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '🔍 VERIFICATION: Testing get_permission_structure()';
    RAISE NOTICE '===========================================';

    -- Call the RPC
    SELECT get_permission_structure() INTO structure;

    -- Count modules
    SELECT COUNT(*) INTO module_count FROM jsonb_object_keys(structure);

    RAISE NOTICE '';
    RAISE NOTICE '📊 Total modules in structure: %', module_count;
    RAISE NOTICE '';

    -- Check each module
    IF structure ? 'candidates' THEN
        RAISE NOTICE '✅ candidates module found';
        RAISE NOTICE '   Pages: %', (SELECT array_agg(key) FROM jsonb_object_keys(structure->'candidates'->'pages') key);
        RAISE NOTICE '   Sample actions for scheduled_emails: %',
            (SELECT array_agg(action) FROM jsonb_array_elements_text(structure->'candidates'->'pages'->'scheduled_emails'->'actions') action);
    ELSE
        RAISE WARNING '❌ candidates module NOT found';
    END IF;

    RAISE NOTICE '';

    IF structure ? 'vote_show' THEN
        RAISE NOTICE '✅ vote_show module found';
        RAISE NOTICE '   Pages: %', (SELECT array_agg(key) FROM jsonb_object_keys(structure->'vote_show'->'pages') key);
    ELSE
        RAISE WARNING '❌ vote_show module NOT found';
    END IF;

    RAISE NOTICE '';

    IF structure ? 'email_automation' THEN
        RAISE NOTICE '✅ email_automation module found';
        RAISE NOTICE '   Pages: %', (SELECT array_agg(key) FROM jsonb_object_keys(structure->'email_automation'->'pages') key);
    ELSE
        RAISE WARNING '❌ email_automation module NOT found';
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '✅ VERIFICATION COMPLETE';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Full structure (formatted):';
    RAISE NOTICE '%', jsonb_pretty(structure);
END $$;

-- SUCCESS MESSAGE
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '╔══════════════════════════════════════════════════╗';
    RAISE NOTICE '║  ✅ MIGRATION COMPLETE!                          ║';
    RAISE NOTICE '║                                                  ║';
    RAISE NOTICE '║  Granular permissions have been added.           ║';
    RAISE NOTICE '║  Please refresh your browser to see changes.    ║';
    RAISE NOTICE '╚══════════════════════════════════════════════════╝';
    RAISE NOTICE '';
END $$;
