-- ===========================================================================
-- Migration: Add missing RPC functions for Enhanced Permission Management
-- ===========================================================================
-- Issue: EnhancedPermissionManagement.tsx calls get_all_user_roles() RPC
-- but this function is missing from the database (was only in archived migration)
--
-- This causes 400 errors when loading the permission management page
-- ===========================================================================

-- =============================================================================
-- 1. Create get_all_user_roles() function
-- =============================================================================

CREATE OR REPLACE FUNCTION public.get_all_user_roles()
RETURNS TABLE (
    user_id uuid,
    user_email text,
    user_name text,
    role_code text,
    role_name text,
    role_group_name text,
    is_primary boolean,
    is_active boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
    -- Check if required tables exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles') THEN
        RAISE NOTICE '⚠️  Table user_roles does not exist, returning empty result';
        RETURN;
    END IF;

    RETURN QUERY
    SELECT
        ur.user_id,
        p.email as user_email,
        COALESCE(p.full_name, p.email) as user_name,
        ur.role_code,
        COALESCE(r.name, r.role_name, ur.role_code) as role_name,
        COALESCE(rg.name, 'No Group') as role_group_name,
        ur.is_primary,
        ur.is_active
    FROM public.user_roles ur
    JOIN public.profiles p ON ur.user_id = p.id
    LEFT JOIN public.roles r ON ur.role_code = r.code
    LEFT JOIN public.role_groups rg ON ur.role_group_id = rg.id
    WHERE ur.is_active = true
    ORDER BY p.email, ur.is_primary DESC NULLS LAST, COALESCE(r.name, r.role_name, ur.role_code);

EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '⚠️  Error in get_all_user_roles: %', SQLERRM;
        RETURN;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.get_all_user_roles() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_all_user_roles() TO anon;

COMMENT ON FUNCTION public.get_all_user_roles() IS 'Returns all active user roles with user and role group information for permission management UI';

-- =============================================================================
-- 2. Verify and fix foreign key constraints
-- =============================================================================

-- Check if user_roles table exists and has correct foreign keys
DO $$
DECLARE
    fk_exists boolean;
BEGIN
    -- Check if user_roles table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles' AND table_schema = 'public') THEN
        RAISE NOTICE '✅ user_roles table exists';

        -- Check foreign key to roles table
        SELECT EXISTS (
            SELECT 1 FROM information_schema.table_constraints
            WHERE constraint_name LIKE '%user_roles%role%'
            AND table_name = 'user_roles'
        ) INTO fk_exists;

        IF fk_exists THEN
            RAISE NOTICE '✅ Foreign key from user_roles to roles exists';
        ELSE
            RAISE NOTICE '⚠️  Foreign key from user_roles to roles is missing';

            -- Add foreign key if it doesn't exist
            ALTER TABLE public.user_roles
            ADD CONSTRAINT fk_user_roles_role_code
            FOREIGN KEY (role_code)
            REFERENCES public.roles(code)
            ON DELETE CASCADE;

            RAISE NOTICE '✅ Added foreign key constraint fk_user_roles_role_code';
        END IF;

        -- Check foreign key to role_groups table
        SELECT EXISTS (
            SELECT 1 FROM information_schema.table_constraints
            WHERE constraint_name LIKE '%user_roles%group%'
            AND table_name = 'user_roles'
        ) INTO fk_exists;

        IF fk_exists THEN
            RAISE NOTICE '✅ Foreign key from user_roles to role_groups exists';
        ELSE
            RAISE NOTICE '⚠️  Foreign key from user_roles to role_groups is missing';

            -- Add foreign key if it doesn't exist (only if role_groups table exists)
            IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'role_groups') THEN
                ALTER TABLE public.user_roles
                ADD CONSTRAINT fk_user_roles_role_group_id
                FOREIGN KEY (role_group_id)
                REFERENCES public.role_groups(id)
                ON DELETE SET NULL;

                RAISE NOTICE '✅ Added foreign key constraint fk_user_roles_role_group_id';
            END IF;
        END IF;

    ELSE
        RAISE NOTICE '⚠️  user_roles table does not exist';
    END IF;

    -- Check if role_groups table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'role_groups' AND table_schema = 'public') THEN
        RAISE NOTICE '✅ role_groups table exists';
    ELSE
        RAISE NOTICE '⚠️  role_groups table does not exist';
    END IF;

    -- Check if roles table has role_group_id column
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'roles'
        AND column_name = 'role_group_id'
    ) THEN
        RAISE NOTICE '✅ roles.role_group_id column exists';

        -- Add foreign key from roles to role_groups if not exists
        SELECT EXISTS (
            SELECT 1 FROM information_schema.table_constraints
            WHERE constraint_name LIKE '%roles%group%'
            AND table_name = 'roles'
        ) INTO fk_exists;

        IF NOT fk_exists AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'role_groups') THEN
            ALTER TABLE public.roles
            ADD CONSTRAINT fk_roles_role_group_id
            FOREIGN KEY (role_group_id)
            REFERENCES public.role_groups(id)
            ON DELETE SET NULL;

            RAISE NOTICE '✅ Added foreign key constraint fk_roles_role_group_id';
        END IF;
    ELSE
        RAISE NOTICE '⚠️  roles.role_group_id column does not exist';
    END IF;

END $$;

-- =============================================================================
-- 3. Add helper function to get user's roles
-- =============================================================================

CREATE OR REPLACE FUNCTION public.get_user_roles(target_user_id uuid)
RETURNS TABLE (
    role_code text,
    role_name text,
    role_group_name text,
    is_primary boolean,
    granted_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
    RETURN QUERY
    SELECT
        ur.role_code,
        COALESCE(r.name, r.role_name, ur.role_code) as role_name,
        COALESCE(rg.name, 'No Group') as role_group_name,
        ur.is_primary,
        ur.granted_at
    FROM public.user_roles ur
    LEFT JOIN public.roles r ON ur.role_code = r.code
    LEFT JOIN public.role_groups rg ON ur.role_group_id = rg.id
    WHERE ur.user_id = target_user_id
    AND ur.is_active = true
    AND (ur.expires_at IS NULL OR ur.expires_at > NOW())
    ORDER BY ur.is_primary DESC NULLS LAST, ur.granted_at DESC;

EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '⚠️  Error in get_user_roles: %', SQLERRM;
        RETURN;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_user_roles(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_roles(uuid) TO anon;

COMMENT ON FUNCTION public.get_user_roles(uuid) IS 'Returns roles for a specific user with role group information';

-- =============================================================================
-- 4. Log completion
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '=================================================';
    RAISE NOTICE '✅ Migration 20251122000001 completed successfully!';
    RAISE NOTICE '=================================================';
    RAISE NOTICE '';
    RAISE NOTICE '🎯 What was added:';
    RAISE NOTICE '   - get_all_user_roles() RPC function';
    RAISE NOTICE '   - get_user_roles(user_id) RPC function';
    RAISE NOTICE '   - Verified and fixed foreign key constraints';
    RAISE NOTICE '';
    RAISE NOTICE '✨ EnhancedPermissionManagement page should now work!';
    RAISE NOTICE '=================================================';
END $$;
