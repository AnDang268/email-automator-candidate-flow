-- =============================================================================
-- ENHANCED PERMISSION SYSTEM WITH MULTIPLE ROLES AND GROUPS
-- =============================================================================
-- This migration creates an advanced permission system supporting:
-- 1. Multiple roles per user
-- 2. Role groups/templates  
-- 3. Copy role functionality
-- 4. Hierarchical permissions
-- =============================================================================

-- =============================================================================
-- 1. Create role_groups table for organizing roles
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.role_groups (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    description text,
    color text DEFAULT '#3B82F6', -- Blue default
    icon text DEFAULT 'Users',
    is_system boolean DEFAULT false, -- System groups can't be deleted
    created_by uuid REFERENCES auth.users(id),
    created_at timestamptz DEFAULT NOW(),
    updated_at timestamptz DEFAULT NOW(),
    
    UNIQUE(name)
);

-- Enable RLS
ALTER TABLE public.role_groups ENABLE ROW LEVEL SECURITY;

-- Create policy for role_groups
CREATE POLICY "role_groups_select_policy" 
ON public.role_groups FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "role_groups_insert_policy" 
ON public.role_groups FOR INSERT 
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.profiles p 
        WHERE p.id = auth.uid() 
        AND p.role_code IN ('super_admin', 'admin', 'hr_admin')
        AND p.is_active = true
    )
);

CREATE POLICY "role_groups_update_policy" 
ON public.role_groups FOR UPDATE 
USING (
    EXISTS (
        SELECT 1 FROM public.profiles p 
        WHERE p.id = auth.uid() 
        AND p.role_code IN ('super_admin', 'admin', 'hr_admin')
        AND p.is_active = true
    )
);

CREATE POLICY "role_groups_delete_policy" 
ON public.role_groups FOR DELETE 
USING (
    is_system = false AND
    EXISTS (
        SELECT 1 FROM public.profiles p 
        WHERE p.id = auth.uid() 
        AND p.role_code IN ('super_admin', 'admin')
        AND p.is_active = true
    )
);

-- =============================================================================
-- 2. Create user_roles table for multiple roles per user
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.user_roles (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role_code text NOT NULL REFERENCES public.roles(code) ON DELETE CASCADE,
    role_group_id uuid REFERENCES public.role_groups(id) ON DELETE SET NULL,
    is_primary boolean DEFAULT false, -- One primary role per user
    granted_by uuid REFERENCES auth.users(id),
    granted_at timestamptz DEFAULT NOW(),
    expires_at timestamptz, -- Optional expiration
    is_active boolean DEFAULT true,
    notes text,
    
    UNIQUE(user_id, role_code, role_group_id)
);

-- Enable RLS
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create policies for user_roles
CREATE POLICY "user_roles_select_policy" 
ON public.user_roles FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "user_roles_insert_policy" 
ON public.user_roles FOR INSERT 
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.profiles p 
        WHERE p.id = auth.uid() 
        AND p.role_code IN ('super_admin', 'admin', 'hr_admin')
        AND p.is_active = true
    )
);

CREATE POLICY "user_roles_update_policy" 
ON public.user_roles FOR UPDATE 
USING (
    EXISTS (
        SELECT 1 FROM public.profiles p 
        WHERE p.id = auth.uid() 
        AND p.role_code IN ('super_admin', 'admin', 'hr_admin')
        AND p.is_active = true
    )
);

CREATE POLICY "user_roles_delete_policy" 
ON public.user_roles FOR DELETE 
USING (
    EXISTS (
        SELECT 1 FROM public.profiles p 
        WHERE p.id = auth.uid() 
        AND p.role_code IN ('super_admin', 'admin')
        AND p.is_active = true
    )
);

-- =============================================================================
-- 3. Create role_templates table for copying role configurations
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.role_templates (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    description text,
    template_data jsonb NOT NULL, -- Array of role codes and configurations
    role_group_id uuid REFERENCES public.role_groups(id) ON DELETE CASCADE,
    is_public boolean DEFAULT false, -- Can be used by other admins
    created_by uuid REFERENCES auth.users(id),
    created_at timestamptz DEFAULT NOW(),
    updated_at timestamptz DEFAULT NOW(),
    
    UNIQUE(name, created_by)
);

-- Enable RLS
ALTER TABLE public.role_templates ENABLE ROW LEVEL SECURITY;

-- Create policies for role_templates
CREATE POLICY "role_templates_select_policy" 
ON public.role_templates FOR SELECT 
USING (
    auth.uid() IS NOT NULL AND (
        is_public = true OR 
        created_by = auth.uid() OR
        EXISTS (
            SELECT 1 FROM public.profiles p 
            WHERE p.id = auth.uid() 
            AND p.role_code IN ('super_admin', 'admin')
            AND p.is_active = true
        )
    )
);

CREATE POLICY "role_templates_insert_policy" 
ON public.role_templates FOR INSERT 
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.profiles p 
        WHERE p.id = auth.uid() 
        AND p.role_code IN ('super_admin', 'admin', 'hr_admin')
        AND p.is_active = true
    )
);

-- =============================================================================
-- 4. Insert default role groups
-- =============================================================================

INSERT INTO public.role_groups (name, description, color, icon, is_system) VALUES
    ('Quản trị hệ thống', 'Nhóm quyền quản trị cấp cao', '#DC2626', 'Crown', true),
    ('Nhân sự', 'Nhóm quyền cho bộ phận nhân sự', '#059669', 'Users', true),
    ('Ứng viên', 'Nhóm quyền cho ứng viên', '#7C3AED', 'UserCheck', true),
    ('Khách', 'Nhóm quyền cho khách và user thường', '#6B7280', 'Eye', true)
ON CONFLICT (name) DO NOTHING;

-- =============================================================================
-- 5. Update existing roles table with group associations
-- =============================================================================

-- Add role_group_id to existing roles
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS role_group_id uuid REFERENCES public.role_groups(id);
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS color text DEFAULT '#6B7280';

-- Update existing roles with group associations
UPDATE public.roles SET 
    role_group_id = (SELECT id FROM public.role_groups WHERE name = 'Quản trị hệ thống' LIMIT 1),
    sort_order = 10,
    color = '#DC2626'
WHERE code IN ('super_admin', 'admin');

UPDATE public.roles SET 
    role_group_id = (SELECT id FROM public.role_groups WHERE name = 'Nhân sự' LIMIT 1),
    sort_order = 20,
    color = '#059669'
WHERE code IN ('hr_admin', 'hr_staff');

UPDATE public.roles SET 
    role_group_id = (SELECT id FROM public.role_groups WHERE name = 'Khách' LIMIT 1),
    sort_order = 30,
    color = '#6B7280'
WHERE code = 'user';

-- =============================================================================
-- 6. Create functions for enhanced permission management
-- =============================================================================

-- Function to get user's effective permissions
CREATE OR REPLACE FUNCTION public.get_user_effective_permissions(target_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    result jsonb := '[]'::jsonb;
    user_roles_data jsonb;
    combined_permissions jsonb := '{}'::jsonb;
BEGIN
    -- Get all active roles for user
    SELECT jsonb_agg(
        jsonb_build_object(
            'role_code', ur.role_code,
            'role_name', r.name,
            'permissions', r.permissions,
            'is_primary', ur.is_primary,
            'group_name', rg.name,
            'group_color', rg.color
        )
    ) INTO user_roles_data
    FROM public.user_roles ur
    JOIN public.roles r ON ur.role_code = r.code
    LEFT JOIN public.role_groups rg ON ur.role_group_id = rg.id
    WHERE ur.user_id = target_user_id 
    AND ur.is_active = true
    AND (ur.expires_at IS NULL OR ur.expires_at > NOW());
    
    -- Combine all permissions (union of all role permissions)
    IF user_roles_data IS NOT NULL THEN
        SELECT jsonb_object_agg(
            key,
            CASE 
                WHEN jsonb_typeof(value) = 'boolean' AND value::boolean = true THEN true
                WHEN jsonb_typeof(value) = 'string' AND value::text IN ('read', 'write', 'admin') THEN value
                ELSE false
            END
        ) INTO combined_permissions
        FROM (
            SELECT DISTINCT key, value
            FROM jsonb_each((
                SELECT jsonb_object_agg(key, value)
                FROM (
                    SELECT key, 
                           CASE 
                               WHEN bool_or(value::text = 'true' OR value::text = 'admin') THEN 'admin'::jsonb
                               WHEN bool_or(value::text = 'write') THEN 'write'::jsonb
                               WHEN bool_or(value::text = 'read') THEN 'read'::jsonb
                               ELSE 'false'::jsonb
                           END as value
                    FROM (
                        SELECT (jsonb_each(role_data->>'permissions'::text)).*
                        FROM jsonb_array_elements(user_roles_data) role_data
                    ) permissions_expanded
                    GROUP BY key
                ) combined
            ))
        ) final_permissions;
    END IF;
    
    RETURN jsonb_build_object(
        'user_id', target_user_id,
        'roles', COALESCE(user_roles_data, '[]'::jsonb),
        'effective_permissions', COALESCE(combined_permissions, '{}'::jsonb),
        'timestamp', NOW()
    );
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.get_user_effective_permissions(uuid) TO authenticated;

-- Function to copy role template
CREATE OR REPLACE FUNCTION public.copy_role_template(
    template_id uuid,
    target_user_id uuid,
    target_group_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    template_data jsonb;
    role_data jsonb;
    result jsonb;
    roles_applied integer := 0;
BEGIN
    -- Get template data
    SELECT rt.template_data INTO template_data
    FROM public.role_templates rt
    WHERE rt.id = template_id;
    
    IF template_data IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Template not found');
    END IF;
    
    -- Apply each role in template
    FOR role_data IN SELECT jsonb_array_elements(template_data)
    LOOP
        INSERT INTO public.user_roles (
            user_id, 
            role_code, 
            role_group_id,
            is_primary,
            granted_by,
            notes
        ) VALUES (
            target_user_id,
            role_data->>'role_code',
            COALESCE(target_group_id, (role_data->>'role_group_id')::uuid),
            COALESCE((role_data->>'is_primary')::boolean, false),
            auth.uid(),
            'Applied from template: ' || (SELECT name FROM public.role_templates WHERE id = template_id)
        )
        ON CONFLICT (user_id, role_code, role_group_id) DO UPDATE SET
            is_active = true,
            granted_by = auth.uid(),
            granted_at = NOW(),
            notes = EXCLUDED.notes;
        
        roles_applied := roles_applied + 1;
    END LOOP;
    
    RETURN jsonb_build_object(
        'success', true,
        'roles_applied', roles_applied,
        'template_id', template_id,
        'target_user_id', target_user_id
    );
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.copy_role_template(uuid, uuid, uuid) TO authenticated;

-- =============================================================================
-- 7. Migrate existing profile roles to new system
-- =============================================================================

DO $$
DECLARE
    profile_record record;
BEGIN
    -- Migrate existing profiles to user_roles table
    FOR profile_record IN 
        SELECT id, role_code 
        FROM public.profiles 
        WHERE role_code IS NOT NULL AND is_active = true
    LOOP
        INSERT INTO public.user_roles (
            user_id, 
            role_code, 
            is_primary,
            granted_by,
            notes
        ) VALUES (
            profile_record.id,
            profile_record.role_code,
            true, -- Existing role becomes primary
            profile_record.id, -- Self-granted initially
            'Migrated from existing profile'
        )
        ON CONFLICT (user_id, role_code, role_group_id) DO NOTHING;
    END LOOP;
    
    RAISE NOTICE 'Migrated existing profile roles to user_roles table';
END $$;

-- =============================================================================
-- 8. Create default role templates
-- =============================================================================

INSERT INTO public.role_templates (name, description, template_data, is_public, created_by) VALUES
    (
        'HR Administrator', 
        'Template cho quản trị viên nhân sự với full permissions',
        '[
            {"role_code": "hr_admin", "is_primary": true},
            {"role_code": "hr_staff", "is_primary": false}
        ]'::jsonb,
        true,
        (SELECT id FROM auth.users WHERE email = 'andang0376435133@gmail.com' LIMIT 1)
    ),
    (
        'HR Staff Basic', 
        'Template cho nhân viên nhân sự cơ bản',
        '[
            {"role_code": "hr_staff", "is_primary": true},
            {"role_code": "user", "is_primary": false}
        ]'::jsonb,
        true,
        (SELECT id FROM auth.users WHERE email = 'andang0376435133@gmail.com' LIMIT 1)
    ),
    (
        'Admin Full Access', 
        'Template cho administrator với tất cả quyền',
        '[
            {"role_code": "super_admin", "is_primary": true},
            {"role_code": "admin", "is_primary": false},
            {"role_code": "hr_admin", "is_primary": false}
        ]'::jsonb,
        true,
        (SELECT id FROM auth.users WHERE email = 'andang0376435133@gmail.com' LIMIT 1)
    )
ON CONFLICT (name, created_by) DO NOTHING;

-- =============================================================================
-- Log the enhanced permission system
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '🚀 ENHANCED PERMISSION SYSTEM CREATED';
    RAISE NOTICE '✅ Role groups support multiple roles per user';
    RAISE NOTICE '✅ Role templates for easy copying';
    RAISE NOTICE '✅ Hierarchical permission system';
    RAISE NOTICE '✅ Existing data migrated successfully';
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('ENHANCED_PERMISSION_SYSTEM_CREATED', NULL, 
            jsonb_build_object(
                'features', ARRAY[
                    'multiple_roles_per_user',
                    'role_groups',
                    'role_templates',
                    'copy_functionality',
                    'hierarchical_permissions'
                ],
                'tables_created', ARRAY[
                    'role_groups',
                    'user_roles', 
                    'role_templates'
                ],
                'functions_created', ARRAY[
                    'get_user_effective_permissions',
                    'copy_role_template'
                ],
                'migration_completed', true,
                'timestamp', NOW(),
                'migration_version', '20250817000004'
            ));
    END IF;
END $$;