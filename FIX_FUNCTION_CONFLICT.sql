-- ===========================================================================
-- FIX: Drop existing functions before recreating
-- ===========================================================================
-- This fixes the "cannot change return type" error
-- ===========================================================================

-- Drop existing functions that may have different signatures
DROP FUNCTION IF EXISTS get_all_permissions_list();
DROP FUNCTION IF EXISTS get_permission_structure();
DROP FUNCTION IF EXISTS update_role_permissions(TEXT, JSONB);
DROP FUNCTION IF EXISTS insert_permissions_from_jsonb(UUID, JSONB, TEXT);

-- Show confirmation
DO $$
BEGIN
    RAISE NOTICE '✅ Existing functions dropped successfully';
    RAISE NOTICE '';
    RAISE NOTICE 'Now you can run RUN_THIS_IN_SQL_EDITOR.sql again';
END $$;
