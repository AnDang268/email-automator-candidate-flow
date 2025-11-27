-- ============================================================================
-- Fix get_user_permissions_relational - Transform FLAT to NESTED structure
-- ============================================================================
-- Problem: RPC returns flat structure {analytics_view: true}
-- Frontend needs nested: {analytics: {view: true}}
-- Sidebar checks permissions?.analytics?.view → undefined → menu hidden!
-- ============================================================================

DROP FUNCTION IF EXISTS get_user_permissions_relational(uuid);

CREATE OR REPLACE FUNCTION get_user_permissions_relational(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    user_role_code text;
    result jsonb := '{}'::jsonb;
    perm_record RECORD;
    perm_path text[];
    perm_key text;
    module_name text;
    action_name text;
BEGIN
    -- Get user's primary role
    SELECT role_code INTO user_role_code
    FROM profiles
    WHERE id = p_user_id;

    IF user_role_code IS NULL THEN
        RAISE NOTICE '❌ User % not found or has no role', p_user_id;
        RETURN result;
    END IF;

    RAISE NOTICE '✅ Loading permissions for user % with role: %', p_user_id, user_role_code;

    -- Get all permissions for the user's role from relational tables
    FOR perm_record IN
        SELECT DISTINCT
            p.code,
            p.path,
            p.module,
            p.level,
            p.name
        FROM permissions p
        INNER JOIN role_permissions rp ON p.id = rp.permission_id
        INNER JOIN roles r ON rp.role_id = r.id
        WHERE r.code = user_role_code
          AND r.is_active = true
          AND p.is_active = true
        ORDER BY p.path
    LOOP
        -- Use path field to build nested structure
        -- Example: 'analytics.view' → result.analytics.view = true
        --          'email_automation.scheduled.view' → result.email_automation.scheduled.view = true

        perm_path := string_to_array(perm_record.path, '.');

        -- Build nested JSONB structure
        IF array_length(perm_path, 1) = 1 THEN
            -- Level 0: Module only (e.g., 'analytics')
            -- Set to true (module exists)
            result := jsonb_set(result, perm_path, 'true'::jsonb, true);

        ELSIF array_length(perm_path, 1) = 2 THEN
            -- Level 1: Module.action (e.g., 'analytics.view')
            module_name := perm_path[1];
            action_name := perm_path[2];

            -- Initialize module object if doesn't exist
            IF NOT (result ? module_name) THEN
                result := jsonb_set(result, ARRAY[module_name], '{}'::jsonb, true);
            END IF;

            -- Set action
            result := jsonb_set(result, ARRAY[module_name, action_name], 'true'::jsonb, true);

        ELSIF array_length(perm_path, 1) = 3 THEN
            -- Level 2: Module.submodule.action (e.g., 'email_automation.scheduled.view')
            module_name := perm_path[1];

            -- Initialize module if doesn't exist
            IF NOT (result ? module_name) THEN
                result := jsonb_set(result, ARRAY[module_name], '{}'::jsonb, true);
            END IF;

            -- Initialize submodule if doesn't exist
            IF NOT (result->module_name ? perm_path[2]) THEN
                result := jsonb_set(result, ARRAY[module_name, perm_path[2]], '{}'::jsonb, true);
            END IF;

            -- Set action
            result := jsonb_set(result, perm_path, 'true'::jsonb, true);

        ELSIF array_length(perm_path, 1) >= 4 THEN
            -- Level 3+: Deep nesting (e.g., 'vote_show.admin.judges.add')
            -- Dynamically build path
            module_name := perm_path[1];

            -- Initialize module
            IF NOT (result ? module_name) THEN
                result := jsonb_set(result, ARRAY[module_name], '{}'::jsonb, true);
            END IF;

            -- Build nested path progressively
            FOR i IN 2..(array_length(perm_path, 1) - 1) LOOP
                perm_key := array_to_string(perm_path[1:i], '.');
                IF NOT (result #> perm_path[1:i-1] ? perm_path[i]) THEN
                    result := jsonb_set(result, perm_path[1:i], '{}'::jsonb, true);
                END IF;
            END LOOP;

            -- Set final action
            result := jsonb_set(result, perm_path, 'true'::jsonb, true);
        END IF;

        RAISE NOTICE '  ✅ Granted: % (path: %)', perm_record.code, perm_record.path;
    END LOOP;

    -- Apply user-specific permission overrides (personal permissions)
    FOR perm_record IN
        SELECT
            p.path,
            up.granted
        FROM permissions p
        INNER JOIN user_permissions up ON p.id = up.permission_id
        WHERE up.user_id = p_user_id
          AND (up.expires_at IS NULL OR up.expires_at > NOW())
          AND p.is_active = true
    LOOP
        perm_path := string_to_array(perm_record.path, '.');

        -- Override with user-specific value (true or false)
        result := jsonb_set(result, perm_path, to_jsonb(perm_record.granted), true);

        RAISE NOTICE '  🔄 Override: % = %', perm_record.path, perm_record.granted;
    END LOOP;

    -- Count keys properly (jsonb_object_keys returns SET, not single value)
    RAISE NOTICE '✅ Final permissions structure built successfully';

    RETURN result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_user_permissions_relational(uuid) TO authenticated;

COMMENT ON FUNCTION get_user_permissions_relational(uuid) IS
'Returns user permissions in NESTED structure for frontend consumption.
Transforms flat DB structure (analytics_view) to nested (analytics.view).
Includes role permissions + user-specific overrides.';

-- ============================================================================
-- Verification Query
-- ============================================================================

DO $$
DECLARE
    test_result jsonb;
    super_admin_id uuid;
BEGIN
    -- Find a super_admin user for testing
    SELECT id INTO super_admin_id
    FROM profiles
    WHERE role_code = 'super_admin'
    LIMIT 1;

    IF super_admin_id IS NOT NULL THEN
        RAISE NOTICE '============================================';
        RAISE NOTICE 'Testing RPC function with super_admin user: %', super_admin_id;
        RAISE NOTICE '============================================';

        -- Call function
        SELECT get_user_permissions_relational(super_admin_id) INTO test_result;

        RAISE NOTICE '';
        RAISE NOTICE 'Sample of returned structure:';
        RAISE NOTICE '  analytics: %', test_result->'analytics';
        RAISE NOTICE '  candidates: %', test_result->'candidates';
        RAISE NOTICE '  calendar: %', test_result->'calendar';
        RAISE NOTICE '  email_automation: %', test_result->'email_automation';
        RAISE NOTICE '';
        RAISE NOTICE 'Expected structure:';
        RAISE NOTICE '  analytics: {"view": true, "add": true, "edit": true, "delete": true}';
        RAISE NOTICE '  candidates: {"view": true, "add": true, ...}';
        RAISE NOTICE '============================================';
    ELSE
        RAISE NOTICE '⚠️  No super_admin user found for testing';
    END IF;
END $$;
