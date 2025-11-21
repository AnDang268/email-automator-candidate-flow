-- ===========================================================================
-- Migration: Populate data for Enhanced Permission Management tabs
-- ===========================================================================
-- This migration ensures all tabs in both permission management pages have data
-- ===========================================================================

-- =============================================================================
-- 1. Populate role_groups table (TAB: Nhóm quyền)
-- =============================================================================

DO $$
BEGIN
    -- Check if role_groups table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'role_groups') THEN

        -- Insert default role groups
        INSERT INTO public.role_groups (name, description, color, icon, is_system) VALUES
            ('Quản trị hệ thống', 'Nhóm quyền quản trị cấp cao nhất', '#DC2626', 'Crown', true),
            ('Nhân sự', 'Nhóm quyền cho bộ phận nhân sự', '#059669', 'Users', true),
            ('Ứng viên', 'Nhóm quyền cho ứng viên', '#7C3AED', 'UserCheck', true),
            ('Khách', 'Nhóm quyền cho khách và user thường', '#6B7280', 'Eye', true)
        ON CONFLICT (name) DO UPDATE SET
            description = EXCLUDED.description,
            color = EXCLUDED.color,
            icon = EXCLUDED.icon,
            is_system = EXCLUDED.is_system;

        RAISE NOTICE '✅ Populated role_groups table';

        -- Update roles table to link with role_groups
        UPDATE public.roles SET
            role_group_id = (SELECT id FROM public.role_groups WHERE name = 'Quản trị hệ thống' LIMIT 1)
        WHERE code IN ('super_admin', 'admin');

        UPDATE public.roles SET
            role_group_id = (SELECT id FROM public.role_groups WHERE name = 'Nhân sự' LIMIT 1)
        WHERE code IN ('hr_admin', 'hr_staff', 'hr_manager');

        UPDATE public.roles SET
            role_group_id = (SELECT id FROM public.role_groups WHERE name = 'Khách' LIMIT 1)
        WHERE code IN ('user', 'viewer');

        UPDATE public.roles SET
            role_group_id = (SELECT id FROM public.role_groups WHERE name = 'Ứng viên' LIMIT 1)
        WHERE code IN ('candidate');

        RAISE NOTICE '✅ Linked roles with role_groups';

    ELSE
        RAISE NOTICE '⚠️  role_groups table does not exist, skipping';
    END IF;
END $$;

-- =============================================================================
-- 2. Populate user_roles table from profiles (TAB: Người dùng Enhanced)
-- =============================================================================

DO $$
BEGIN
    -- Check if user_roles table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles') THEN

        -- Migrate existing users from profiles to user_roles
        INSERT INTO public.user_roles (user_id, role_code, is_primary, is_active, granted_at, notes)
        SELECT
            p.id,
            p.role_code,
            true, -- First role is primary
            p.is_active,
            p.created_at,
            'Migrated from profiles table'
        FROM profiles p
        WHERE p.role_code IS NOT NULL
        AND p.role_code != ''
        AND EXISTS (SELECT 1 FROM roles WHERE code = p.role_code)
        ON CONFLICT (user_id, role_code) DO UPDATE SET
            is_active = EXCLUDED.is_active,
            notes = 'Updated from profiles table';

        RAISE NOTICE '✅ Migrated users from profiles to user_roles';

    ELSE
        RAISE NOTICE '⚠️  user_roles table does not exist, skipping';
    END IF;
END $$;

-- =============================================================================
-- 3. Populate role_templates table (TAB: Templates)
-- =============================================================================

DO $$
DECLARE
    admin_user_id uuid;
BEGIN
    -- Check if role_templates table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'role_templates') THEN

        -- Get first super_admin user ID for created_by
        SELECT id INTO admin_user_id
        FROM profiles
        WHERE role_code = 'super_admin'
        LIMIT 1;

        IF admin_user_id IS NULL THEN
            -- Fallback to any admin user
            SELECT id INTO admin_user_id
            FROM profiles
            LIMIT 1;
        END IF;

        -- Insert default role templates
        INSERT INTO public.role_templates (name, description, template_data, is_public, created_by) VALUES
            (
                'Super Administrator Full Access',
                'Template cho Super Administrator với toàn quyền hệ thống',
                '[
                    {"role_code": "super_admin", "is_primary": true}
                ]'::jsonb,
                true,
                admin_user_id
            ),
            (
                'HR Administrator Package',
                'Template cho quản trị viên nhân sự với quyền HR đầy đủ',
                '[
                    {"role_code": "hr_admin", "is_primary": true},
                    {"role_code": "hr_staff", "is_primary": false}
                ]'::jsonb,
                true,
                admin_user_id
            ),
            (
                'HR Staff Basic',
                'Template cho nhân viên HR cơ bản',
                '[
                    {"role_code": "hr_staff", "is_primary": true},
                    {"role_code": "user", "is_primary": false}
                ]'::jsonb,
                true,
                admin_user_id
            ),
            (
                'Regular User',
                'Template cho người dùng thường xuyên',
                '[
                    {"role_code": "user", "is_primary": true}
                ]'::jsonb,
                true,
                admin_user_id
            )
        ON CONFLICT (name, created_by) DO UPDATE SET
            description = EXCLUDED.description,
            template_data = EXCLUDED.template_data,
            is_public = EXCLUDED.is_public;

        RAISE NOTICE '✅ Populated role_templates table';

    ELSE
        RAISE NOTICE '⚠️  role_templates table does not exist, skipping';
    END IF;
END $$;

-- =============================================================================
-- 4. Ensure all roles have proper data
-- =============================================================================

-- Add missing standard roles if they don't exist
INSERT INTO public.roles (code, name, description, is_active, permissions) VALUES
    ('super_admin', 'Super Administrator', 'Toàn quyền hệ thống', true, '{}'::jsonb),
    ('admin', 'Administrator', 'Quản trị viên', true, '{}'::jsonb),
    ('hr_admin', 'HR Administrator', 'Quản trị nhân sự', true, '{}'::jsonb),
    ('hr_staff', 'HR Staff', 'Nhân viên nhân sự', true, '{}'::jsonb),
    ('user', 'User', 'Người dùng thường', true, '{}'::jsonb),
    ('viewer', 'Viewer', 'Người xem', true, '{}'::jsonb)
ON CONFLICT (code) DO NOTHING;

-- =============================================================================
-- 5. Verification and reporting
-- =============================================================================

DO $$
DECLARE
    profiles_count integer;
    roles_count integer;
    role_groups_count integer := 0;
    user_roles_count integer := 0;
    role_templates_count integer := 0;
BEGIN
    -- Count data
    SELECT COUNT(*) INTO profiles_count FROM profiles;
    SELECT COUNT(*) INTO roles_count FROM roles;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'role_groups') THEN
        SELECT COUNT(*) INTO role_groups_count FROM role_groups;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles') THEN
        SELECT COUNT(*) INTO user_roles_count FROM user_roles;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'role_templates') THEN
        SELECT COUNT(*) INTO role_templates_count FROM role_templates;
    END IF;

    -- Report
    RAISE NOTICE '=================================================';
    RAISE NOTICE '✅ Migration 20251122000003 completed!';
    RAISE NOTICE '=================================================';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Data Summary:';
    RAISE NOTICE '   - profiles: % users', profiles_count;
    RAISE NOTICE '   - roles: % roles', roles_count;
    RAISE NOTICE '   - role_groups: % groups', role_groups_count;
    RAISE NOTICE '   - user_roles: % assignments', user_roles_count;
    RAISE NOTICE '   - role_templates: % templates', role_templates_count;
    RAISE NOTICE '';
    RAISE NOTICE '🎯 All tabs should now have data:';
    RAISE NOTICE '   ✅ TAB 1: Người dùng (PermissionManagement)';
    RAISE NOTICE '   ✅ TAB 2: Roles & Permissions (PermissionManagement)';
    RAISE NOTICE '   ✅ TAB 3: Người dùng (EnhancedPermissionManagement)';
    RAISE NOTICE '   ✅ TAB 4: Roles & Quyền (Enhanced)';
    RAISE NOTICE '   ✅ TAB 5: Nhóm quyền (Enhanced)';
    RAISE NOTICE '   ✅ TAB 6: Templates (Enhanced)';
    RAISE NOTICE '=================================================';
END $$;
