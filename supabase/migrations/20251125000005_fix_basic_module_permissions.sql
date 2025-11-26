-- ============================================================================
-- Fix Basic Module Permissions - Remove nested structure, use module-level
-- ============================================================================
-- Issue: Database has old permissions with nested structure (users.manage.view)
-- UI expects: Module-level actions (users.view)
-- Solution: Delete old nested permissions, create correct module-level ones
-- ============================================================================

DO $$
DECLARE
    basic_modules TEXT[] := ARRAY[
        'users',
        'email_logs',
        'email_automation',
        'reports',
        'talent_pool',
        'system',
        'migrations',
        'system_debug'
    ];
    module_name TEXT;
    module_id UUID;
    deleted_count INTEGER;
BEGIN
    -- Step 1: Delete old nested permissions (users.manage.view, etc.)
    FOREACH module_name IN ARRAY basic_modules
    LOOP
        -- Delete permissions with path like 'module.manage.*' or 'module.*.view'
        DELETE FROM permissions
        WHERE module = module_name
        AND (
            path LIKE module_name || '.manage.%'
            OR path LIKE module_name || '.%.%'
        )
        AND level >= 2;

        GET DIAGNOSTICS deleted_count = ROW_COUNT;

        IF deleted_count > 0 THEN
            RAISE NOTICE '🗑️  Deleted % old nested permissions for: %', deleted_count, module_name;
        END IF;
    END LOOP;

    -- Step 2: Ensure module exists (level 0)
    FOREACH module_name IN ARRAY basic_modules
    LOOP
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
            module_name,
            INITCAP(REPLACE(module_name, '_', ' ')),
            module_name,
            module_name,
            0,
            NULL,
            true,
            jsonb_build_object(
                'ui_label', INITCAP(REPLACE(module_name, '_', ' ')),
                'ui_order', 10,
                'description', 'Module: ' || INITCAP(REPLACE(module_name, '_', ' '))
            )
        )
        ON CONFLICT (code) DO UPDATE SET
            name = EXCLUDED.name,
            path = EXCLUDED.path,
            level = 0,
            is_active = true,
            metadata = EXCLUDED.metadata
        RETURNING id INTO module_id;

        -- If module already existed, get its ID
        IF module_id IS NULL THEN
            SELECT id INTO module_id
            FROM permissions
            WHERE code = module_name AND level = 0;
        END IF;

        -- Step 3: Create module-level actions (level 1)
        -- view
        INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
        VALUES (
            module_name || '_view',
            'Xem ' || INITCAP(REPLACE(module_name, '_', ' ')),
            module_name || '.view',
            module_name,
            1,
            module_id,
            true,
            jsonb_build_object('ui_label', 'Xem', 'ui_order', 1, 'action', 'view')
        )
        ON CONFLICT (code) DO UPDATE SET
            path = EXCLUDED.path,
            level = 1,
            parent_id = EXCLUDED.parent_id,
            is_active = true,
            metadata = EXCLUDED.metadata;

        -- add
        INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
        VALUES (
            module_name || '_add',
            'Thêm ' || INITCAP(REPLACE(module_name, '_', ' ')),
            module_name || '.add',
            module_name,
            1,
            module_id,
            true,
            jsonb_build_object('ui_label', 'Thêm', 'ui_order', 2, 'action', 'add')
        )
        ON CONFLICT (code) DO UPDATE SET
            path = EXCLUDED.path,
            level = 1,
            parent_id = EXCLUDED.parent_id,
            is_active = true,
            metadata = EXCLUDED.metadata;

        -- edit
        INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
        VALUES (
            module_name || '_edit',
            'Sửa ' || INITCAP(REPLACE(module_name, '_', ' ')),
            module_name || '.edit',
            module_name,
            1,
            module_id,
            true,
            jsonb_build_object('ui_label', 'Sửa', 'ui_order', 3, 'action', 'edit')
        )
        ON CONFLICT (code) DO UPDATE SET
            path = EXCLUDED.path,
            level = 1,
            parent_id = EXCLUDED.parent_id,
            is_active = true,
            metadata = EXCLUDED.metadata;

        -- delete
        INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
        VALUES (
            module_name || '_delete',
            'Xóa ' || INITCAP(REPLACE(module_name, '_', ' ')),
            module_name || '.delete',
            module_name,
            1,
            module_id,
            true,
            jsonb_build_object('ui_label', 'Xóa', 'ui_order', 4, 'action', 'delete')
        )
        ON CONFLICT (code) DO UPDATE SET
            path = EXCLUDED.path,
            level = 1,
            parent_id = EXCLUDED.parent_id,
            is_active = true,
            metadata = EXCLUDED.metadata;

        RAISE NOTICE '✅ Fixed module-level permissions for: %', module_name;
    END LOOP;

    RAISE NOTICE '';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'Basic module permissions fixed successfully!';
    RAISE NOTICE '============================================';
END $$;

-- Step 4: Grant all module-level permissions to super_admin
DO $$
DECLARE
    super_admin_role_id UUID;
    perm_count INTEGER;
BEGIN
    -- Get super_admin role ID
    SELECT id INTO super_admin_role_id
    FROM roles
    WHERE code = 'super_admin';

    IF super_admin_role_id IS NOT NULL THEN
        -- Grant all module-level permissions (level 1, path like 'module.action')
        INSERT INTO role_permissions (role_id, permission_id, granted)
        SELECT
            super_admin_role_id,
            p.id,
            true
        FROM permissions p
        WHERE p.level = 1
        AND p.path ~ '^[^.]+\.(view|add|edit|delete)$'  -- Regex: module.action format
        AND p.module IN ('users', 'email_logs', 'email_automation', 'reports', 'talent_pool', 'system', 'migrations', 'system_debug')
        AND p.is_active = true
        ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

        GET DIAGNOSTICS perm_count = ROW_COUNT;

        RAISE NOTICE '✅ Granted % module-level permissions to super_admin', perm_count;
    END IF;
END $$;

-- Step 5: Verify results
DO $$
DECLARE
    perm_record RECORD;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '============================================';
    RAISE NOTICE 'VERIFICATION: Module-level permissions';
    RAISE NOTICE '============================================';

    FOR perm_record IN
        SELECT code, path, level, module
        FROM permissions
        WHERE module IN ('users', 'talent_pool', 'system')
        AND level = 1
        ORDER BY module, path
    LOOP
        RAISE NOTICE '  % → path: %, level: %', perm_record.code, perm_record.path, perm_record.level;
    END LOOP;

    RAISE NOTICE '============================================';
END $$;
