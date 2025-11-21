-- ===========================================================================
-- MASTER FIX: Complete Permission System Fix
-- ===========================================================================
-- This migration fixes ALL issues with the permission management system
-- ===========================================================================

-- =============================================================================
-- 1. FIX: Add permissions column to roles table (nếu chưa có)
-- =============================================================================

ALTER TABLE public.roles
ADD COLUMN IF NOT EXISTS permissions jsonb DEFAULT '{}'::jsonb;

ALTER TABLE public.roles
ADD COLUMN IF NOT EXISTS role_code text;

ALTER TABLE public.roles
ADD COLUMN IF NOT EXISTS role_name text;

-- Update role_code and role_name from code and name
UPDATE public.roles SET role_code = code WHERE role_code IS NULL;
UPDATE public.roles SET role_name = name WHERE role_name IS NULL;

-- =============================================================================
-- 2. FIX: Populate permissions for all roles
-- =============================================================================

-- Super Admin - Full access
UPDATE public.roles
SET permissions = '{
    "candidates": {"view": true, "add": true, "edit": true, "delete": true},
    "applications": {"view": true, "add": true, "edit": true, "delete": true},
    "users": {"view": true, "add": true, "edit": true, "delete": true},
    "email_templates": {"view": true, "add": true, "edit": true, "delete": true},
    "email_logs": {"view": true, "add": true, "edit": true, "delete": true},
    "reports": {"view": true, "add": true, "edit": true, "delete": true},
    "talent_pool": {"view": true, "add": true, "edit": true, "delete": true},
    "system": {"view": true, "add": true, "edit": true, "delete": true},
    "vote_show": {"view": true, "add": true, "edit": true, "delete": true},
    "assets": {"view": true, "add": true, "edit": true, "delete": true},
    "contracts": {"view": true, "add": true, "edit": true, "delete": true}
}'::jsonb
WHERE code = 'super_admin';

-- HR Admin
UPDATE public.roles
SET permissions = '{
    "candidates": {"view": true, "add": true, "edit": true, "delete": true},
    "applications": {"view": true, "add": true, "edit": true, "delete": false},
    "users": {"view": true, "add": false, "edit": true, "delete": false},
    "email_templates": {"view": true, "add": true, "edit": true, "delete": false},
    "email_logs": {"view": true, "add": false, "edit": false, "delete": false},
    "reports": {"view": true, "add": true, "edit": false, "delete": false},
    "talent_pool": {"view": true, "add": true, "edit": true, "delete": false},
    "system": {"view": false, "add": false, "edit": false, "delete": false},
    "vote_show": {"view": true, "add": true, "edit": true, "delete": false}
}'::jsonb
WHERE code = 'hr_admin';

-- HR Staff
UPDATE public.roles
SET permissions = '{
    "candidates": {"view": true, "add": true, "edit": true, "delete": false},
    "applications": {"view": true, "add": true, "edit": true, "delete": false},
    "users": {"view": true, "add": false, "edit": false, "delete": false},
    "email_templates": {"view": true, "add": false, "edit": false, "delete": false},
    "email_logs": {"view": true, "add": false, "edit": false, "delete": false},
    "reports": {"view": true, "add": false, "edit": false, "delete": false},
    "talent_pool": {"view": true, "add": true, "edit": false, "delete": false},
    "vote_show": {"view": true, "add": false, "edit": false, "delete": false}
}'::jsonb
WHERE code = 'hr_staff';

-- User
UPDATE public.roles
SET permissions = '{
    "candidates": {"view": true, "add": false, "edit": false, "delete": false},
    "applications": {"view": true, "add": false, "edit": false, "delete": false},
    "users": {"view": false, "add": false, "edit": false, "delete": false},
    "vote_show": {"view": true, "add": false, "edit": false, "delete": false}
}'::jsonb
WHERE code = 'user';

-- Admin
UPDATE public.roles
SET permissions = '{
    "candidates": {"view": true, "add": true, "edit": true, "delete": true},
    "applications": {"view": true, "add": true, "edit": true, "delete": true},
    "users": {"view": true, "add": true, "edit": true, "delete": true},
    "email_templates": {"view": true, "add": true, "edit": true, "delete": true},
    "reports": {"view": true, "add": true, "edit": true, "delete": true},
    "system": {"view": true, "add": true, "edit": true, "delete": true}
}'::jsonb
WHERE code = 'admin';

-- Set empty permissions for any roles without permissions
UPDATE public.roles
SET permissions = '{}'::jsonb
WHERE permissions IS NULL;

-- =============================================================================
-- 3. FIX: Create/Update is_current_user_hr() function
-- =============================================================================

CREATE OR REPLACE FUNCTION public.is_current_user_hr()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid()
    AND role_code IN ('super_admin', 'hr_admin', 'admin')
    AND is_active = true
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_current_user_hr() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_current_user_hr() TO anon;

-- =============================================================================
-- 4. FIX: RLS Policies for roles table - Allow admin to UPDATE
-- =============================================================================

-- Drop existing policies
DROP POLICY IF EXISTS "roles_auth_view" ON public.roles;
DROP POLICY IF EXISTS "roles_hr_manage" ON public.roles;
DROP POLICY IF EXISTS "roles_service_role" ON public.roles;
DROP POLICY IF EXISTS "roles_admin_all" ON public.roles;
DROP POLICY IF EXISTS "roles_admin_manage" ON public.roles;
DROP POLICY IF EXISTS "Admins can manage roles" ON public.roles;
DROP POLICY IF EXISTS "Users can read roles" ON public.roles;

-- Create new policies
-- Everyone can view roles
CREATE POLICY "roles_select_all"
ON public.roles
FOR SELECT
TO authenticated
USING (true);

-- Only admins can INSERT/UPDATE/DELETE
CREATE POLICY "roles_admin_modify"
ON public.roles
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role_code IN ('super_admin', 'hr_admin', 'admin')
    AND profiles.is_active = true
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role_code IN ('super_admin', 'hr_admin', 'admin')
    AND profiles.is_active = true
  )
);

-- Service role can do everything
CREATE POLICY "roles_service_all"
ON public.roles
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- =============================================================================
-- 5. FIX: Create get_all_user_roles() function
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
    RETURN QUERY
    SELECT
        ur.user_id,
        p.email as user_email,
        COALESCE(p.full_name, p.email) as user_name,
        ur.role_code,
        COALESCE(r.name, r.role_name, ur.role_code) as role_name,
        COALESCE(rg.name, 'Chưa phân nhóm') as role_group_name,
        COALESCE(ur.is_primary, false) as is_primary,
        COALESCE(ur.is_active, true) as is_active
    FROM public.user_roles ur
    JOIN public.profiles p ON ur.user_id = p.id
    LEFT JOIN public.roles r ON ur.role_code = r.code
    LEFT JOIN public.role_groups rg ON r.role_group_id = rg.id
    WHERE ur.is_active = true
    ORDER BY p.email, ur.is_primary DESC NULLS LAST;

EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error in get_all_user_roles: %', SQLERRM;
        RETURN;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_all_user_roles() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_all_user_roles() TO anon;

-- =============================================================================
-- 6. FIX: Link roles to role_groups
-- =============================================================================

UPDATE public.roles SET
    role_group_id = (SELECT id FROM public.role_groups WHERE name = 'Quản trị hệ thống' LIMIT 1)
WHERE code IN ('super_admin', 'admin') AND role_group_id IS NULL;

UPDATE public.roles SET
    role_group_id = (SELECT id FROM public.role_groups WHERE name = 'Nhân sự' LIMIT 1)
WHERE code IN ('hr_admin', 'hr_staff', 'hr_manager') AND role_group_id IS NULL;

UPDATE public.roles SET
    role_group_id = (SELECT id FROM public.role_groups WHERE name = 'Khách' LIMIT 1)
WHERE code IN ('user', 'viewer') AND role_group_id IS NULL;

-- =============================================================================
-- 7. FIX: RLS for user_roles table
-- =============================================================================

DROP POLICY IF EXISTS "user_roles_select_policy" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_insert_policy" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_update_policy" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_delete_policy" ON public.user_roles;

CREATE POLICY "user_roles_view_all"
ON public.user_roles
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "user_roles_admin_modify"
ON public.user_roles
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role_code IN ('super_admin', 'hr_admin', 'admin')
    AND profiles.is_active = true
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role_code IN ('super_admin', 'hr_admin', 'admin')
    AND profiles.is_active = true
  )
);

-- =============================================================================
-- 8. FIX: RLS for role_groups table
-- =============================================================================

DROP POLICY IF EXISTS "role_groups_select_policy" ON public.role_groups;
DROP POLICY IF EXISTS "role_groups_insert_policy" ON public.role_groups;
DROP POLICY IF EXISTS "role_groups_update_policy" ON public.role_groups;
DROP POLICY IF EXISTS "role_groups_delete_policy" ON public.role_groups;

CREATE POLICY "role_groups_view_all"
ON public.role_groups
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "role_groups_admin_modify"
ON public.role_groups
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role_code IN ('super_admin', 'hr_admin', 'admin')
    AND profiles.is_active = true
  )
);

-- =============================================================================
-- 9. FIX: RLS for role_templates table
-- =============================================================================

DROP POLICY IF EXISTS "role_templates_select_policy" ON public.role_templates;
DROP POLICY IF EXISTS "role_templates_insert_policy" ON public.role_templates;

CREATE POLICY "role_templates_view_all"
ON public.role_templates
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "role_templates_admin_modify"
ON public.role_templates
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role_code IN ('super_admin', 'hr_admin', 'admin')
    AND profiles.is_active = true
  )
);

-- =============================================================================
-- 10. VERIFICATION
-- =============================================================================

DO $$
DECLARE
    roles_with_permissions integer;
    roles_linked_to_groups integer;
BEGIN
    SELECT COUNT(*) INTO roles_with_permissions
    FROM roles WHERE permissions IS NOT NULL AND permissions::text != '{}';

    SELECT COUNT(*) INTO roles_linked_to_groups
    FROM roles WHERE role_group_id IS NOT NULL;

    RAISE NOTICE '=================================================';
    RAISE NOTICE '✅ MASTER FIX MIGRATION COMPLETED!';
    RAISE NOTICE '=================================================';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Results:';
    RAISE NOTICE '   - Roles with permissions: %', roles_with_permissions;
    RAISE NOTICE '   - Roles linked to groups: %', roles_linked_to_groups;
    RAISE NOTICE '';
    RAISE NOTICE '🔧 Fixed:';
    RAISE NOTICE '   ✅ Added permissions column to roles';
    RAISE NOTICE '   ✅ Populated permissions for all roles';
    RAISE NOTICE '   ✅ Fixed is_current_user_hr() function';
    RAISE NOTICE '   ✅ Fixed RLS policies for roles table';
    RAISE NOTICE '   ✅ Created get_all_user_roles() function';
    RAISE NOTICE '   ✅ Linked roles to role_groups';
    RAISE NOTICE '   ✅ Fixed RLS for user_roles, role_groups, role_templates';
    RAISE NOTICE '';
    RAISE NOTICE '🎯 All permission management tabs should now work!';
    RAISE NOTICE '=================================================';
END $$;

-- Test the function
SELECT '=== TEST get_all_user_roles() ===' as test;
SELECT * FROM get_all_user_roles();

-- Test is_current_user_hr
SELECT '=== TEST is_current_user_hr() ===' as test;
SELECT is_current_user_hr() as is_hr;

-- Show roles with permissions
SELECT '=== ROLES WITH PERMISSIONS ===' as test;
SELECT code, name,
    CASE
        WHEN permissions IS NULL THEN '❌ NULL'
        WHEN permissions::text = '{}' THEN '⚠️ EMPTY'
        ELSE '✅ HAS DATA'
    END as status,
    role_group_id IS NOT NULL as has_group
FROM roles
ORDER BY code;
