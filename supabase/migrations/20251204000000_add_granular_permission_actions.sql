-- ===========================================================================
-- Add Action-Level Permissions for Granular Permission Structure
-- ===========================================================================
-- This migration adds level 2 (actions) for all pages in granular modules
-- Without actions, pages don't appear in the UI
-- ===========================================================================

-- 1. Add actions for candidates.scheduled_emails page
DO $$
DECLARE
    scheduled_emails_page_id UUID;
BEGIN
    -- Get the scheduled_emails page id
    SELECT id INTO scheduled_emails_page_id
    FROM permissions
    WHERE code = 'candidates_scheduled_emails' AND level = 1;

    IF scheduled_emails_page_id IS NULL THEN
        RAISE NOTICE '⚠️  candidates_scheduled_emails page not found, skipping';
        RETURN;
    END IF;

    -- Add view action
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'candidates_scheduled_emails_view',
        'View',
        'candidates.scheduled_emails.view',
        'candidates',
        2,
        scheduled_emails_page_id,
        true,
        jsonb_build_object('ui_label', 'Xem', 'ui_order', 1)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = scheduled_emails_page_id,
        path = 'candidates.scheduled_emails.view';

    -- Add add action
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'candidates_scheduled_emails_add',
        'Add',
        'candidates.scheduled_emails.add',
        'candidates',
        2,
        scheduled_emails_page_id,
        true,
        jsonb_build_object('ui_label', 'Thêm', 'ui_order', 2)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = scheduled_emails_page_id,
        path = 'candidates.scheduled_emails.add';

    -- Add edit action
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'candidates_scheduled_emails_edit',
        'Edit',
        'candidates.scheduled_emails.edit',
        'candidates',
        2,
        scheduled_emails_page_id,
        true,
        jsonb_build_object('ui_label', 'Sửa', 'ui_order', 3)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = scheduled_emails_page_id,
        path = 'candidates.scheduled_emails.edit';

    -- Add delete action
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'candidates_scheduled_emails_delete',
        'Delete',
        'candidates.scheduled_emails.delete',
        'candidates',
        2,
        scheduled_emails_page_id,
        true,
        jsonb_build_object('ui_label', 'Xóa', 'ui_order', 4)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = scheduled_emails_page_id,
        path = 'candidates.scheduled_emails.delete';

    RAISE NOTICE '✅ Added actions for candidates.scheduled_emails';
END $$;

-- 2. Add actions for vote_show.dashboard page
DO $$
DECLARE
    dashboard_page_id UUID;
BEGIN
    -- Get the dashboard page id
    SELECT id INTO dashboard_page_id
    FROM permissions
    WHERE code = 'vote_show_dashboard' AND level = 1;

    IF dashboard_page_id IS NULL THEN
        RAISE NOTICE '⚠️  vote_show_dashboard page not found, skipping';
        RETURN;
    END IF;

    -- Add view action
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_dashboard_view',
        'View',
        'vote_show.dashboard.view',
        'vote_show',
        2,
        dashboard_page_id,
        true,
        jsonb_build_object('ui_label', 'Xem', 'ui_order', 1)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = dashboard_page_id,
        path = 'vote_show.dashboard.view';

    -- Add edit action
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_dashboard_edit',
        'Edit',
        'vote_show.dashboard.edit',
        'vote_show',
        2,
        dashboard_page_id,
        true,
        jsonb_build_object('ui_label', 'Sửa', 'ui_order', 2)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = dashboard_page_id,
        path = 'vote_show.dashboard.edit';

    RAISE NOTICE '✅ Added actions for vote_show.dashboard';
END $$;

-- 3. Add actions for vote_show.results page
DO $$
DECLARE
    results_page_id UUID;
BEGIN
    -- Get the results page id
    SELECT id INTO results_page_id
    FROM permissions
    WHERE code = 'vote_show_results' AND level = 1;

    IF results_page_id IS NULL THEN
        RAISE NOTICE '⚠️  vote_show_results page not found, skipping';
        RETURN;
    END IF;

    -- Add view action
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_results_view',
        'View',
        'vote_show.results.view',
        'vote_show',
        2,
        results_page_id,
        true,
        jsonb_build_object('ui_label', 'Xem', 'ui_order', 1)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = results_page_id,
        path = 'vote_show.results.view';

    -- Add export action
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_results_export',
        'Export',
        'vote_show.results.export',
        'vote_show',
        2,
        results_page_id,
        true,
        jsonb_build_object('ui_label', 'Xuất', 'ui_order', 2)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = results_page_id,
        path = 'vote_show.results.export';

    RAISE NOTICE '✅ Added actions for vote_show.results';
END $$;

-- 4. Add actions for email_automation.worker page
DO $$
DECLARE
    worker_page_id UUID;
BEGIN
    -- Get the worker page id
    SELECT id INTO worker_page_id
    FROM permissions
    WHERE code = 'email_automation_worker' AND level = 1;

    IF worker_page_id IS NULL THEN
        RAISE NOTICE '⚠️  email_automation_worker page not found, skipping';
        RETURN;
    END IF;

    -- Add view action
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'email_automation_worker_view',
        'View',
        'email_automation.worker.view',
        'email_automation',
        2,
        worker_page_id,
        true,
        jsonb_build_object('ui_label', 'Xem', 'ui_order', 1)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = worker_page_id,
        path = 'email_automation.worker.view';

    -- Add edit action
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'email_automation_worker_edit',
        'Edit',
        'email_automation.worker.edit',
        'email_automation',
        2,
        worker_page_id,
        true,
        jsonb_build_object('ui_label', 'Sửa', 'ui_order', 2)
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = worker_page_id,
        path = 'email_automation.worker.edit';

    RAISE NOTICE '✅ Added actions for email_automation.worker';
END $$;

-- 5. Grant all new permissions to super_admin
DO $$
DECLARE
    super_admin_role_id UUID;
    permission_count INT;
BEGIN
    -- Get super_admin role id
    SELECT id INTO super_admin_role_id
    FROM roles
    WHERE code = 'super_admin';

    IF super_admin_role_id IS NULL THEN
        RAISE NOTICE '⚠️  super_admin role not found, skipping grants';
        RETURN;
    END IF;

    -- Grant all level 2 (action) permissions to super_admin
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT super_admin_role_id, p.id, true
    FROM permissions p
    WHERE p.level = 2
    AND p.module IN ('candidates', 'vote_show', 'email_automation')
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    -- Count granted permissions
    SELECT COUNT(*) INTO permission_count
    FROM role_permissions
    WHERE role_id = super_admin_role_id;

    RAISE NOTICE '✅ Granted all action permissions to super_admin (total: %)', permission_count;
END $$;

-- 6. Verify the fix - call get_permission_structure() RPC
DO $$
DECLARE
    result JSONB;
    module_count INT;
    candidates_pages INT;
    vote_show_pages INT;
    email_automation_pages INT;
BEGIN
    RAISE NOTICE '=== Verifying Granular Permission Structure ===';

    -- Call RPC
    SELECT get_permission_structure() INTO result;

    -- Count modules
    SELECT COUNT(*) INTO module_count
    FROM jsonb_object_keys(result);

    RAISE NOTICE 'Total modules in structure: %', module_count;

    -- Check candidates module
    IF result ? 'candidates' THEN
        SELECT jsonb_object_keys(result->'candidates'->'pages') INTO candidates_pages;
        RAISE NOTICE '✅ candidates module found with pages: %',
            (SELECT array_agg(key) FROM jsonb_object_keys(result->'candidates'->'pages') key);
    ELSE
        RAISE NOTICE '❌ candidates module NOT found in structure';
    END IF;

    -- Check vote_show module
    IF result ? 'vote_show' THEN
        RAISE NOTICE '✅ vote_show module found with pages: %',
            (SELECT array_agg(key) FROM jsonb_object_keys(result->'vote_show'->'pages') key);
    ELSE
        RAISE NOTICE '❌ vote_show module NOT found in structure';
    END IF;

    -- Check email_automation module
    IF result ? 'email_automation' THEN
        RAISE NOTICE '✅ email_automation module found with pages: %',
            (SELECT array_agg(key) FROM jsonb_object_keys(result->'email_automation'->'pages') key);
    ELSE
        RAISE NOTICE '❌ email_automation module NOT found in structure';
    END IF;

    -- Pretty print full result for debugging
    RAISE NOTICE 'Full permission structure:';
    RAISE NOTICE '%', jsonb_pretty(result);
END $$;
