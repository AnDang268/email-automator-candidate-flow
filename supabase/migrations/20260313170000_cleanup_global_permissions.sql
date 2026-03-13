-- ===========================================================================
-- CLEANUP GLOBAL PERMISSIONS AND LEGACY GRANTS
-- ===========================================================================
-- This migration revokes unintended global grants for 'mobile_scanner' 
-- and 'company_wiki' from restricted roles (viewer, user, etc.)
-- ===========================================================================

-- 1. Revoke 'mobile_scanner' permissions from all roles except Admins
DO $$
DECLARE
    v_role_id UUID;
    v_perm_id UUID;
BEGIN
    FOR v_role_id IN 
        SELECT id FROM roles WHERE code IN ('viewer', 'user', 'hr_staff', 'hr_manager', 'vote_admin', 'candidate')
    LOOP
        -- Delete all mobile_scanner permissions for these roles
        DELETE FROM role_permissions 
        WHERE role_id = v_role_id 
        AND permission_id IN (SELECT id FROM permissions WHERE module = 'mobile_scanner');
    END LOOP;

    RAISE NOTICE '✅ Revoked mobile_scanner permissions from restricted roles';
END $$;

-- 2. Revoke 'company_wiki.admin' permissions from non-admin roles
DO $$
DECLARE
    v_role_id UUID;
BEGIN
    FOR v_role_id IN 
        SELECT id FROM roles WHERE code NOT IN ('super_admin', 'admin', 'hr_admin')
    LOOP
        -- Delete wiki admin permissions for non-admin roles
        -- Note: Keep public viewing rights (company_wiki.public, company_wiki.detail)
        DELETE FROM role_permissions 
        WHERE role_id = v_role_id 
        AND permission_id IN (
            SELECT id FROM permissions 
            WHERE path LIKE 'company_wiki.admin.%'
        );
    END LOOP;

    RAISE NOTICE '✅ Revoked wiki admin permissions from non-admin roles';
END $$;

-- 3. Ensure 'viewer' role is truly restricted
-- It should only have basic viewing rights
DO $$
DECLARE
    v_viewer_role_id UUID;
BEGIN
    SELECT id INTO v_viewer_role_id FROM roles WHERE code = 'viewer';
    
    IF v_viewer_role_id IS NOT NULL THEN
        -- Re-grant only very specific public viewing rights if they were lost
        INSERT INTO role_permissions (role_id, permission_id, granted)
        SELECT v_viewer_role_id, id, true
        FROM permissions
        WHERE path IN (
            'company_wiki.public.view',
            'company_wiki.detail.view'
        )
        ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
        
        RAISE NOTICE '✅ Restored minimal viewing rights for viewer role';
    END IF;
END $$;

-- 4. Clean up any invalid/legacy permission paths that might confuse UI
DELETE FROM permissions WHERE path IS NULL OR path = '';

-- Log completion
DO $$
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE '✅ PERMISSION CLEANUP COMPLETE';
    RAISE NOTICE '==========================================';
END $$;
