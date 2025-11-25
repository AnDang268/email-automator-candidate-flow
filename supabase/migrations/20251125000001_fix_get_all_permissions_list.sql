-- ============================================================================
-- Fix get_all_permissions_list() function conflict
-- ============================================================================
-- Drop and recreate the function with correct signature

-- Drop existing function (all overloads)
DROP FUNCTION IF EXISTS get_all_permissions_list();
DROP FUNCTION IF EXISTS get_all_permissions_list(text);

-- Recreate function with correct signature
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
    perm_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO perm_count
    FROM get_all_permissions_list();

    RAISE NOTICE '✅ Function get_all_permissions_list() works correctly';
    RAISE NOTICE '   Total permissions: %', perm_count;
END $$;
