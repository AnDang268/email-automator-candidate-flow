-- ===========================================================================
-- Migration: Add permissions column to roles table
-- ===========================================================================
-- Issue: PermissionManagement.tsx tries to save permissions as JSONB to roles
-- table, but the column doesn't exist, causing edit functionality to fail.
-- Solution: Add permissions column as JSONB to store role permissions
-- ===========================================================================

-- 1. Add permissions column to roles table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'roles'
        AND column_name = 'permissions'
    ) THEN
        ALTER TABLE public.roles ADD COLUMN permissions jsonb DEFAULT '{}'::jsonb;
        RAISE NOTICE '✅ Added permissions column to roles table';
    ELSE
        RAISE NOTICE '⚠️  permissions column already exists in roles table';
    END IF;
END $$;

-- 2. Update existing roles with default permissions structure
-- This ensures all roles have a valid permissions object
UPDATE public.roles
SET permissions = CASE
    -- Super Admin: Full permissions on all resources
    WHEN code = 'super_admin' THEN '{
        "candidates": {"view": true, "add": true, "edit": true, "delete": true},
        "applications": {"view": true, "add": true, "edit": true, "delete": true},
        "users": {"view": true, "add": true, "edit": true, "delete": true},
        "email_templates": {"view": true, "add": true, "edit": true, "delete": true},
        "email_logs": {"view": true, "add": true, "edit": true, "delete": true},
        "reports": {"view": true, "add": true, "edit": true, "delete": true},
        "talent_pool": {"view": true, "add": true, "edit": true, "delete": true},
        "system": {"view": true, "add": true, "edit": true, "delete": true},
        "vote_show": {"view": true, "add": true, "edit": true, "delete": true},
        "email_automation": {"view": true, "add": true, "edit": true, "delete": true},
        "assets": {"view": true, "add": true, "edit": true, "delete": true},
        "contracts": {"view": true, "add": true, "edit": true, "delete": true},
        "network": {"view": true, "add": true, "edit": true, "delete": true},
        "user_resources": {"view": true, "add": true, "edit": true, "delete": true},
        "analytics": {"view": true, "add": true, "edit": true, "delete": true},
        "evaluation": {"view": true, "add": true, "edit": true, "delete": true},
        "calendar": {"view": true, "add": true, "edit": true, "delete": true},
        "routing_templates": {"view": true, "add": true, "edit": true, "delete": true},
        "master_data": {"view": true, "add": true, "edit": true, "delete": true},
        "google_sheets": {"view": true, "add": true, "edit": true, "delete": true},
        "excel_import": {"view": true, "add": true, "edit": true, "delete": true},
        "migrations": {"view": true, "add": true, "edit": true, "delete": true},
        "system_debug": {"view": true, "add": true, "edit": true, "delete": true}
    }'::jsonb

    -- HR Admin: HR and recruitment management
    WHEN code = 'hr_admin' THEN '{
        "candidates": {"view": true, "add": true, "edit": true, "delete": true},
        "applications": {"view": true, "add": true, "edit": true, "delete": false},
        "users": {"view": true, "add": false, "edit": true, "delete": false},
        "email_templates": {"view": true, "add": true, "edit": true, "delete": false},
        "email_logs": {"view": true, "add": false, "edit": false, "delete": false},
        "reports": {"view": true, "add": true, "edit": false, "delete": false},
        "talent_pool": {"view": true, "add": true, "edit": true, "delete": false},
        "system": {"view": false, "add": false, "edit": false, "delete": false},
        "vote_show": {"view": true, "add": true, "edit": true, "delete": false},
        "email_automation": {"view": true, "add": true, "edit": true, "delete": false},
        "analytics": {"view": true, "add": false, "edit": false, "delete": false},
        "evaluation": {"view": true, "add": true, "edit": true, "delete": false},
        "calendar": {"view": true, "add": true, "edit": true, "delete": false}
    }'::jsonb

    -- HR Staff: Basic HR operations
    WHEN code = 'hr_staff' THEN '{
        "candidates": {"view": true, "add": true, "edit": true, "delete": false},
        "applications": {"view": true, "add": true, "edit": true, "delete": false},
        "users": {"view": true, "add": false, "edit": false, "delete": false},
        "email_templates": {"view": true, "add": false, "edit": false, "delete": false},
        "email_logs": {"view": true, "add": false, "edit": false, "delete": false},
        "reports": {"view": true, "add": false, "edit": false, "delete": false},
        "talent_pool": {"view": true, "add": true, "edit": false, "delete": false},
        "vote_show": {"view": true, "add": false, "edit": false, "delete": false},
        "calendar": {"view": true, "add": true, "edit": true, "delete": false}
    }'::jsonb

    -- Regular User: View only
    WHEN code = 'user' THEN '{
        "candidates": {"view": true, "add": false, "edit": false, "delete": false},
        "applications": {"view": true, "add": false, "edit": false, "delete": false},
        "users": {"view": false, "add": false, "edit": false, "delete": false},
        "email_templates": {"view": false, "add": false, "edit": false, "delete": false},
        "email_logs": {"view": false, "add": false, "edit": false, "delete": false},
        "reports": {"view": false, "add": false, "edit": false, "delete": false},
        "talent_pool": {"view": false, "add": false, "edit": false, "delete": false},
        "vote_show": {"view": true, "add": false, "edit": false, "delete": false}
    }'::jsonb

    -- Vote Admin: Vote show management
    WHEN code = 'vote_admin' THEN '{
        "vote_show": {"view": true, "add": true, "edit": true, "delete": true},
        "candidates": {"view": true, "add": false, "edit": false, "delete": false},
        "evaluation": {"view": true, "add": true, "edit": true, "delete": false}
    }'::jsonb

    -- Default: Minimal permissions
    ELSE '{
        "candidates": {"view": true, "add": false, "edit": false, "delete": false},
        "applications": {"view": true, "add": false, "edit": false, "delete": false}
    }'::jsonb
END
WHERE permissions IS NULL OR permissions = '{}'::jsonb;

-- 3. Add index for faster permissions lookups
CREATE INDEX IF NOT EXISTS idx_roles_permissions ON public.roles USING gin(permissions);

-- 4. Add comment
COMMENT ON COLUMN public.roles.permissions IS 'JSONB object storing granular permissions for this role. Format: {"resource": {"view": bool, "add": bool, "edit": bool, "delete": bool}}';

-- 5. Log the migration
DO $$
DECLARE
    roles_updated integer;
BEGIN
    SELECT COUNT(*) INTO roles_updated FROM public.roles WHERE permissions IS NOT NULL;

    RAISE NOTICE '=================================================';
    RAISE NOTICE '✅ Migration completed successfully!';
    RAISE NOTICE '📊 Roles with permissions: %', roles_updated;
    RAISE NOTICE '=================================================';
    RAISE NOTICE '';
    RAISE NOTICE '🎯 What changed:';
    RAISE NOTICE '   - Added permissions column (JSONB) to roles table';
    RAISE NOTICE '   - Updated existing roles with default permissions';
    RAISE NOTICE '   - Added GIN index for faster permission lookups';
    RAISE NOTICE '';
    RAISE NOTICE '✨ Now you can edit role permissions in the UI!';
    RAISE NOTICE '=================================================';
END $$;
