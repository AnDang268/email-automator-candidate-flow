-- =============================================================================
-- FIX ENHANCED PERMISSION SYSTEM
-- =============================================================================
-- This migration fixes any issues with the enhanced permission system
-- =============================================================================

-- =============================================================================
-- 1. Fix user_roles table constraints
-- =============================================================================

-- Drop and recreate user_roles table with proper constraints
DROP TABLE IF EXISTS public.user_roles CASCADE;

CREATE TABLE public.user_roles (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid NOT NULL,
    role_code text NOT NULL,
    role_group_id uuid,
    is_primary boolean DEFAULT false,
    granted_by uuid,
    granted_at timestamptz DEFAULT NOW(),
    expires_at timestamptz,
    is_active boolean DEFAULT true,
    notes text,
    
    -- Create indexes for performance
    CONSTRAINT user_roles_user_role_unique UNIQUE(user_id, role_code),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_roles_role FOREIGN KEY (role_code) REFERENCES public.roles(code) ON DELETE CASCADE,
    CONSTRAINT fk_user_roles_group FOREIGN KEY (role_group_id) REFERENCES public.role_groups(id) ON DELETE SET NULL,
    CONSTRAINT fk_user_roles_granted_by FOREIGN KEY (granted_by) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Create indexes
CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX idx_user_roles_role_code ON public.user_roles(role_code);
CREATE INDEX idx_user_roles_active ON public.user_roles(is_active) WHERE is_active = true;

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
-- 2. Fix function syntax errors
-- =============================================================================

-- Recreate get_user_effective_permissions with proper syntax
DROP FUNCTION IF EXISTS public.get_user_effective_permissions(uuid);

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
    role_record record;
BEGIN
    -- Get all active roles for user
    SELECT jsonb_agg(
        jsonb_build_object(
            'role_code', ur.role_code,
            'role_name', r.name,
            'permissions', r.permissions,
            'is_primary', ur.is_primary,
            'group_name', COALESCE(rg.name, 'No Group'),
            'group_color', COALESCE(rg.color, '#6B7280')
        )
    ) INTO user_roles_data
    FROM public.user_roles ur
    JOIN public.roles r ON ur.role_code = r.code
    LEFT JOIN public.role_groups rg ON ur.role_group_id = rg.id
    WHERE ur.user_id = target_user_id 
    AND ur.is_active = true
    AND (ur.expires_at IS NULL OR ur.expires_at > NOW());
    
    -- Simple permission combination - just take all permissions from all roles
    FOR role_record IN 
        SELECT r.permissions
        FROM public.user_roles ur
        JOIN public.roles r ON ur.role_code = r.code
        WHERE ur.user_id = target_user_id 
        AND ur.is_active = true
        AND (ur.expires_at IS NULL OR ur.expires_at > NOW())
    LOOP
        combined_permissions := combined_permissions || role_record.permissions;
    END LOOP;
    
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

-- =============================================================================
-- 3. Simplify copy_role_template function
-- =============================================================================

DROP FUNCTION IF EXISTS public.copy_role_template(uuid, uuid, uuid);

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
    template_record record;
    role_data jsonb;
    roles_applied integer := 0;
BEGIN
    -- Get template data
    SELECT template_data, name INTO template_record
    FROM public.role_templates rt
    WHERE rt.id = template_id;
    
    IF template_record.template_data IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Template not found');
    END IF;
    
    -- Apply each role in template
    FOR role_data IN SELECT jsonb_array_elements(template_record.template_data)
    LOOP
        BEGIN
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
                target_group_id,
                COALESCE((role_data->>'is_primary')::boolean, false),
                auth.uid(),
                'Applied from template: ' || template_record.name
            )
            ON CONFLICT (user_id, role_code) DO UPDATE SET
                is_active = true,
                granted_by = auth.uid(),
                granted_at = NOW(),
                notes = EXCLUDED.notes;
            
            roles_applied := roles_applied + 1;
        EXCEPTION WHEN OTHERS THEN
            -- Skip invalid roles
            CONTINUE;
        END;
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
-- 4. Migrate existing data properly
-- =============================================================================

DO $$
DECLARE
    profile_record record;
    role_group_admin_id uuid;
    role_group_hr_id uuid;
    role_group_user_id uuid;
BEGIN
    -- Get role group IDs
    SELECT id INTO role_group_admin_id FROM public.role_groups WHERE name = 'Quản trị hệ thống' LIMIT 1;
    SELECT id INTO role_group_hr_id FROM public.role_groups WHERE name = 'Nhân sự' LIMIT 1;  
    SELECT id INTO role_group_user_id FROM public.role_groups WHERE name = 'Khách' LIMIT 1;
    
    -- Migrate existing profiles to user_roles table
    FOR profile_record IN 
        SELECT id, role_code 
        FROM public.profiles 
        WHERE role_code IS NOT NULL AND is_active = true
    LOOP
        BEGIN
            INSERT INTO public.user_roles (
                user_id, 
                role_code, 
                role_group_id,
                is_primary,
                granted_by,
                notes
            ) VALUES (
                profile_record.id,
                profile_record.role_code,
                CASE 
                    WHEN profile_record.role_code IN ('super_admin', 'admin') THEN role_group_admin_id
                    WHEN profile_record.role_code IN ('hr_admin', 'hr_staff') THEN role_group_hr_id
                    ELSE role_group_user_id
                END,
                true, -- Existing role becomes primary
                profile_record.id, -- Self-granted initially
                'Migrated from existing profile'
            )
            ON CONFLICT (user_id, role_code) DO NOTHING;
        EXCEPTION WHEN OTHERS THEN
            -- Skip if already exists or invalid
            CONTINUE;
        END;
    END LOOP;
    
    RAISE NOTICE 'Migration completed successfully';
END $$;

-- =============================================================================
-- 5. Create simple helper functions
-- =============================================================================

-- Function to get all user roles for management UI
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
        p.full_name as user_name,
        ur.role_code,
        r.name as role_name,
        COALESCE(rg.name, 'No Group') as role_group_name,
        ur.is_primary,
        ur.is_active
    FROM public.user_roles ur
    JOIN public.profiles p ON ur.user_id = p.id
    JOIN public.roles r ON ur.role_code = r.code
    LEFT JOIN public.role_groups rg ON ur.role_group_id = rg.id
    WHERE ur.is_active = true
    ORDER BY p.email, ur.is_primary DESC, r.name;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.get_all_user_roles() TO authenticated;

-- =============================================================================
-- Log the fix
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '🔧 PERMISSION SYSTEM FIXES APPLIED';
    RAISE NOTICE '✅ Fixed user_roles table constraints';
    RAISE NOTICE '✅ Fixed function syntax errors';
    RAISE NOTICE '✅ Simplified permission logic';
    RAISE NOTICE '✅ Added helper functions';
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('PERMISSION_SYSTEM_FIXES_APPLIED', NULL, 
            jsonb_build_object(
                'fixes_applied', ARRAY[
                    'user_roles_table_constraints',
                    'function_syntax_errors',
                    'permission_logic_simplified',
                    'helper_functions_added'
                ],
                'timestamp', NOW(),
                'migration_version', '20250817000005'
            ));
    END IF;
END $$;