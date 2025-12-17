-- ============================================================================
-- Fix Permissions & UI Mismatch - Comprehensive Fix
-- ============================================================================
-- Issues fixed:
-- 1. DELETE Migrations and System Debug modules completely from production
-- 2. ADD Employees module to sidebar (Quản trị group)
-- 3. ENSURE candidates.import and candidates.add permissions exist
-- 4. CLEAN UP orphaned permissions
-- ============================================================================

DO $$
DECLARE
    deleted_perms INT;
    deleted_role_perms INT;
    deleted_user_perms INT;
    employees_module_id UUID;
    candidates_module_id UUID;
    super_admin_role_id UUID;
BEGIN
    RAISE NOTICE '============================================';
    RAISE NOTICE 'FIXING PERMISSIONS & UI MISMATCH';
    RAISE NOTICE '============================================';

    -- ========================================================================
    -- STEP 1: DELETE Migrations and System Debug modules COMPLETELY
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '🗑️  Step 1: Deleting Migrations and System Debug modules...';

    -- Delete user_permissions for these modules
    DELETE FROM user_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE module IN ('migrations', 'system_debug')
    );
    GET DIAGNOSTICS deleted_user_perms = ROW_COUNT;
    RAISE NOTICE '   Deleted % user_permissions', deleted_user_perms;

    -- Delete role_permissions for these modules
    DELETE FROM role_permissions
    WHERE permission_id IN (
        SELECT id FROM permissions
        WHERE module IN ('migrations', 'system_debug')
    );
    GET DIAGNOSTICS deleted_role_perms = ROW_COUNT;
    RAISE NOTICE '   Deleted % role_permissions', deleted_role_perms;

    -- Delete all permissions for these modules
    DELETE FROM permissions
    WHERE module IN ('migrations', 'system_debug');
    GET DIAGNOSTICS deleted_perms = ROW_COUNT;
    RAISE NOTICE '   Deleted % permissions', deleted_perms;

    RAISE NOTICE '✅ Migrations and System Debug modules deleted completely';

    -- ========================================================================
    -- STEP 2: ADD/UPDATE Employees module with menu_url (Quản trị group)
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '👥 Step 2: Adding Employees module to sidebar...';

    -- Create/Update employees module (level 0) with menu metadata
    INSERT INTO permissions (
        code,
        name,
        path,
        module,
        level,
        parent_id,
        is_active,
        metadata
    )
    VALUES (
        'employees',
        'Employees',
        'employees',
        'employees',
        0,
        NULL,
        true,
        jsonb_build_object(
            'ui_label', 'Nhân viên',
            'ui_order', 6,
            'description', 'Quản lý nhân viên',
            'menu_url', '/employees',
            'menu_icon', 'Users',
            'menu_group', 'Quản trị'
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 0,
        path = 'employees',
        module = 'employees',
        is_active = true,
        metadata = jsonb_build_object(
            'ui_label', 'Nhân viên',
            'ui_order', 6,
            'description', 'Quản lý nhân viên',
            'menu_url', '/employees',
            'menu_icon', 'Users',
            'menu_group', 'Quản trị'
        )
    RETURNING id INTO employees_module_id;

    RAISE NOTICE '✅ Employees module added to Quản trị sidebar: %', employees_module_id;

    -- ========================================================================
    -- STEP 3: Ensure employees CRUD permissions exist (level 1)
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '🔧 Step 3: Creating Employees CRUD permissions...';

    -- Get employees module id if not set
    IF employees_module_id IS NULL THEN
        SELECT id INTO employees_module_id
        FROM permissions
        WHERE code = 'employees' AND level = 0;
    END IF;

    -- employees.view
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'employees_view',
        'Xem Nhân viên',
        'employees.view',
        'employees',
        1,
        employees_module_id,
        true,
        jsonb_build_object(
            'action', 'view',
            'ui_label', 'Xem',
            'ui_order', 1
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 1,
        parent_id = employees_module_id,
        path = 'employees.view',
        module = 'employees',
        metadata = jsonb_build_object(
            'action', 'view',
            'ui_label', 'Xem',
            'ui_order', 1
        );

    -- employees.add
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'employees_add',
        'Thêm Nhân viên',
        'employees.add',
        'employees',
        1,
        employees_module_id,
        true,
        jsonb_build_object(
            'action', 'add',
            'ui_label', 'Thêm',
            'ui_order', 2
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 1,
        parent_id = employees_module_id,
        path = 'employees.add',
        module = 'employees',
        metadata = jsonb_build_object(
            'action', 'add',
            'ui_label', 'Thêm',
            'ui_order', 2
        );

    -- employees.edit
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'employees_edit',
        'Sửa Nhân viên',
        'employees.edit',
        'employees',
        1,
        employees_module_id,
        true,
        jsonb_build_object(
            'action', 'edit',
            'ui_label', 'Sửa',
            'ui_order', 3
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 1,
        parent_id = employees_module_id,
        path = 'employees.edit',
        module = 'employees',
        metadata = jsonb_build_object(
            'action', 'edit',
            'ui_label', 'Sửa',
            'ui_order', 3
        );

    -- employees.delete
    INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
    VALUES (
        'employees_delete',
        'Xóa Nhân viên',
        'employees.delete',
        'employees',
        1,
        employees_module_id,
        true,
        jsonb_build_object(
            'action', 'delete',
            'ui_label', 'Xóa',
            'ui_order', 4
        )
    )
    ON CONFLICT (code) DO UPDATE SET
        level = 1,
        parent_id = employees_module_id,
        path = 'employees.delete',
        module = 'employees',
        metadata = jsonb_build_object(
            'action', 'delete',
            'ui_label', 'Xóa',
            'ui_order', 4
        );

    RAISE NOTICE '✅ Employees CRUD permissions created';

    -- ========================================================================
    -- STEP 4: Ensure candidates.import and candidates.add exist
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '📥 Step 4: Ensuring Candidates action permissions...';

    -- Get candidates module id
    SELECT id INTO candidates_module_id
    FROM permissions
    WHERE code = 'candidates' AND level = 0;

    IF candidates_module_id IS NULL THEN
        RAISE NOTICE '⚠️  Candidates module not found! Cannot create action permissions.';
    ELSE
        -- candidates.add
        INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
        VALUES (
            'candidates_add',
            'Thêm Ứng viên',
            'candidates.add',
            'candidates',
            1,
            candidates_module_id,
            true,
            jsonb_build_object(
                'action', 'add',
                'ui_label', 'Thêm',
                'ui_order', 2,
                'description', 'Nút Thêm ứng viên trong danh sách'
            )
        )
        ON CONFLICT (code) DO UPDATE SET
            level = 1,
            parent_id = candidates_module_id,
            path = 'candidates.add',
            module = 'candidates',
            metadata = jsonb_build_object(
                'action', 'add',
                'ui_label', 'Thêm',
                'ui_order', 2,
                'description', 'Nút Thêm ứng viên trong danh sách'
            );

        -- candidates.import
        INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
        VALUES (
            'candidates_import',
            'Import Ứng viên',
            'candidates.import',
            'candidates',
            1,
            candidates_module_id,
            true,
            jsonb_build_object(
                'action', 'import',
                'ui_label', 'Import',
                'ui_order', 5,
                'description', 'Nút Import ứng viên trong danh sách'
            )
        )
        ON CONFLICT (code) DO UPDATE SET
            level = 1,
            parent_id = candidates_module_id,
            path = 'candidates.import',
            module = 'candidates',
            metadata = jsonb_build_object(
                'action', 'import',
                'ui_label', 'Import',
                'ui_order', 5,
                'description', 'Nút Import ứng viên trong danh sách'
            );

        -- candidates.edit
        INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
        VALUES (
            'candidates_edit',
            'Sửa Ứng viên',
            'candidates.edit',
            'candidates',
            1,
            candidates_module_id,
            true,
            jsonb_build_object(
                'action', 'edit',
                'ui_label', 'Sửa',
                'ui_order', 3,
                'description', 'Nút Sửa ứng viên trong danh sách'
            )
        )
        ON CONFLICT (code) DO UPDATE SET
            level = 1,
            parent_id = candidates_module_id,
            path = 'candidates.edit',
            module = 'candidates',
            metadata = jsonb_build_object(
                'action', 'edit',
                'ui_label', 'Sửa',
                'ui_order', 3,
                'description', 'Nút Sửa ứng viên trong danh sách'
            );

        -- candidates.delete
        INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
        VALUES (
            'candidates_delete',
            'Xóa Ứng viên',
            'candidates.delete',
            'candidates',
            1,
            candidates_module_id,
            true,
            jsonb_build_object(
                'action', 'delete',
                'ui_label', 'Xóa',
                'ui_order', 4,
                'description', 'Nút Xóa ứng viên trong danh sách'
            )
        )
        ON CONFLICT (code) DO UPDATE SET
            level = 1,
            parent_id = candidates_module_id,
            path = 'candidates.delete',
            module = 'candidates',
            metadata = jsonb_build_object(
                'action', 'delete',
                'ui_label', 'Xóa',
                'ui_order', 4,
                'description', 'Nút Xóa ứng viên trong danh sách'
            );

        RAISE NOTICE '✅ Candidates action permissions ensured (add, import, edit, delete)';
    END IF;

    -- ========================================================================
    -- STEP 5: Grant all new permissions to super_admin
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '🔑 Step 5: Granting permissions to super_admin...';

    -- Get super_admin role id
    SELECT id INTO super_admin_role_id
    FROM roles
    WHERE code = 'super_admin';

    IF super_admin_role_id IS NULL THEN
        RAISE NOTICE '⚠️  super_admin role not found, skipping grants';
    ELSE
        -- Grant all employees permissions to super_admin
        INSERT INTO role_permissions (role_id, permission_id, granted)
        SELECT super_admin_role_id, p.id, true
        FROM permissions p
        WHERE p.module = 'employees'
        ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

        -- Grant all candidates permissions to super_admin (including new ones)
        INSERT INTO role_permissions (role_id, permission_id, granted)
        SELECT super_admin_role_id, p.id, true
        FROM permissions p
        WHERE p.module = 'candidates'
        ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

        RAISE NOTICE '✅ All permissions granted to super_admin';
    END IF;

    -- ========================================================================
    -- STEP 6: Clean up old orphaned permission records
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '🧹 Step 6: Cleaning up orphaned permissions...';

    -- Delete old-style permissions that are duplicates
    DELETE FROM permissions
    WHERE code IN (
        'employees.create',  -- Old style, now using employees_add
        'master_data.create',
        'master_data.delete',
        'email_automation.delete'
    )
    AND level = 0;  -- These should not be level 0
    GET DIAGNOSTICS deleted_perms = ROW_COUNT;
    RAISE NOTICE '   Deleted % orphaned permissions', deleted_perms;

    -- Deactivate unused permission types
    UPDATE permissions
    SET is_active = false
    WHERE code LIKE '%_settings'
    OR code LIKE '%_backup'
    OR code LIKE '%_export'
    AND level = 0;
    GET DIAGNOSTICS deleted_perms = ROW_COUNT;
    RAISE NOTICE '   Deactivated % legacy permissions', deleted_perms;

    RAISE NOTICE '✅ Cleanup completed';

    -- ========================================================================
    -- FINAL VERIFICATION
    -- ========================================================================
    RAISE NOTICE '';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'VERIFICATION';
    RAISE NOTICE '============================================';

    -- Check migrations and system_debug are gone
    SELECT COUNT(*) INTO deleted_perms
    FROM permissions
    WHERE module IN ('migrations', 'system_debug');

    IF deleted_perms = 0 THEN
        RAISE NOTICE '✅ Migrations & System Debug: DELETED';
    ELSE
        RAISE NOTICE '❌ Still found % permissions for deleted modules!', deleted_perms;
    END IF;

    -- Check employees module
    SELECT COUNT(*) INTO deleted_perms
    FROM permissions
    WHERE code = 'employees'
    AND level = 0
    AND metadata->>'menu_url' = '/employees';

    IF deleted_perms > 0 THEN
        RAISE NOTICE '✅ Employees module: EXISTS with menu_url';
    ELSE
        RAISE NOTICE '❌ Employees module: NOT FOUND or missing menu_url';
    END IF;

    -- Check candidates actions
    SELECT COUNT(*) INTO deleted_perms
    FROM permissions
    WHERE code IN ('candidates_add', 'candidates_import')
    AND level = 1;

    IF deleted_perms = 2 THEN
        RAISE NOTICE '✅ Candidates actions: add & import exist';
    ELSE
        RAISE NOTICE '❌ Candidates actions: missing (found only %, expected 2)', deleted_perms;
    END IF;

    RAISE NOTICE '============================================';
    RAISE NOTICE '✅ MIGRATION COMPLETED SUCCESSFULLY';
    RAISE NOTICE '============================================';

END $$;
