-- ===========================================================================
-- SYNC JSONB PERMISSIONS TO RELATIONAL TABLES
-- ===========================================================================
-- This migration syncs the JSONB-based permissions in roles.permissions
-- to the relational permission system (permissions + role_permissions tables)
-- ===========================================================================

-- =============================================================================
-- 1. Populate permissions table with all permission categories and actions
-- =============================================================================

-- Insert all resource types (modules) with their actions
DO $$
DECLARE
    resource_types text[] := ARRAY[
        'candidates', 'applications', 'users', 'email_templates', 'email_logs',
        'reports', 'talent_pool', 'system', 'vote_show', 'email_automation',
        'assets', 'contracts', 'network', 'user_resources', 'analytics',
        'evaluation', 'calendar', 'routing_templates', 'master_data',
        'migrations', 'system_debug'
    ];
    action_types text[] := ARRAY['view', 'add', 'edit', 'delete', 'export', 'import', 'settings', 'backup'];
    resource text;
    action text;
    perm_code text;
    perm_name text;
    module_name text;
BEGIN
    FOREACH resource IN ARRAY resource_types LOOP
        -- Determine module name for grouping
        module_name := CASE
            WHEN resource IN ('candidates', 'applications', 'users', 'reports', 'talent_pool') THEN 'hr'
            WHEN resource IN ('email_templates', 'email_logs', 'email_automation') THEN 'email'
            WHEN resource IN ('vote_show') THEN 'vote_show'
            WHEN resource IN ('assets', 'contracts', 'network', 'user_resources') THEN 'assets'
            WHEN resource IN ('analytics', 'evaluation', 'calendar') THEN 'analytics'
            WHEN resource IN ('routing_templates', 'master_data', 'migrations', 'system_debug') THEN 'admin'
            ELSE 'system'
        END;

        FOREACH action IN ARRAY action_types LOOP
            perm_code := resource || '_' || action;
            perm_name := INITCAP(replace(resource, '_', ' ')) || ' - ' || INITCAP(action);

            INSERT INTO permissions (code, name, description, module)
            VALUES (
                perm_code,
                perm_name,
                'Permission to ' || action || ' ' || resource,
                module_name
            )
            ON CONFLICT (code) DO UPDATE
            SET name = EXCLUDED.name,
                description = EXCLUDED.description,
                module = EXCLUDED.module,
                updated_at = NOW();
        END LOOP;
    END LOOP;

    RAISE NOTICE '✅ Populated permissions table with all resource/action combinations';
END $$;

-- =============================================================================
-- 2. Add granular permissions for Vote Show (nested structure)
-- =============================================================================

INSERT INTO permissions (code, name, description, module) VALUES
-- Vote Show Dashboard
('vote_show_dashboard_view', 'Vote Show Dashboard - View', 'Access Vote Show dashboard', 'vote_show'),

-- Vote Show Results
('vote_show_results_view', 'Vote Show Results - View', 'View voting results', 'vote_show'),
('vote_show_results_export', 'Vote Show Results - Export', 'Export voting results', 'vote_show'),

-- Vote Show Admin
('vote_show_admin_view', 'Vote Show Admin - View', 'Access Vote Show admin panel', 'vote_show'),
('vote_show_admin_settings_view', 'Vote Show Admin Settings - View', 'View Vote Show settings', 'vote_show'),
('vote_show_admin_settings_edit', 'Vote Show Admin Settings - Edit', 'Edit Vote Show settings', 'vote_show'),

-- Vote Show Admin - Judges
('vote_show_admin_judges_view', 'Vote Show Judges - View', 'View judges list', 'vote_show'),
('vote_show_admin_judges_add', 'Vote Show Judges - Add', 'Add new judges', 'vote_show'),
('vote_show_admin_judges_edit', 'Vote Show Judges - Edit', 'Edit judge information', 'vote_show'),
('vote_show_admin_judges_delete', 'Vote Show Judges - Delete', 'Delete judges', 'vote_show'),
('vote_show_admin_judges_invite', 'Vote Show Judges - Invite', 'Invite judges', 'vote_show'),

-- Vote Show Admin - Acts
('vote_show_admin_acts_view', 'Vote Show Acts - View', 'View acts list', 'vote_show'),
('vote_show_admin_acts_add', 'Vote Show Acts - Add', 'Add new acts', 'vote_show'),
('vote_show_admin_acts_edit', 'Vote Show Acts - Edit', 'Edit act information', 'vote_show'),
('vote_show_admin_acts_delete', 'Vote Show Acts - Delete', 'Delete acts', 'vote_show'),
('vote_show_admin_acts_reorder', 'Vote Show Acts - Reorder', 'Reorder acts', 'vote_show'),

-- Vote Show Admin - Categories
('vote_show_admin_categories_view', 'Vote Show Categories - View', 'View categories list', 'vote_show'),
('vote_show_admin_categories_add', 'Vote Show Categories - Add', 'Add new categories', 'vote_show'),
('vote_show_admin_categories_edit', 'Vote Show Categories - Edit', 'Edit category information', 'vote_show'),
('vote_show_admin_categories_delete', 'Vote Show Categories - Delete', 'Delete categories', 'vote_show'),

-- Vote Show Analytics
('vote_show_analytics_view', 'Vote Show Analytics - View', 'View voting analytics', 'vote_show'),
('vote_show_analytics_export', 'Vote Show Analytics - Export', 'Export analytics data', 'vote_show')

ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    description = EXCLUDED.description,
    module = EXCLUDED.module,
    updated_at = NOW();

-- =============================================================================
-- 3. Function to sync JSONB permissions to relational tables
-- =============================================================================

CREATE OR REPLACE FUNCTION sync_role_permissions_from_jsonb()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    role_record RECORD;
    perm_key text;
    perm_actions jsonb;
    action_key text;
    action_value text;
    perm_code text;
    perm_id uuid;
    synced_count integer := 0;
BEGIN
    -- Loop through all roles with JSONB permissions
    FOR role_record IN
        SELECT id, code, permissions
        FROM roles
        WHERE permissions IS NOT NULL AND permissions != '{}'::jsonb
    LOOP
        RAISE NOTICE 'Syncing permissions for role: %', role_record.code;

        -- Loop through each resource in permissions JSONB
        FOR perm_key IN SELECT jsonb_object_keys(role_record.permissions) LOOP
            perm_actions := role_record.permissions->perm_key;

            -- Check if this is a flat structure (e.g., candidates.view) or nested (e.g., vote_show.dashboard.view)
            IF jsonb_typeof(perm_actions) = 'object' THEN
                -- Loop through each action for this resource
                FOR action_key IN SELECT jsonb_object_keys(perm_actions) LOOP
                    -- Get the value as text first
                    action_value := perm_actions->>action_key;

                    -- Only process if it's a boolean value (not a nested object)
                    IF action_value IN ('true', 'false') THEN
                        -- Only insert if value is true
                        IF action_value = 'true' THEN
                            -- Construct permission code
                            perm_code := perm_key || '_' || action_key;

                            -- Get permission ID
                            SELECT id INTO perm_id FROM permissions WHERE code = perm_code;

                            IF perm_id IS NOT NULL THEN
                                -- Insert into role_permissions
                                INSERT INTO role_permissions (role_id, permission_id)
                                VALUES (role_record.id, perm_id)
                                ON CONFLICT (role_id, permission_id) DO NOTHING;

                                synced_count := synced_count + 1;
                            ELSE
                                RAISE NOTICE 'Permission not found: % (skipping)', perm_code;
                            END IF;
                        END IF;
                    ELSE
                        -- This is a nested object (like vote_show.dashboard), skip it
                        RAISE NOTICE 'Skipping nested object: %.%', perm_key, action_key;
                    END IF;
                END LOOP;
            END IF;
        END LOOP;
    END LOOP;

    RAISE NOTICE '✅ Synced % permissions from JSONB to relational tables', synced_count;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION sync_role_permissions_from_jsonb() TO authenticated;

-- =============================================================================
-- 4. Run the sync function to populate role_permissions
-- =============================================================================

SELECT sync_role_permissions_from_jsonb();

-- =============================================================================
-- 5. Create trigger to keep JSONB and relational tables in sync
-- =============================================================================

CREATE OR REPLACE FUNCTION sync_permissions_on_role_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    perm_key text;
    perm_actions jsonb;
    action_key text;
    action_value text;
    perm_code text;
    perm_id uuid;
BEGIN
    -- Clear existing role_permissions for this role
    DELETE FROM role_permissions WHERE role_id = NEW.id;

    -- Populate from JSONB if exists
    IF NEW.permissions IS NOT NULL AND NEW.permissions != '{}'::jsonb THEN
        FOR perm_key IN SELECT jsonb_object_keys(NEW.permissions) LOOP
            perm_actions := NEW.permissions->perm_key;

            IF jsonb_typeof(perm_actions) = 'object' THEN
                FOR action_key IN SELECT jsonb_object_keys(perm_actions) LOOP
                    -- Get value as text first
                    action_value := perm_actions->>action_key;

                    -- Only process boolean values (skip nested objects)
                    IF action_value IN ('true', 'false') THEN
                        IF action_value = 'true' THEN
                            perm_code := perm_key || '_' || action_key;

                            SELECT id INTO perm_id FROM permissions WHERE code = perm_code;

                            IF perm_id IS NOT NULL THEN
                                INSERT INTO role_permissions (role_id, permission_id)
                                VALUES (NEW.id, perm_id)
                                ON CONFLICT (role_id, permission_id) DO NOTHING;
                            END IF;
                        END IF;
                    END IF;
                END LOOP;
            END IF;
        END LOOP;
    END IF;

    RETURN NEW;
END;
$$;

-- Create trigger
DROP TRIGGER IF EXISTS sync_permissions_trigger ON roles;
CREATE TRIGGER sync_permissions_trigger
AFTER INSERT OR UPDATE OF permissions ON roles
FOR EACH ROW
EXECUTE FUNCTION sync_permissions_on_role_update();

-- =============================================================================
-- 6. Create view to easily see role permissions
-- =============================================================================

CREATE OR REPLACE VIEW role_permissions_view AS
SELECT
    r.code as role_code,
    r.name as role_name,
    p.code as permission_code,
    p.name as permission_name,
    p.module as permission_module,
    rp.created_at as granted_at
FROM roles r
JOIN role_permissions rp ON r.id = rp.role_id
JOIN permissions p ON rp.permission_id = p.id
ORDER BY r.code, p.module, p.code;

-- Grant access to the view
GRANT SELECT ON role_permissions_view TO authenticated;

-- =============================================================================
-- 7. Create function to get user permissions from relational tables
-- =============================================================================

CREATE OR REPLACE FUNCTION get_user_permissions_relational(target_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    user_role_code text;
    result jsonb := '{}'::jsonb;
    perm_record RECORD;
BEGIN
    -- Get user's primary role
    SELECT role_code INTO user_role_code
    FROM profiles
    WHERE id = target_user_id;

    IF user_role_code IS NULL THEN
        RETURN result;
    END IF;

    -- Get all permissions for the user's role
    FOR perm_record IN
        SELECT p.code
        FROM permissions p
        JOIN role_permissions rp ON p.id = rp.permission_id
        JOIN roles r ON rp.role_id = r.id
        WHERE r.code = user_role_code
          AND p.is_active = true
    LOOP
        result := jsonb_set(result, ARRAY[perm_record.code], 'true'::jsonb, true);
    END LOOP;

    -- Apply user-specific overrides
    FOR perm_record IN
        SELECT p.code, up.granted
        FROM permissions p
        JOIN user_permissions up ON p.id = up.permission_id
        WHERE up.user_id = target_user_id
          AND (up.expires_at IS NULL OR up.expires_at > NOW())
    LOOP
        result := jsonb_set(result, ARRAY[perm_record.code], to_jsonb(perm_record.granted), true);
    END LOOP;

    RETURN result;
END;
$$;

-- Grant execute
GRANT EXECUTE ON FUNCTION get_user_permissions_relational(uuid) TO authenticated;

-- =============================================================================
-- 8. Log completion
-- =============================================================================

DO $$
DECLARE
    total_permissions integer;
    total_role_permissions integer;
    total_roles integer;
BEGIN
    SELECT COUNT(*) INTO total_permissions FROM permissions;
    SELECT COUNT(*) INTO total_role_permissions FROM role_permissions;
    SELECT COUNT(*) INTO total_roles FROM roles;

    RAISE NOTICE '==========================================';
    RAISE NOTICE '✅ PERMISSIONS SYNC COMPLETE';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'Total permissions defined: %', total_permissions;
    RAISE NOTICE 'Total role-permission mappings: %', total_role_permissions;
    RAISE NOTICE 'Total roles configured: %', total_roles;
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'Features added:';
    RAISE NOTICE '  - JSONB permissions synced to relational tables';
    RAISE NOTICE '  - Trigger to keep systems in sync';
    RAISE NOTICE '  - View for easy permission inspection';
    RAISE NOTICE '  - Function to get user permissions from tables';
    RAISE NOTICE '==========================================';
END $$;
