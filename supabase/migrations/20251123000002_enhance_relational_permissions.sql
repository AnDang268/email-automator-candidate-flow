-- ===========================================================================
-- ENHANCE RELATIONAL PERMISSIONS SCHEMA
-- ===========================================================================
-- This migration enhances the relational permission system to support:
-- 1. Nested/granular permissions (e.g., vote_show.admin.judges.add)
-- 2. Fast lookups with indexes
-- 3. Complete sync from JSONB including nested structures
-- ===========================================================================

-- =============================================================================
-- 1. Enhance permissions table schema
-- =============================================================================

-- Add columns for nested permission support
ALTER TABLE permissions
ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES permissions(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS path TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS level INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

-- Add comments
COMMENT ON COLUMN permissions.parent_id IS 'Parent permission for hierarchical structure';
COMMENT ON COLUMN permissions.path IS 'Dot-separated path like "vote_show.admin.judges.add"';
COMMENT ON COLUMN permissions.level IS 'Depth level: 0=module, 1=page, 2=tab, 3=action';
COMMENT ON COLUMN permissions.metadata IS 'Additional metadata like display_order, icon, etc.';

-- Add granted column to role_permissions for explicit grant/deny support
ALTER TABLE role_permissions
ADD COLUMN IF NOT EXISTS granted BOOLEAN DEFAULT true;

COMMENT ON COLUMN role_permissions.granted IS 'true = granted, false = explicitly denied';

-- =============================================================================
-- 2. Create performance indexes
-- =============================================================================

-- Index for path-based lookups (exact match)
CREATE INDEX IF NOT EXISTS idx_permissions_path ON permissions(path);

-- Index for parent-child queries
CREATE INDEX IF NOT EXISTS idx_permissions_parent_id ON permissions(parent_id);

-- Index for module filtering
CREATE INDEX IF NOT EXISTS idx_permissions_module ON permissions(module);

-- Composite index for role_permissions lookups (only granted permissions)
CREATE INDEX IF NOT EXISTS idx_role_permissions_lookup
ON role_permissions(role_id, permission_id)
WHERE granted = true;

-- Index for permission code lookups
CREATE INDEX IF NOT EXISTS idx_permissions_code ON permissions(code);

-- =============================================================================
-- 3. Populate granular permissions for all modules
-- =============================================================================

DO $$
DECLARE
    email_automation_module_id UUID;
    email_templates_module_id UUID;

    -- Vote Show IDs
    vote_show_id UUID;
    vote_dashboard_id UUID;
    vote_results_id UUID;
    vote_admin_id UUID;
    vote_analytics_id UUID;

    -- Email Automation IDs
    email_auto_id UUID;
    scheduled_email_id UUID;

BEGIN
    RAISE NOTICE 'Populating granular permissions...';

    -- ==========================================================================
    -- EMAIL AUTOMATION MODULE (PRIORITY FIX)
    -- ==========================================================================

    -- Main email_automation module permission
    INSERT INTO permissions (code, name, description, module, path, level)
    VALUES ('email_automation', 'Email Automation', 'Access to email automation features', 'email', 'email_automation', 0)
    ON CONFLICT (code) DO UPDATE SET path = EXCLUDED.path, level = EXCLUDED.level;

    -- Get the ID
    SELECT id INTO email_auto_id FROM permissions WHERE code = 'email_automation';

    -- Scheduled Email tab (nested under email_automation)
    INSERT INTO permissions (code, name, description, module, path, level, parent_id)
    VALUES
        ('email_automation_scheduled_view', 'Scheduled Email - View', 'View scheduled emails', 'email', 'email_automation.scheduled.view', 2, email_auto_id),
        ('email_automation_scheduled_add', 'Scheduled Email - Add', 'Create scheduled emails', 'email', 'email_automation.scheduled.add', 2, email_auto_id),
        ('email_automation_scheduled_edit', 'Scheduled Email - Edit', 'Edit scheduled emails', 'email', 'email_automation.scheduled.edit', 2, email_auto_id),
        ('email_automation_scheduled_delete', 'Scheduled Email - Delete', 'Delete scheduled emails', 'email', 'email_automation.scheduled.delete', 2, email_auto_id)
    ON CONFLICT (code) DO UPDATE SET
        path = EXCLUDED.path,
        level = EXCLUDED.level,
        parent_id = EXCLUDED.parent_id;

    -- Worker Settings tab
    INSERT INTO permissions (code, name, description, module, path, level, parent_id)
    VALUES
        ('email_automation_worker_view', 'Worker Settings - View', 'View worker settings', 'email', 'email_automation.worker.view', 2, email_auto_id),
        ('email_automation_worker_edit', 'Worker Settings - Edit', 'Edit worker settings', 'email', 'email_automation.worker.edit', 2, email_auto_id)
    ON CONFLICT (code) DO UPDATE SET
        path = EXCLUDED.path,
        level = EXCLUDED.level,
        parent_id = EXCLUDED.parent_id;

    RAISE NOTICE '✅ Email Automation permissions created';

    -- ==========================================================================
    -- EMAIL TEMPLATES MODULE (separate from email_automation)
    -- ==========================================================================

    INSERT INTO permissions (code, name, description, module, path, level)
    VALUES ('email_templates', 'Email Templates', 'Access to email template management', 'email', 'email_templates', 0)
    ON CONFLICT (code) DO UPDATE SET path = EXCLUDED.path, level = EXCLUDED.level;

    SELECT id INTO email_templates_module_id FROM permissions WHERE code = 'email_templates';

    INSERT INTO permissions (code, name, description, module, path, level, parent_id)
    VALUES
        ('email_templates_list_view', 'Templates List - View', 'View email templates list', 'email', 'email_templates.list.view', 2, email_templates_module_id),
        ('email_templates_create', 'Templates - Create', 'Create new email templates', 'email', 'email_templates.create', 2, email_templates_module_id),
        ('email_templates_edit', 'Templates - Edit', 'Edit email templates', 'email', 'email_templates.edit', 2, email_templates_module_id),
        ('email_templates_delete', 'Templates - Delete', 'Delete email templates', 'email', 'email_templates.delete', 2, email_templates_module_id),
        ('email_templates_preview', 'Templates - Preview', 'Preview email templates', 'email', 'email_templates.preview', 2, email_templates_module_id)
    ON CONFLICT (code) DO UPDATE SET
        path = EXCLUDED.path,
        level = EXCLUDED.level,
        parent_id = EXCLUDED.parent_id;

    RAISE NOTICE '✅ Email Templates permissions created';

    -- ==========================================================================
    -- VOTE SHOW GRANULAR PERMISSIONS
    -- ==========================================================================

    -- Main vote_show module
    INSERT INTO permissions (code, name, description, module, path, level)
    VALUES ('vote_show', 'Vote Show', 'Access to Vote Show module', 'vote_show', 'vote_show', 0)
    ON CONFLICT (code) DO UPDATE SET path = EXCLUDED.path, level = EXCLUDED.level;

    SELECT id INTO vote_show_id FROM permissions WHERE code = 'vote_show';

    -- Dashboard page
    INSERT INTO permissions (code, name, description, module, path, level, parent_id)
    VALUES ('vote_show_dashboard_view', 'Dashboard - View', 'View Vote Show dashboard', 'vote_show', 'vote_show.dashboard.view', 2, vote_show_id)
    ON CONFLICT (code) DO UPDATE SET path = EXCLUDED.path, level = EXCLUDED.level, parent_id = EXCLUDED.parent_id;

    SELECT id INTO vote_dashboard_id FROM permissions WHERE code = 'vote_show_dashboard_view';

    -- Results page
    INSERT INTO permissions (code, name, description, module, path, level, parent_id)
    VALUES
        ('vote_show_results_view', 'Results - View', 'View voting results', 'vote_show', 'vote_show.results.view', 2, vote_show_id),
        ('vote_show_results_export', 'Results - Export', 'Export voting results', 'vote_show', 'vote_show.results.export', 2, vote_show_id)
    ON CONFLICT (code) DO UPDATE SET path = EXCLUDED.path, level = EXCLUDED.level, parent_id = EXCLUDED.parent_id;

    SELECT id INTO vote_results_id FROM permissions WHERE code = 'vote_show_results_view';

    -- Admin page (has tabs)
    INSERT INTO permissions (code, name, description, module, path, level, parent_id)
    VALUES ('vote_show_admin_view', 'Admin - View', 'Access Vote Show admin panel', 'vote_show', 'vote_show.admin.view', 2, vote_show_id)
    ON CONFLICT (code) DO UPDATE SET path = EXCLUDED.path, level = EXCLUDED.level, parent_id = EXCLUDED.parent_id;

    SELECT id INTO vote_admin_id FROM permissions WHERE code = 'vote_show_admin_view';

    -- Admin > Settings tab
    INSERT INTO permissions (code, name, description, module, path, level, parent_id)
    VALUES
        ('vote_show_admin_settings_view', 'Settings - View', 'View Vote Show settings', 'vote_show', 'vote_show.admin.settings.view', 3, vote_admin_id),
        ('vote_show_admin_settings_edit', 'Settings - Edit', 'Edit Vote Show settings', 'vote_show', 'vote_show.admin.settings.edit', 3, vote_admin_id)
    ON CONFLICT (code) DO UPDATE SET path = EXCLUDED.path, level = EXCLUDED.level, parent_id = EXCLUDED.parent_id;

    -- Admin > Judges tab
    INSERT INTO permissions (code, name, description, module, path, level, parent_id)
    VALUES
        ('vote_show_admin_judges_view', 'Judges - View', 'View judges list', 'vote_show', 'vote_show.admin.judges.view', 3, vote_admin_id),
        ('vote_show_admin_judges_add', 'Judges - Add', 'Add new judges', 'vote_show', 'vote_show.admin.judges.add', 3, vote_admin_id),
        ('vote_show_admin_judges_edit', 'Judges - Edit', 'Edit judge information', 'vote_show', 'vote_show.admin.judges.edit', 3, vote_admin_id),
        ('vote_show_admin_judges_delete', 'Judges - Delete', 'Delete judges', 'vote_show', 'vote_show.admin.judges.delete', 3, vote_admin_id),
        ('vote_show_admin_judges_invite', 'Judges - Invite', 'Invite judges', 'vote_show', 'vote_show.admin.judges.invite', 3, vote_admin_id)
    ON CONFLICT (code) DO UPDATE SET path = EXCLUDED.path, level = EXCLUDED.level, parent_id = EXCLUDED.parent_id;

    -- Admin > Acts tab
    INSERT INTO permissions (code, name, description, module, path, level, parent_id)
    VALUES
        ('vote_show_admin_acts_view', 'Acts - View', 'View acts list', 'vote_show', 'vote_show.admin.acts.view', 3, vote_admin_id),
        ('vote_show_admin_acts_add', 'Acts - Add', 'Add new acts', 'vote_show', 'vote_show.admin.acts.add', 3, vote_admin_id),
        ('vote_show_admin_acts_edit', 'Acts - Edit', 'Edit act information', 'vote_show', 'vote_show.admin.acts.edit', 3, vote_admin_id),
        ('vote_show_admin_acts_delete', 'Acts - Delete', 'Delete acts', 'vote_show', 'vote_show.admin.acts.delete', 3, vote_admin_id),
        ('vote_show_admin_acts_reorder', 'Acts - Reorder', 'Reorder acts', 'vote_show', 'vote_show.admin.acts.reorder', 3, vote_admin_id)
    ON CONFLICT (code) DO UPDATE SET path = EXCLUDED.path, level = EXCLUDED.level, parent_id = EXCLUDED.parent_id;

    -- Admin > Categories tab
    INSERT INTO permissions (code, name, description, module, path, level, parent_id)
    VALUES
        ('vote_show_admin_categories_view', 'Categories - View', 'View categories list', 'vote_show', 'vote_show.admin.categories.view', 3, vote_admin_id),
        ('vote_show_admin_categories_add', 'Categories - Add', 'Add new categories', 'vote_show', 'vote_show.admin.categories.add', 3, vote_admin_id),
        ('vote_show_admin_categories_edit', 'Categories - Edit', 'Edit category information', 'vote_show', 'vote_show.admin.categories.edit', 3, vote_admin_id),
        ('vote_show_admin_categories_delete', 'Categories - Delete', 'Delete categories', 'vote_show', 'vote_show.admin.categories.delete', 3, vote_admin_id)
    ON CONFLICT (code) DO UPDATE SET path = EXCLUDED.path, level = EXCLUDED.level, parent_id = EXCLUDED.parent_id;

    -- Analytics page
    INSERT INTO permissions (code, name, description, module, path, level, parent_id)
    VALUES
        ('vote_show_analytics_view', 'Analytics - View', 'View voting analytics', 'vote_show', 'vote_show.analytics.view', 2, vote_show_id),
        ('vote_show_analytics_export', 'Analytics - Export', 'Export analytics data', 'vote_show', 'vote_show.analytics.export', 2, vote_show_id)
    ON CONFLICT (code) DO UPDATE SET path = EXCLUDED.path, level = EXCLUDED.level, parent_id = EXCLUDED.parent_id;

    SELECT id INTO vote_analytics_id FROM permissions WHERE code = 'vote_show_analytics_view';

    RAISE NOTICE '✅ Vote Show granular permissions created';

END $$;

-- =============================================================================
-- 4. Enhanced sync function supporting nested permissions
-- =============================================================================

CREATE OR REPLACE FUNCTION sync_jsonb_to_relational_nested()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    role_record RECORD;
    synced_count INTEGER := 0;
BEGIN
    RAISE NOTICE 'Starting nested JSONB → Relational sync...';

    -- Loop through all roles with JSONB permissions
    FOR role_record IN
        SELECT id, code, permissions
        FROM roles
        WHERE permissions IS NOT NULL AND permissions != '{}'::jsonb
    LOOP
        -- Call recursive function to handle nested structure
        synced_count := synced_count + sync_role_permissions_recursive(
            role_record.id,
            role_record.permissions,
            '' -- Start with empty path
        );
    END LOOP;

    RAISE NOTICE '✅ Synced % permissions from nested JSONB to relational tables', synced_count;
END;
$$;

-- Recursive helper function
CREATE OR REPLACE FUNCTION sync_role_permissions_recursive(
    p_role_id UUID,
    p_permissions JSONB,
    p_path TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    key TEXT;
    value JSONB;
    full_path TEXT;
    perm_id UUID;
    count INTEGER := 0;
BEGIN
    -- Loop through each key in current JSONB level
    FOR key IN SELECT jsonb_object_keys(p_permissions)
    LOOP
        value := p_permissions->key;

        -- Build full path
        IF p_path = '' THEN
            full_path := key;
        ELSE
            full_path := p_path || '.' || key;
        END IF;

        -- Check if value is boolean (leaf node = actual permission)
        IF jsonb_typeof(value) = 'boolean' AND (value)::text::boolean = true THEN
            -- Find permission by path
            SELECT id INTO perm_id FROM permissions WHERE path = full_path;

            IF perm_id IS NOT NULL THEN
                -- Insert into role_permissions
                INSERT INTO role_permissions (role_id, permission_id, granted)
                VALUES (p_role_id, perm_id, true)
                ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

                count := count + 1;
            ELSE
                -- Try fallback: module_action format
                SELECT id INTO perm_id FROM permissions WHERE code = full_path OR code = replace(full_path, '.', '_');

                IF perm_id IS NOT NULL THEN
                    INSERT INTO role_permissions (role_id, permission_id, granted)
                    VALUES (p_role_id, perm_id, true)
                    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
                    count := count + 1;
                END IF;
            END IF;

        -- If value is object, recurse
        ELSIF jsonb_typeof(value) = 'object' THEN
            count := count + sync_role_permissions_recursive(p_role_id, value, full_path);
        END IF;
    END LOOP;

    RETURN count;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION sync_jsonb_to_relational_nested() TO authenticated;
GRANT EXECUTE ON FUNCTION sync_role_permissions_recursive(UUID, JSONB, TEXT) TO authenticated;

-- =============================================================================
-- 5. Run initial sync
-- =============================================================================

-- Clear existing role_permissions to start fresh
TRUNCATE role_permissions;

-- Run the enhanced sync
SELECT sync_jsonb_to_relational_nested();

-- =============================================================================
-- 6. Create helper views and functions
-- =============================================================================

-- View to see permission hierarchy
CREATE OR REPLACE VIEW permission_tree AS
WITH RECURSIVE tree AS (
    -- Root permissions (level 0)
    SELECT
        id,
        code,
        name,
        path,
        level,
        parent_id,
        ARRAY[name] as breadcrumb,
        name as display_name
    FROM permissions
    WHERE parent_id IS NULL

    UNION ALL

    -- Child permissions
    SELECT
        p.id,
        p.code,
        p.name,
        p.path,
        p.level,
        p.parent_id,
        tree.breadcrumb || p.name,
        repeat('  ', p.level) || '└─ ' || p.name
    FROM permissions p
    JOIN tree ON p.parent_id = tree.id
)
SELECT * FROM tree
ORDER BY path;

GRANT SELECT ON permission_tree TO authenticated;

-- Function to check if user has permission by path
CREATE OR REPLACE FUNCTION user_has_permission(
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
BEGIN
    SELECT EXISTS (
        SELECT 1
        FROM profiles prof
        JOIN roles r ON prof.role_code = r.code
        JOIN role_permissions rp ON r.id = rp.role_id
        JOIN permissions perm ON rp.permission_id = perm.id
        WHERE prof.id = p_user_id
          AND perm.path = p_permission_path
          AND rp.granted = true
          AND perm.is_active = true
    ) INTO has_perm;

    RETURN COALESCE(has_perm, false);
END;
$$;

GRANT EXECUTE ON FUNCTION user_has_permission(UUID, TEXT) TO authenticated;

-- =============================================================================
-- 7. Update existing sync trigger to use new recursive function
-- =============================================================================

CREATE OR REPLACE FUNCTION sync_permissions_on_role_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
    -- Clear existing role_permissions for this role
    DELETE FROM role_permissions WHERE role_id = NEW.id;

    -- Sync using recursive function if permissions exist
    IF NEW.permissions IS NOT NULL AND NEW.permissions != '{}'::jsonb THEN
        PERFORM sync_role_permissions_recursive(NEW.id, NEW.permissions, '');
    END IF;

    RETURN NEW;
END;
$$;

-- Recreate trigger
DROP TRIGGER IF EXISTS sync_permissions_trigger ON roles;
CREATE TRIGGER sync_permissions_trigger
AFTER INSERT OR UPDATE OF permissions ON roles
FOR EACH ROW
EXECUTE FUNCTION sync_permissions_on_role_update();

-- =============================================================================
-- 8. Log completion
-- =============================================================================

DO $$
DECLARE
    total_permissions INTEGER;
    total_nested INTEGER;
    total_role_permissions INTEGER;
BEGIN
    SELECT COUNT(*) INTO total_permissions FROM permissions;
    SELECT COUNT(*) INTO total_nested FROM permissions WHERE level > 0;
    SELECT COUNT(*) INTO total_role_permissions FROM role_permissions;

    RAISE NOTICE '==========================================';
    RAISE NOTICE '✅ ENHANCED RELATIONAL PERMISSIONS COMPLETE';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'Total permissions: %', total_permissions;
    RAISE NOTICE 'Nested permissions: %', total_nested;
    RAISE NOTICE 'Role-permission mappings: %', total_role_permissions;
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'New features:';
    RAISE NOTICE '  - Hierarchical permission structure (parent_id)';
    RAISE NOTICE '  - Path-based lookups (vote_show.admin.judges.add)';
    RAISE NOTICE '  - Recursive JSONB → Relational sync';
    RAISE NOTICE '  - Permission tree view';
    RAISE NOTICE '  - Fast permission checks with indexes';
    RAISE NOTICE '==========================================';
END $$;
