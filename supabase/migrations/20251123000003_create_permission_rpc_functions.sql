-- ===========================================================================
-- CREATE RPC FUNCTIONS FOR PERMISSION QUERIES
-- ===========================================================================
-- Functions to query permissions from relational tables
-- ===========================================================================

-- Drop old functions from previous migration to avoid conflicts
DROP FUNCTION IF EXISTS get_user_permissions_relational(uuid);
DROP FUNCTION IF EXISTS get_role_permissions_relational(text);
DROP FUNCTION IF EXISTS sync_role_permissions_from_jsonb();

-- =============================================================================
-- 1. Get user permissions in nested JSONB format (compatible with UI)
-- =============================================================================

CREATE OR REPLACE FUNCTION get_user_permissions_relational(p_user_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    target_user_id UUID;
    user_role_code TEXT;
    result JSONB := '{}'::jsonb;
    perm_record RECORD;
    path_parts TEXT[];
    i INTEGER;
BEGIN
    -- Use provided user_id or current user
    target_user_id := COALESCE(p_user_id, auth.uid());

    IF target_user_id IS NULL THEN
        RETURN result;
    END IF;

    -- Get user's role
    SELECT role_code INTO user_role_code
    FROM public.profiles
    WHERE id = target_user_id;

    IF user_role_code IS NULL THEN
        RETURN result;
    END IF;

    -- OPTIMIZED: Combine role permissions and user overrides in one query
    -- This avoids multiple loops and redundant structure building
    FOR perm_record IN
        WITH combined_perms AS (
            -- Role permissions
            SELECT perm.path, true as granted
            FROM public.permissions perm
            JOIN public.role_permissions rp ON perm.id = rp.permission_id
            JOIN public.roles r ON rp.role_id = r.id
            WHERE r.code = user_role_code
              AND rp.granted = true
              AND perm.is_active = true
            
            UNION ALL
            
            -- User-specific overrides
            SELECT perm.path, up.granted
            FROM public.permissions perm
            JOIN public.user_permissions up ON perm.id = up.permission_id
            WHERE up.user_id = target_user_id
              AND (up.expires_at IS NULL OR up.expires_at > NOW())
              AND perm.is_active = true
              AND perm.path IS NOT NULL
        )
        -- Latest (overrides) win for the same path
        SELECT DISTINCT ON (path) path, granted
        FROM combined_perms
        WHERE path IS NOT NULL
        ORDER BY path, (CASE WHEN granted THEN 1 ELSE 0 END) DESC
    LOOP
        -- Split path by dots
        path_parts := string_to_array(perm_record.path, '.');

        -- Build nested JSONB structure efficiently
        FOR i IN 1..array_length(path_parts, 1) LOOP
            IF i = array_length(path_parts, 1) THEN
                -- Last element: set the value
                result := jsonb_set(result, path_parts[1:i], to_jsonb(perm_record.granted), true);
            ELSE
                -- Intermediate levels: ensure object exists
                -- Only create if it's NOT an object already
                IF NOT (result ? path_parts[i]) OR jsonb_typeof(result -> path_parts[i]) != 'object' THEN
                    -- Check full path existence to avoid overwriting existing objects
                    IF (result #> path_parts[1:i]) IS NULL THEN
                        result := jsonb_set(result, path_parts[1:i], '{}'::jsonb, true);
                    END IF;
                END IF;
            END IF;
        END LOOP;
    END LOOP;

    RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION get_user_permissions_relational(UUID) TO authenticated;

COMMENT ON FUNCTION get_user_permissions_relational IS 'Get user permissions in nested JSONB format compatible with usePermissions hook';

-- =============================================================================
-- 2. Get role permissions in nested JSONB format
-- =============================================================================

CREATE OR REPLACE FUNCTION get_role_permissions_relational(p_role_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result JSONB := '{}'::jsonb;
    perm_record RECORD;
    path_parts TEXT[];
    i INTEGER;
BEGIN
    -- OPTIMIZED: Get all granted permissions for the role in one loop
    FOR perm_record IN
        SELECT perm.path
        FROM public.permissions perm
        JOIN public.role_permissions rp ON perm.id = rp.permission_id
        JOIN public.roles r ON rp.role_id = r.id
        WHERE r.code = p_role_code
          AND rp.granted = true
          AND perm.is_active = true
        ORDER BY perm.path
    LOOP
        CONTINUE WHEN perm_record.path IS NULL;

        -- Split path by dots
        path_parts := string_to_array(perm_record.path, '.');

        -- Build nested JSONB structure efficiently
        FOR i IN 1..array_length(path_parts, 1) LOOP
            IF i = array_length(path_parts, 1) THEN
                -- Last element: set true
                result := jsonb_set(result, path_parts[1:i], 'true'::jsonb, true);
            ELSE
                -- Intermediate levels: ensure object exists
                IF NOT (result ? path_parts[i]) OR jsonb_typeof(result -> path_parts[i]) != 'object' THEN
                    IF (result #> path_parts[1:i]) IS NULL THEN
                        result := jsonb_set(result, path_parts[1:i], '{}'::jsonb, true);
                    END IF;
                END IF;
            END IF;
        END LOOP;
    END LOOP;

    RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION get_role_permissions_relational(TEXT) TO authenticated;

COMMENT ON FUNCTION get_role_permissions_relational IS 'Get role permissions in nested JSONB format';

-- =============================================================================
-- 3. Check specific permission for user
-- =============================================================================

CREATE OR REPLACE FUNCTION check_user_permission(
    p_user_id UUID,
    p_permission_path TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    has_perm BOOLEAN;
    user_role_code TEXT;
BEGIN
    -- Get user's role
    SELECT role_code INTO user_role_code
    FROM profiles
    WHERE id = p_user_id;

    IF user_role_code IS NULL THEN
        RETURN false;
    END IF;

    -- Check if user has this permission through role
    SELECT EXISTS (
        SELECT 1
        FROM roles r
        JOIN role_permissions rp ON r.id = rp.role_id
        JOIN permissions perm ON rp.permission_id = perm.id
        WHERE r.code = user_role_code
          AND perm.path = p_permission_path
          AND rp.granted = true
          AND perm.is_active = true
    ) INTO has_perm;

    -- If not found via role, check user-specific overrides
    IF NOT has_perm THEN
        SELECT COALESCE(up.granted, false) INTO has_perm
        FROM user_permissions up
        JOIN permissions perm ON up.permission_id = perm.id
        WHERE up.user_id = p_user_id
          AND perm.path = p_permission_path
          AND (up.expires_at IS NULL OR up.expires_at > NOW());
    END IF;

    RETURN COALESCE(has_perm, false);
END;
$$;

GRANT EXECUTE ON FUNCTION check_user_permission(UUID, TEXT) TO authenticated;

COMMENT ON FUNCTION check_user_permission IS 'Check if user has a specific permission by path';

-- =============================================================================
-- 4. Update role permissions from JSONB
-- =============================================================================

CREATE OR REPLACE FUNCTION update_role_permissions_from_jsonb(
    p_role_code TEXT,
    p_permissions JSONB
)
RETURNS TABLE(success BOOLEAN, message TEXT, count INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_role_id UUID;
    v_count INTEGER;
BEGIN
    -- Get role ID
    SELECT id INTO v_role_id FROM roles WHERE code = p_role_code;

    IF v_role_id IS NULL THEN
        RETURN QUERY SELECT false, 'Role not found'::TEXT, 0;
        RETURN;
    END IF;

    -- Clear existing permissions
    DELETE FROM role_permissions WHERE role_id = v_role_id;

    -- Update JSONB column
    UPDATE roles
    SET permissions = p_permissions,
        updated_at = NOW()
    WHERE id = v_role_id;

    -- Sync to relational (trigger will handle this)
    -- Count new permissions
    SELECT COUNT(*) INTO v_count
    FROM role_permissions
    WHERE role_id = v_role_id AND granted = true;

    RETURN QUERY SELECT true, 'Permissions updated successfully'::TEXT, v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION update_role_permissions_from_jsonb(TEXT, JSONB) TO authenticated;

COMMENT ON FUNCTION update_role_permissions_from_jsonb IS 'Update role permissions from JSONB (will auto-sync to relational)';

-- =============================================================================
-- 5. Get all permissions list (for UI)
-- =============================================================================

CREATE OR REPLACE FUNCTION get_all_permissions_list()
RETURNS TABLE(
    id UUID,
    code TEXT,
    name TEXT,
    path TEXT,
    module TEXT,
    level INTEGER,
    parent_id UUID,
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
        p.is_active
    FROM permissions p
    ORDER BY p.module, p.level, p.path;
END;
$$;

GRANT EXECUTE ON FUNCTION get_all_permissions_list() TO authenticated;

COMMENT ON FUNCTION get_all_permissions_list IS 'Get all permissions for permission management UI';

-- =============================================================================
-- 6. Grant/Revoke permission to role
-- =============================================================================

CREATE OR REPLACE FUNCTION grant_permission_to_role(
    p_role_code TEXT,
    p_permission_path TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_role_id UUID;
    v_perm_id UUID;
BEGIN
    -- Get role ID
    SELECT id INTO v_role_id FROM roles WHERE code = p_role_code;
    IF v_role_id IS NULL THEN
        RAISE EXCEPTION 'Role % not found', p_role_code;
    END IF;

    -- Get permission ID
    SELECT id INTO v_perm_id FROM permissions WHERE path = p_permission_path;
    IF v_perm_id IS NULL THEN
        RAISE EXCEPTION 'Permission % not found', p_permission_path;
    END IF;

    -- Insert or update
    INSERT INTO role_permissions (role_id, permission_id, granted)
    VALUES (v_role_id, v_perm_id, true)
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    -- Also update JSONB for backward compatibility
    PERFORM rebuild_role_permissions_jsonb(v_role_id);

    RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION revoke_permission_from_role(
    p_role_code TEXT,
    p_permission_path TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_role_id UUID;
    v_perm_id UUID;
BEGIN
    SELECT id INTO v_role_id FROM roles WHERE code = p_role_code;
    IF v_role_id IS NULL THEN
        RAISE EXCEPTION 'Role % not found', p_role_code;
    END IF;

    SELECT id INTO v_perm_id FROM permissions WHERE path = p_permission_path;
    IF v_perm_id IS NULL THEN
        RAISE EXCEPTION 'Permission % not found', p_permission_path;
    END IF;

    -- Update to granted = false
    INSERT INTO role_permissions (role_id, permission_id, granted)
    VALUES (v_role_id, v_perm_id, false)
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = false;

    -- Update JSONB
    PERFORM rebuild_role_permissions_jsonb(v_role_id);

    RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION grant_permission_to_role(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION revoke_permission_from_role(TEXT, TEXT) TO authenticated;

-- =============================================================================
-- 7. Rebuild JSONB from relational (for backward compatibility)
-- =============================================================================

CREATE OR REPLACE FUNCTION rebuild_role_permissions_jsonb(p_role_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result JSONB := '{}'::jsonb;
    perm_record RECORD;
    path_parts TEXT[];
    i INTEGER;
BEGIN
    -- Get all granted permissions
    FOR perm_record IN
        SELECT perm.path
        FROM permissions perm
        JOIN role_permissions rp ON perm.id = rp.permission_id
        WHERE rp.role_id = p_role_id
          AND rp.granted = true
          AND perm.path IS NOT NULL
        ORDER BY perm.path
    LOOP
        path_parts := string_to_array(perm_record.path, '.');

        FOR i IN 1..array_length(path_parts, 1) LOOP
            IF i = array_length(path_parts, 1) THEN
                result := jsonb_set(result, path_parts[1:i], 'true'::jsonb, true);
            ELSE
                IF NOT (result #> path_parts[1:i]) ? '0' THEN
                    result := jsonb_set(result, path_parts[1:i], '{}'::jsonb, true);
                END IF;
            END IF;
        END LOOP;
    END LOOP;

    -- Update roles table
    UPDATE roles SET permissions = result WHERE id = p_role_id;

    RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION rebuild_role_permissions_jsonb(UUID) TO authenticated;

COMMENT ON FUNCTION rebuild_role_permissions_jsonb IS 'Rebuild JSONB permissions column from relational tables';

-- =============================================================================
-- 8. Log completion
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE '✅ PERMISSION RPC FUNCTIONS CREATED';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'Available functions:';
    RAISE NOTICE '  - get_user_permissions_relational(user_id)';
    RAISE NOTICE '  - get_role_permissions_relational(role_code)';
    RAISE NOTICE '  - check_user_permission(user_id, path)';
    RAISE NOTICE '  - update_role_permissions_from_jsonb(role, jsonb)';
    RAISE NOTICE '  - grant_permission_to_role(role, path)';
    RAISE NOTICE '  - revoke_permission_from_role(role, path)';
    RAISE NOTICE '  - rebuild_role_permissions_jsonb(role_id)';
    RAISE NOTICE '==========================================';
END $$;
