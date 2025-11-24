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
