-- Add missing actions for vote_show granular permissions
-- This fixes the issue where detailed permissions section shows "Đang tải cấu trúc phân quyền..."

-- ===========================================================================
-- 1. Create actions for vote_show.dashboard page
-- ===========================================================================
DO $$
DECLARE
    vote_show_dashboard_id UUID;
BEGIN
    -- Get vote_show_dashboard page id
    SELECT id INTO vote_show_dashboard_id
    FROM permissions
    WHERE code = 'vote_show_dashboard' AND level = 1;

    IF vote_show_dashboard_id IS NULL THEN
        RAISE EXCEPTION 'vote_show_dashboard page not found. Please run migration 20251127000003 first.';
    END IF;

    -- Create view action for dashboard
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_dashboard_view',
        'View',
        'vote_show.dashboard.view',
        'vote_show',
        2,
        vote_show_dashboard_id,
        true,
        jsonb_build_object(
            'ui_label', 'Xem',
            'ui_type', 'ACTION',
            'description', 'Xem dashboard Vote Show'
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = vote_show_dashboard_id,
        path = 'vote_show.dashboard.view',
        module = 'vote_show';

    -- Create add action for dashboard
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_dashboard_add',
        'Add',
        'vote_show.dashboard.add',
        'vote_show',
        2,
        vote_show_dashboard_id,
        true,
        jsonb_build_object(
            'ui_label', 'Thêm',
            'ui_type', 'ACTION',
            'description', 'Thêm mới trong dashboard'
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = vote_show_dashboard_id,
        path = 'vote_show.dashboard.add',
        module = 'vote_show';

    -- Create edit action for dashboard
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_dashboard_edit',
        'Edit',
        'vote_show.dashboard.edit',
        'vote_show',
        2,
        vote_show_dashboard_id,
        true,
        jsonb_build_object(
            'ui_label', 'Sửa',
            'ui_type', 'ACTION',
            'description', 'Chỉnh sửa trong dashboard'
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = vote_show_dashboard_id,
        path = 'vote_show.dashboard.edit',
        module = 'vote_show';

    -- Create delete action for dashboard
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_dashboard_delete',
        'Delete',
        'vote_show.dashboard.delete',
        'vote_show',
        2,
        vote_show_dashboard_id,
        true,
        jsonb_build_object(
            'ui_label', 'Xóa',
            'ui_type', 'ACTION',
            'description', 'Xóa trong dashboard'
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = vote_show_dashboard_id,
        path = 'vote_show.dashboard.delete',
        module = 'vote_show';

    RAISE NOTICE '✅ Created actions for vote_show.dashboard';
END $$;

-- ===========================================================================
-- 2. Create actions for vote_show.results page
-- ===========================================================================
DO $$
DECLARE
    vote_show_results_id UUID;
BEGIN
    -- Get vote_show_results page id
    SELECT id INTO vote_show_results_id
    FROM permissions
    WHERE code = 'vote_show_results' AND level = 1;

    IF vote_show_results_id IS NULL THEN
        RAISE EXCEPTION 'vote_show_results page not found. Please run migration 20251127000003 first.';
    END IF;

    -- Create view action for results
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_results_view',
        'View',
        'vote_show.results.view',
        'vote_show',
        2,
        vote_show_results_id,
        true,
        jsonb_build_object(
            'ui_label', 'Xem',
            'ui_type', 'ACTION',
            'description', 'Xem kết quả bỏ phiếu'
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = vote_show_results_id,
        path = 'vote_show.results.view',
        module = 'vote_show';

    -- Create add action for results (might be used for manual adjustments)
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_results_add',
        'Add',
        'vote_show.results.add',
        'vote_show',
        2,
        vote_show_results_id,
        true,
        jsonb_build_object(
            'ui_label', 'Thêm',
            'ui_type', 'ACTION',
            'description', 'Thêm kết quả thủ công'
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = vote_show_results_id,
        path = 'vote_show.results.add',
        module = 'vote_show';

    -- Create edit action for results
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_results_edit',
        'Edit',
        'vote_show.results.edit',
        'vote_show',
        2,
        vote_show_results_id,
        true,
        jsonb_build_object(
            'ui_label', 'Sửa',
            'ui_type', 'ACTION',
            'description', 'Chỉnh sửa kết quả'
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = vote_show_results_id,
        path = 'vote_show.results.edit',
        module = 'vote_show';

    -- Create delete action for results
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_results_delete',
        'Delete',
        'vote_show.results.delete',
        'vote_show',
        2,
        vote_show_results_id,
        true,
        jsonb_build_object(
            'ui_label', 'Xóa',
            'ui_type', 'ACTION',
            'description', 'Xóa kết quả'
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = vote_show_results_id,
        path = 'vote_show.results.delete',
        module = 'vote_show';

    -- Create export action for results (commonly needed for voting results)
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show_results_export',
        'Export',
        'vote_show.results.export',
        'vote_show',
        2,
        vote_show_results_id,
        true,
        jsonb_build_object(
            'ui_label', 'Export',
            'ui_type', 'ACTION',
            'description', 'Export kết quả bỏ phiếu'
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 2,
        parent_id = vote_show_results_id,
        path = 'vote_show.results.export',
        module = 'vote_show';

    RAISE NOTICE '✅ Created actions for vote_show.results';
END $$;

-- ===========================================================================
-- 3. Grant all vote_show actions to super_admin
-- ===========================================================================
DO $$
DECLARE
    super_admin_role_id UUID;
BEGIN
    -- Get super_admin role id
    SELECT id INTO super_admin_role_id
    FROM roles
    WHERE code = 'super_admin';

    IF super_admin_role_id IS NULL THEN
        RAISE NOTICE '⚠️  super_admin role not found, skipping grants';
        RETURN;
    END IF;

    -- Grant all vote_show actions
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT super_admin_role_id, p.id, true
    FROM permissions p
    WHERE p.module = 'vote_show'
    AND p.level = 2  -- Only actions (level 2)
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    RAISE NOTICE '✅ Granted all vote_show actions to super_admin';
END $$;

-- ===========================================================================
-- 4. Also create basic vote_show permissions for modules without granular structure
-- ===========================================================================
-- This allows vote_show to appear in BOTH basic and detailed permissions sections

DO $$
DECLARE
    vote_show_module_id UUID;
BEGIN
    -- Get vote_show module id (level 0)
    SELECT id INTO vote_show_module_id
    FROM permissions
    WHERE code = 'vote_show' AND level = 0;

    -- Create basic view permission (for modules that want simple vote_show.view check)
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show.view',
        'View Vote Show',
        'vote_show.view',
        'vote_show',
        1,
        vote_show_module_id,
        true,
        jsonb_build_object(
            'ui_label', 'Xem',
            'ui_type', 'BASIC_ACTION',
            'description', 'Quyền xem cơ bản cho Vote Show'
        )
    )
    ON CONFLICT (code) DO NOTHING;

    -- Create basic add permission
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show.add',
        'Add Vote Show',
        'vote_show.add',
        'vote_show',
        1,
        vote_show_module_id,
        true,
        jsonb_build_object(
            'ui_label', 'Thêm',
            'ui_type', 'BASIC_ACTION',
            'description', 'Quyền thêm cơ bản cho Vote Show'
        )
    )
    ON CONFLICT (code) DO NOTHING;

    -- Create basic edit permission
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show.edit',
        'Edit Vote Show',
        'vote_show.edit',
        'vote_show',
        1,
        vote_show_module_id,
        true,
        jsonb_build_object(
            'ui_label', 'Sửa',
            'ui_type', 'BASIC_ACTION',
            'description', 'Quyền sửa cơ bản cho Vote Show'
        )
    )
    ON CONFLICT (code) DO NOTHING;

    -- Create basic delete permission
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'vote_show.delete',
        'Delete Vote Show',
        'vote_show.delete',
        'vote_show',
        1,
        vote_show_module_id,
        true,
        jsonb_build_object(
            'ui_label', 'Xóa',
            'ui_type', 'BASIC_ACTION',
            'description', 'Quyền xóa cơ bản cho Vote Show'
        )
    )
    ON CONFLICT (code) DO NOTHING;

    RAISE NOTICE '✅ Created basic vote_show permissions';
END $$;

-- ===========================================================================
-- 5. Verify the fix by calling get_permission_structure()
-- ===========================================================================
DO $$
DECLARE
    result JSONB;
    vote_show_exists BOOLEAN;
BEGIN
    RAISE NOTICE '=== Verifying Fix ===';

    -- Call RPC
    SELECT get_permission_structure() INTO result;

    -- Check if vote_show is in the result
    vote_show_exists := result ? 'vote_show';

    IF vote_show_exists THEN
        RAISE NOTICE '✅ SUCCESS: vote_show now appears in get_permission_structure()';
        RAISE NOTICE 'vote_show structure: %', result->'vote_show';
    ELSE
        RAISE NOTICE '❌ FAILED: vote_show still not in get_permission_structure()';
        RAISE NOTICE 'Available modules: %', (SELECT array_agg(key) FROM jsonb_object_keys(result) key);
    END IF;
END $$;
