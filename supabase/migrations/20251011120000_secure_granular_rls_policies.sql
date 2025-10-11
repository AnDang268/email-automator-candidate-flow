
-- =============================================================================
-- MIGRATION: SECURE GRANULAR RLS POLICIES
-- DATE: 2025-10-11
-- REASON: The existing RLS policies are too permissive (allow select for all
-- authenticated users) and do not use the granular, multi-role permission
-- system. This migration fixes that critical security vulnerability.
-- =============================================================================

-- =============================================================================
-- STEP 1: CREATE THE RLS PERMISSION CHECKER FUNCTION
-- This function is the core of the new RLS system. It checks if the
-- currently authenticated user has a specific permission code by checking all
-- their assigned roles and individual permission overrides.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.check_permission(permission_code_to_check TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    has_perm BOOLEAN;
BEGIN
    -- This statement checks for permission grants in a hierarchical order:
    -- 1. A specific denial on the user_permissions table always wins and returns false immediately.
    -- 2. A specific grant on the user_permissions table returns true.
    -- 3. If no user-specific override exists, it checks if any of the user's active roles have the permission.
    SELECT EXISTS (
        SELECT 1
        FROM public.user_roles ur
        JOIN public.roles r ON ur.role_code = r.code
        JOIN public.role_permissions rp ON r.id = rp.role_id
        JOIN public.permissions p ON rp.permission_id = p.id
        WHERE ur.user_id = auth.uid()
          AND p.code = permission_code_to_check
          AND ur.is_active = true
          AND (ur.expires_at IS NULL OR ur.expires_at > NOW())
          -- And ensure there isn't a specific denial for this user and permission
          AND NOT EXISTS (
              SELECT 1
              FROM public.user_permissions up_deny
              JOIN public.permissions p_deny ON up_deny.permission_id = p_deny.id
              WHERE up_deny.user_id = auth.uid()
                AND p_deny.code = permission_code_to_check
                AND up_deny.granted = false
          )
    )
    OR EXISTS (
        -- Check for a specific grant on the user_permissions table
        SELECT 1
        FROM public.user_permissions up_grant
        JOIN public.permissions p_grant ON up_grant.permission_id = p_grant.id
        WHERE up_grant.user_id = auth.uid()
          AND p_grant.code = permission_code_to_check
          AND up_grant.granted = true
    )
    INTO has_perm;

    RETURN has_perm;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.check_permission(TEXT) TO authenticated;

-- =============================================================================
-- STEP 2: ADD MISSING PERMISSIONS FOR ASSET MANAGEMENT
-- The old system lacked granular permissions for the asset management module.
-- =============================================================================
INSERT INTO public.permissions (code, name, description, module) VALUES
    ('assets_view_all', 'View All Assets', 'Can view all records in basic_assets, user_resources, and contracts', 'assets'),
    ('assets_view_own', 'View Own Assets', 'Can view assets assigned to them', 'assets'),
    ('assets_edit', 'Edit Assets', 'Can edit records in asset tables', 'assets'),
    ('assets_delete', 'Delete Assets', 'Can delete records from asset tables', 'assets'),
    ('hr_view_all', 'View All HR Data', 'Can view all candidates and applications', 'hr')
ON CONFLICT (code) DO NOTHING;

-- =============================================================================
-- STEP 3: ASSIGN NEW PERMISSIONS TO EXISTING ROLES
-- Assign the new asset permissions to the appropriate roles.
-- =============================================================================
DO $$
DECLARE
    super_admin_role_id uuid := (SELECT id FROM roles WHERE code = 'super_admin');
    hr_admin_role_id uuid := (SELECT id FROM roles WHERE code = 'hr_admin');
    hr_staff_role_id uuid := (SELECT id FROM roles WHERE code = 'hr_staff');
    user_role_id uuid := (SELECT id FROM roles WHERE code = 'user');
BEGIN
    -- Super Admins and HR Admins get full asset management permissions
    INSERT INTO public.role_permissions (role_id, permission_id)
    SELECT r.id, p.id
    FROM roles r, permissions p
    WHERE r.code IN ('super_admin', 'hr_admin') AND p.module = 'assets'
    ON CONFLICT (role_id, permission_id) DO NOTHING;

    -- HR Staff get view-all and edit permissions for assets
    INSERT INTO public.role_permissions (role_id, permission_id)
    SELECT hr_staff_role_id, p.id
    FROM permissions p
    WHERE p.code IN ('assets_view_all', 'assets_edit')
    ON CONFLICT (role_id, permission_id) DO NOTHING;

    -- Regular users get permission to view their own assets
    INSERT INTO public.role_permissions (role_id, permission_id)
    SELECT user_role_id, id FROM permissions WHERE code = 'assets_view_own'
    ON CONFLICT (role_id, permission_id) DO NOTHING;

    -- Also grant HR roles the new 'hr_view_all' permission
    INSERT INTO public.role_permissions (role_id, permission_id)
    SELECT r.id, p.id
    FROM roles r, permissions p
    WHERE r.code IN ('super_admin', 'hr_admin', 'hr_staff') AND p.code = 'hr_view_all'
    ON CONFLICT (role_id, permission_id) DO NOTHING;
END $$;


-- =============================================================================
-- STEP 4: DROP OLD INSECURE POLICIES
-- Remove all the overly permissive policies from the target tables.
-- =============================================================================

-- Drop policies for candidates
DROP POLICY IF EXISTS "HR can manage candidates" ON public.candidates;
DROP POLICY IF EXISTS "Regular users can view candidates" ON public.candidates;

-- Drop policies for applications
DROP POLICY IF EXISTS "HR can manage applications" ON public.applications;
DROP POLICY IF EXISTS "Regular users can view applications" ON public.applications;

-- Drop policies for basic_assets
DROP POLICY IF EXISTS "basic_assets_authenticated_read" ON public.basic_assets;
DROP POLICY IF EXISTS "basic_assets_authenticated_insert" ON public.basic_assets;
DROP POLICY IF EXISTS "basic_assets_authenticated_update" ON public.basic_assets;
DROP POLICY IF EXISTS "basic_assets_authenticated_delete" ON public.basic_assets;

-- Drop policies for user_resources
DROP POLICY IF EXISTS "user_resources_authenticated_read" ON public.user_resources;
DROP POLICY IF EXISTS "user_resources_authenticated_insert" ON public.user_resources;
DROP POLICY IF EXISTS "user_resources_authenticated_update" ON public.user_resources;
DROP POLICY IF EXISTS "user_resources_authenticated_delete" ON public.user_resources;

-- Drop policies for contracts
DROP POLICY IF EXISTS "contracts_authenticated_read" ON public.contracts;
DROP POLICY IF EXISTS "contracts_authenticated_insert" ON public.contracts;
DROP POLICY IF EXISTS "contracts_authenticated_update" ON public.contracts;
DROP POLICY IF EXISTS "contracts_authenticated_delete" ON public.contracts;


-- =============================================================================
-- STEP 5: CREATE NEW, SECURE, GRANULAR RLS POLICIES
-- =============================================================================

-- Policies for: candidates
CREATE POLICY "Users can view candidates if they have permission" ON public.candidates
    FOR SELECT USING (check_permission('hr_view_all'));
CREATE POLICY "Users can manage candidates if they have permission" ON public.candidates
    FOR ALL USING (check_permission('hr_manage_candidates'))
    WITH CHECK (check_permission('hr_manage_candidates'));

-- Policies for: applications
CREATE POLICY "Users can view applications if they have permission" ON public.applications
    FOR SELECT USING (check_permission('hr_view_all'));
CREATE POLICY "Users can manage applications if they have permission" ON public.applications
    FOR ALL USING (check_permission('hr_manage_applications'))
    WITH CHECK (check_permission('hr_manage_applications'));

-- Policies for: basic_assets
CREATE POLICY "Admins can manage all assets" ON public.basic_assets
    FOR ALL USING (check_permission('assets_delete')) -- Delete is the highest perm
    WITH CHECK (check_permission('assets_edit'));
CREATE POLICY "Users can view all assets with permission" ON public.basic_assets
    FOR SELECT USING (check_permission('assets_view_all'));
-- Note: A policy for 'assets_view_own' requires a column linking the asset to the user, e.g., 'assigned_to_user_id'.
-- Assuming 'assigned_to' is a text field with user's name, a more complex check is needed.
-- For now, we rely on the 'assets_view_all' permission for simplicity. A future task could be to add a user FK.

-- Policies for: user_resources
CREATE POLICY "Admins can manage all user resources" ON public.user_resources
    FOR ALL USING (check_permission('assets_delete'))
    WITH CHECK (check_permission('assets_edit'));
CREATE POLICY "Users can view all user resources with permission" ON public.user_resources
    FOR SELECT USING (check_permission('assets_view_all'));
CREATE POLICY "Users can view their own assigned resources" ON public.user_resources
    FOR SELECT USING (check_permission('assets_view_own') AND employee_id = (SELECT email FROM auth.users WHERE id = auth.uid()));

-- Policies for: contracts
CREATE POLICY "Admins can manage all contracts" ON public.contracts
    FOR ALL USING (check_permission('assets_delete'))
    WITH CHECK (check_permission('assets_edit'));
CREATE POLICY "Users can view all contracts with permission" ON public.contracts
    FOR SELECT USING (check_permission('assets_view_all'));

-- =============================================================================
-- MIGRATION COMPLETE
-- =============================================================================
