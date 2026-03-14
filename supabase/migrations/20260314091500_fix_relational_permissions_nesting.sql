-- Fix nesting logic in relational permission RPC functions
-- Problem: When a user has both a parent permission (e.g., 'module') and a child (e.g., 'module.sub.view'), 
-- the parent leaf (true/false) would overwrite or block the creation of the nested object.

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

    -- Combine role permissions and user overrides in one query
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

        -- Build nested JSONB structure
        FOR i IN 1..array_length(path_parts, 1) LOOP
            IF i = array_length(path_parts, 1) THEN
                -- Last element: set the value, but ONLY if we haven't already created a deeper structure here
                -- We prioritize objects (nesting) over leaf booleans to ensure UI checks like .view still work
                IF (result #> path_parts[1:i]) IS NULL OR jsonb_typeof(result #> path_parts[1:i]) != 'object' THEN
                    result := jsonb_set(result, path_parts[1:i], to_jsonb(perm_record.granted), true);
                END IF;
            ELSE
                -- Intermediate levels: ensure object exists
                -- If it's currently NULL or a boolean (from a previous leaf assignment), convert it to an object
                IF (result #> path_parts[1:i]) IS NULL OR jsonb_typeof(result #> path_parts[1:i]) != 'object' THEN
                    result := jsonb_set(result, path_parts[1:i], '{}'::jsonb, true);
                END IF;
            END IF;
        END LOOP;
    END LOOP;

    RETURN result;
END;
$$;

-- Also apply the same fix to role permissions function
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

        path_parts := string_to_array(perm_record.path, '.');

        FOR i IN 1..array_length(path_parts, 1) LOOP
            IF i = array_length(path_parts, 1) THEN
                IF (result #> path_parts[1:i]) IS NULL OR jsonb_typeof(result #> path_parts[1:i]) != 'object' THEN
                    result := jsonb_set(result, path_parts[1:i], 'true'::jsonb, true);
                END IF;
            ELSE
                IF (result #> path_parts[1:i]) IS NULL OR jsonb_typeof(result #> path_parts[1:i]) != 'object' THEN
                    result := jsonb_set(result, path_parts[1:i], '{}'::jsonb, true);
                END IF;
            END IF;
        END LOOP;
    END LOOP;

    RETURN result;
END;
$$;

-- Also fix rebuild_role_permissions_jsonb function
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
                IF (result #> path_parts[1:i]) IS NULL OR jsonb_typeof(result #> path_parts[1:i]) != 'object' THEN
                    result := jsonb_set(result, path_parts[1:i], 'true'::jsonb, true);
                END IF;
            ELSE
                IF (result #> path_parts[1:i]) IS NULL OR jsonb_typeof(result #> path_parts[1:i]) != 'object' THEN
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
