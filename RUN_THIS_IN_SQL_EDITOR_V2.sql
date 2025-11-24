-- ===========================================================================
-- CONSOLIDATED MIGRATION FILE V2 (All fixes included)
-- ===========================================================================
-- FIXES:
-- 1. DROP statements to avoid function conflicts
-- 2. MIN(jsonb) → array_agg (PostgreSQL compatibility)
-- 3. Use module.code instead of module.path for JSONB keys
-- ===========================================================================

-- STEP 0: Clean up existing functions
DROP FUNCTION IF EXISTS get_all_permissions_list();
DROP FUNCTION IF EXISTS get_permission_structure();
DROP FUNCTION IF EXISTS update_role_permissions(TEXT, JSONB);
DROP FUNCTION IF EXISTS insert_permissions_from_jsonb(UUID, JSONB, TEXT);

DO $$
BEGIN
    RAISE NOTICE '✅ Cleaned up existing functions';
    RAISE NOTICE '';
END $$;

-- ===========================================================================
-- CREATE AND GRANT EMAIL AUTOMATION PERMISSIONS (ALL-IN-ONE)
-- ===========================================================================
-- This migration creates permissions AND grants them in one go
-- ===========================================================================

DO $$
DECLARE
    email_auto_id UUID;
    super_admin_role_id UUID;
    hr_admin_role_id UUID;
    admin_role_id UUID;
    perm_count INTEGER := 0;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'CREATING EMAIL AUTOMATION PERMISSIONS';
    RAISE NOTICE '==========================================';

    -- STEP 1: Create email_automation module permission
    INSERT INTO permissions (code, name, description, module, path, level, is_active)
    VALUES (
        'email_automation',
        'Email Automation',
        'Access to email automation features',
        'email',
        'email_automation',
        0,
        true
    )
    ON CONFLICT (code) DO UPDATE SET
        path = EXCLUDED.path,
        level = EXCLUDED.level,
        is_active = true
    RETURNING id INTO email_auto_id;

    RAISE NOTICE 'Created/Updated email_automation module: %', email_auto_id;

    -- If no ID returned (conflict), get it
    IF email_auto_id IS NULL THEN
        SELECT id INTO email_auto_id FROM permissions WHERE code = 'email_automation';
    END IF;

    -- STEP 2: Create scheduled email permissions
    INSERT INTO permissions (code, name, description, module, path, level, parent_id, is_active)
    VALUES
        ('email_automation_scheduled_view', 'Scheduled Email - View', 'View scheduled emails', 'email', 'email_automation.scheduled.view', 2, email_auto_id, true),
        ('email_automation_scheduled_add', 'Scheduled Email - Add', 'Add scheduled emails', 'email', 'email_automation.scheduled.add', 2, email_auto_id, true),
        ('email_automation_scheduled_edit', 'Scheduled Email - Edit', 'Edit scheduled emails', 'email', 'email_automation.scheduled.edit', 2, email_auto_id, true),
        ('email_automation_scheduled_delete', 'Scheduled Email - Delete', 'Delete scheduled emails', 'email', 'email_automation.scheduled.delete', 2, email_auto_id, true)
    ON CONFLICT (code) DO UPDATE SET
        path = EXCLUDED.path,
        level = EXCLUDED.level,
        parent_id = EXCLUDED.parent_id,
        is_active = true;

    RAISE NOTICE 'Created/Updated 4 scheduled email permissions';

    -- STEP 3: Create worker settings permissions
    INSERT INTO permissions (code, name, description, module, path, level, parent_id, is_active)
    VALUES
        ('email_automation_worker_view', 'Worker Settings - View', 'View worker settings', 'email', 'email_automation.worker.view', 2, email_auto_id, true),
        ('email_automation_worker_edit', 'Worker Settings - Edit', 'Edit worker settings', 'email', 'email_automation.worker.edit', 2, email_auto_id, true)
    ON CONFLICT (code) DO UPDATE SET
        path = EXCLUDED.path,
        level = EXCLUDED.level,
        parent_id = EXCLUDED.parent_id,
        is_active = true;

    RAISE NOTICE 'Created/Updated 2 worker settings permissions';

    -- STEP 4: Verify permissions were created
    SELECT COUNT(*) INTO perm_count FROM permissions WHERE code LIKE 'email_automation%';
    RAISE NOTICE 'Total email_automation permissions in database: %', perm_count;

    IF perm_count = 0 THEN
        RAISE EXCEPTION 'Failed to create email_automation permissions!';
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'GRANTING PERMISSIONS TO ADMIN ROLES';
    RAISE NOTICE '==========================================';

    -- STEP 5: Get role IDs
    SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin';
    SELECT id INTO hr_admin_role_id FROM roles WHERE code = 'hr_admin';
    SELECT id INTO admin_role_id FROM roles WHERE code = 'admin';

    IF super_admin_role_id IS NULL THEN
        RAISE WARNING 'super_admin role not found!';
    END IF;
    IF hr_admin_role_id IS NULL THEN
        RAISE WARNING 'hr_admin role not found!';
    END IF;
    IF admin_role_id IS NULL THEN
        RAISE WARNING 'admin role not found!';
    END IF;

    -- STEP 6: Grant to super_admin
    IF super_admin_role_id IS NOT NULL THEN
        -- Delete existing grants to start fresh
        DELETE FROM role_permissions
        WHERE role_id = super_admin_role_id
        AND permission_id IN (
            SELECT id FROM permissions WHERE code LIKE 'email_automation%'
        );

        -- Grant all email_automation permissions
        INSERT INTO role_permissions (role_id, permission_id, granted)
        SELECT super_admin_role_id, id, true
        FROM permissions
        WHERE code LIKE 'email_automation%';

        SELECT COUNT(*) INTO perm_count
        FROM role_permissions rp
        JOIN permissions p ON p.id = rp.permission_id
        WHERE rp.role_id = super_admin_role_id
        AND p.code LIKE 'email_automation%';

        RAISE NOTICE 'Granted % permissions to super_admin', perm_count;
    END IF;

    -- STEP 7: Grant to hr_admin
    IF hr_admin_role_id IS NOT NULL THEN
        DELETE FROM role_permissions
        WHERE role_id = hr_admin_role_id
        AND permission_id IN (
            SELECT id FROM permissions WHERE code LIKE 'email_automation%'
        );

        INSERT INTO role_permissions (role_id, permission_id, granted)
        SELECT hr_admin_role_id, id, true
        FROM permissions
        WHERE code LIKE 'email_automation%';

        SELECT COUNT(*) INTO perm_count
        FROM role_permissions rp
        JOIN permissions p ON p.id = rp.permission_id
        WHERE rp.role_id = hr_admin_role_id
        AND p.code LIKE 'email_automation%';

        RAISE NOTICE 'Granted % permissions to hr_admin', perm_count;
    END IF;

    -- STEP 8: Grant to admin
    IF admin_role_id IS NOT NULL THEN
        DELETE FROM role_permissions
        WHERE role_id = admin_role_id
        AND permission_id IN (
            SELECT id FROM permissions WHERE code LIKE 'email_automation%'
        );

        INSERT INTO role_permissions (role_id, permission_id, granted)
        SELECT admin_role_id, id, true
        FROM permissions
        WHERE code LIKE 'email_automation%';

        SELECT COUNT(*) INTO perm_count
        FROM role_permissions rp
        JOIN permissions p ON p.id = rp.permission_id
        WHERE rp.role_id = admin_role_id
        AND p.code LIKE 'email_automation%';

        RAISE NOTICE 'Granted % permissions to admin', perm_count;
    END IF;

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'SUCCESS: PERMISSIONS CREATED AND GRANTED';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Verify with:';
    RAISE NOTICE '  SELECT COUNT(*) FROM role_permissions rp';
    RAISE NOTICE '  JOIN permissions p ON p.id = rp.permission_id';
    RAISE NOTICE '  JOIN roles r ON r.id = rp.role_id';
    RAISE NOTICE '  WHERE r.code = ''super_admin''';
    RAISE NOTICE '  AND p.code LIKE ''email_automation%%'';';
    RAISE NOTICE '';
    RAISE NOTICE 'Expected result: 6 or 7 permissions';
    RAISE NOTICE '';
END $$;

-- =============================================================================
-- MIGRATION 2: Dynamic Permission Structure (FIXED)
-- =============================================================================

-- ===========================================================================
-- DYNAMIC PERMISSION STRUCTURE RPC
-- ===========================================================================
-- Returns permission structure dynamically from database
-- No more hardcoded granularPermissionStructure!
-- ===========================================================================

-- Function to get full permission tree structure for UI
CREATE OR REPLACE FUNCTION get_permission_structure()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result JSONB := '{}'::jsonb;
    module_record RECORD;
    page_record RECORD;
    tab_record RECORD;
    action_record RECORD;
    module_obj JSONB;
    page_obj JSONB;
    tab_obj JSONB;
    actions_arr JSONB;
BEGIN
    -- Get all modules (level 0)
    FOR module_record IN
        SELECT
            code,
            name,
            path,
            metadata
        FROM permissions
        WHERE level = 0
        AND is_active = true
        ORDER BY (metadata->>'ui_order')::int NULLS LAST, code
    LOOP
        module_obj := jsonb_build_object(
            'code', module_record.code,
            'label', COALESCE(module_record.metadata->>'ui_label', module_record.name),
            'pages', '{}'::jsonb
        );

        -- Get pages for this module (level 1 or 2, parent_id = module.id)
        FOR page_record IN
            SELECT DISTINCT
                SPLIT_PART(path, '.', 2) as page_key,
                MIN(name) as name,
                (array_agg(metadata))[1] as metadata  -- FIX: Use array_agg instead of MIN for JSONB
            FROM permissions
            WHERE path LIKE module_record.path || '.%'
            AND level >= 1
            AND is_active = true
            GROUP BY SPLIT_PART(path, '.', 2)
            ORDER BY SPLIT_PART(path, '.', 2)
        LOOP
            -- Check if page has tabs (3-level path) or just actions (2-level path)
            IF EXISTS (
                SELECT 1 FROM permissions
                WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%.%'
                AND is_active = true
            ) THEN
                -- Page has tabs
                page_obj := jsonb_build_object('tabs', '{}'::jsonb);

                -- Get tabs
                FOR tab_record IN
                    SELECT DISTINCT
                        SPLIT_PART(path, '.', 3) as tab_key,
                        MIN(name) as name
                    FROM permissions
                    WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%.%'
                    AND is_active = true
                    AND SPLIT_PART(path, '.', 3) != ''
                    GROUP BY SPLIT_PART(path, '.', 3)
                    ORDER BY SPLIT_PART(path, '.', 3)
                LOOP
                    -- Get actions for this tab
                    SELECT jsonb_agg(SPLIT_PART(path, '.', 4) ORDER BY path)
                    INTO actions_arr
                    FROM permissions
                    WHERE path LIKE module_record.path || '.' || page_record.page_key || '.' || tab_record.tab_key || '.%'
                    AND is_active = true;

                    page_obj := jsonb_set(
                        page_obj,
                        ARRAY['tabs', tab_record.tab_key],
                        jsonb_build_object(
                            'label', tab_record.name,
                            'actions', COALESCE(actions_arr, '[]'::jsonb)
                        )
                    );
                END LOOP;
            ELSE
                -- Page has direct actions (no tabs)
                SELECT jsonb_agg(SPLIT_PART(path, '.', 3) ORDER BY path)
                INTO actions_arr
                FROM permissions
                WHERE path LIKE module_record.path || '.' || page_record.page_key || '.%'
                AND ARRAY_LENGTH(string_to_array(path, '.'), 1) = 3
                AND is_active = true;

                page_obj := jsonb_build_object(
                    'label', page_record.name,
                    'actions', COALESCE(actions_arr, '[]'::jsonb)
                );
            END IF;

            module_obj := jsonb_set(
                module_obj,
                ARRAY['pages', page_record.page_key],
                page_obj
            );
        END LOOP;

        -- Add module to result (use code as key, not path)
        result := jsonb_set(
            result,
            ARRAY[module_record.code],
            module_obj
        );
    END LOOP;

    RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION get_permission_structure() TO authenticated;

COMMENT ON FUNCTION get_permission_structure IS 'Returns dynamic permission structure for UI rendering - NO HARDCODING!';

-- Function to get all permissions list (flat)
CREATE OR REPLACE FUNCTION get_all_permissions_list()
RETURNS TABLE(
    id UUID,
    code TEXT,
    name TEXT,
    path TEXT,
    module TEXT,
    level INTEGER,
    parent_id UUID,
    metadata JSONB,
    is_active BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.id,
        p.code,
        p.name,
        p.path,
        p.module,
        p.level,
        p.parent_id,
        p.metadata,
        p.is_active
    FROM permissions p
    WHERE p.is_active = true
    ORDER BY
        p.module,
        p.level,
        (p.metadata->>'ui_order')::int NULLS LAST,
        p.path;
END;
$$;

GRANT EXECUTE ON FUNCTION get_all_permissions_list() TO authenticated;

COMMENT ON FUNCTION get_all_permissions_list IS 'Returns all active permissions in flat list format';

-- Test the function
DO $$
DECLARE
    structure JSONB;
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'TESTING DYNAMIC PERMISSION STRUCTURE';
    RAISE NOTICE '==========================================';

    SELECT get_permission_structure() INTO structure;

    RAISE NOTICE 'Permission structure generated:';
    RAISE NOTICE '%', jsonb_pretty(structure);

    RAISE NOTICE '';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'SUCCESS: Dynamic structure created!';
    RAISE NOTICE '==========================================';
END $$;

-- =============================================================================
-- MIGRATION 3: Pure Relational Architecture
-- =============================================================================

-- ===========================================================================
-- REMOVE JSONB - USE PURE RELATIONAL
-- ===========================================================================
-- This migration removes roles.permissions (JSONB column) completely
-- and makes relational tables the ONLY source of truth
-- ===========================================================================

-- 1. Drop sync trigger (no longer needed)
DROP TRIGGER IF EXISTS sync_permissions_trigger ON roles;
DROP FUNCTION IF EXISTS sync_permissions_on_role_update();

-- 2. Replace update_role_permissions_from_jsonb with pure relational version
DROP FUNCTION IF EXISTS update_role_permissions_from_jsonb(TEXT, JSONB);

CREATE OR REPLACE FUNCTION update_role_permissions(
    p_role_code TEXT,
    p_permissions JSONB  -- Still accept JSONB as input (for compatibility)
)
RETURNS TABLE(success BOOLEAN, message TEXT, count INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_role_id UUID;
    v_count INTEGER := 0;
    v_perm_path TEXT;
    v_perm_value BOOLEAN;
    v_permission_id UUID;
BEGIN
    -- Get role ID
    SELECT id INTO v_role_id FROM roles WHERE code = p_role_code;

    IF v_role_id IS NULL THEN
        RETURN QUERY SELECT false, 'Role not found'::TEXT, 0;
        RETURN;
    END IF;

    -- Clear existing permissions in role_permissions table
    DELETE FROM role_permissions WHERE role_id = v_role_id;

    -- Parse JSONB and insert into role_permissions (relational)
    -- Use recursive function to handle nested structure
    v_count := insert_permissions_from_jsonb(v_role_id, p_permissions, '');

    -- NO UPDATE to roles.permissions column (it will be removed!)

    RETURN QUERY SELECT true, 'Permissions updated successfully'::TEXT, v_count;
END;
$$;

-- Helper function to recursively parse JSONB and insert permissions
CREATE OR REPLACE FUNCTION insert_permissions_from_jsonb(
    p_role_id UUID,
    p_json JSONB,
    p_path TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_key TEXT;
    v_value JSONB;
    v_full_path TEXT;
    v_permission_id UUID;
    v_count INTEGER := 0;
BEGIN
    -- Loop through keys in JSONB
    FOR v_key IN SELECT jsonb_object_keys(p_json)
    LOOP
        v_value := p_json->v_key;
        v_full_path := CASE WHEN p_path = '' THEN v_key ELSE p_path || '.' || v_key END;

        -- If value is boolean (leaf node = actual permission)
        IF jsonb_typeof(v_value) = 'boolean' AND (v_value)::text::boolean = true THEN
            -- Find permission by path
            SELECT id INTO v_permission_id FROM permissions WHERE path = v_full_path;

            IF v_permission_id IS NOT NULL THEN
                -- Insert into role_permissions
                INSERT INTO role_permissions (role_id, permission_id, granted)
                VALUES (p_role_id, v_permission_id, true)
                ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

                v_count := v_count + 1;
            END IF;

        -- If value is object, recurse
        ELSIF jsonb_typeof(v_value) = 'object' THEN
            v_count := v_count + insert_permissions_from_jsonb(p_role_id, v_value, v_full_path);
        END IF;
    END LOOP;

    RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION update_role_permissions(TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION insert_permissions_from_jsonb(UUID, JSONB, TEXT) TO authenticated;

COMMENT ON FUNCTION update_role_permissions IS 'Update role permissions - PURE RELATIONAL (no JSONB column)';

-- 3. OPTIONAL: Remove permissions column from roles table
-- UNCOMMENT THIS AFTER TESTING!
-- ALTER TABLE roles DROP COLUMN IF EXISTS permissions;

-- 4. Add comment explaining new architecture
COMMENT ON TABLE role_permissions IS 'SINGLE SOURCE OF TRUTH for permissions - No JSONB column used';

-- Log success
DO $$
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE '✅ PURE RELATIONAL MIGRATION COMPLETE';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Changes:';
    RAISE NOTICE '  ✅ Dropped sync trigger';
    RAISE NOTICE '  ✅ Replaced update_role_permissions_from_jsonb';
    RAISE NOTICE '  ✅ New: update_role_permissions (pure relational)';
    RAISE NOTICE '  ℹ️  roles.permissions column NOT dropped yet';
    RAISE NOTICE '     (uncomment line 88 to drop)';
    RAISE NOTICE '';
    RAISE NOTICE 'Architecture:';
    RAISE NOTICE '  Save: Frontend → role_permissions table';
    RAISE NOTICE '  Load: Frontend → role_permissions table';
    RAISE NOTICE '  NO JSONB COLUMN USED!';
    RAISE NOTICE '';
END $$;
