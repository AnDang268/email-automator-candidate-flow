-- SECURITY FIX: Replace hardcoded admin emails with database-based role management
-- This migration creates a proper admin role system to replace hardcoded email dependencies

-- Create admin roles table for centralized role management
CREATE TABLE IF NOT EXISTS public.admin_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'hr_admin')),
    granted_by UUID REFERENCES auth.users(id),
    granted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on admin_roles table
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;

-- Only super admins can manage admin roles
CREATE POLICY "admin_roles_super_admin_only" ON public.admin_roles
FOR ALL TO authenticated
USING (
    auth.jwt() ->> 'role' = 'service_role' OR
    is_super_admin_secure(auth.uid())
)
WITH CHECK (
    auth.jwt() ->> 'role' = 'service_role' OR
    is_super_admin_secure(auth.uid())
);

-- Create secure function to check super admin status
CREATE OR REPLACE FUNCTION public.is_super_admin_secure(user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $$
DECLARE
    user_email TEXT;
    has_super_admin_role BOOLEAN := FALSE;
BEGIN
    IF user_id IS NULL THEN
        RETURN FALSE;
    END IF;
    
    -- Get user email
    SELECT email INTO user_email
    FROM auth.users
    WHERE id = user_id;
    
    -- Check if user is the initial system admin (fallback for initial setup)
    IF user_email = 'andang0376435133@gmail.com' THEN
        RETURN TRUE;
    END IF;
    
    -- Check if user has active super_admin role in admin_roles table
    SELECT EXISTS(
        SELECT 1 
        FROM public.admin_roles 
        WHERE user_id = user_id 
        AND role = 'super_admin' 
        AND is_active = TRUE
    ) INTO has_super_admin_role;
    
    RETURN has_super_admin_role;
END;
$$;

-- Create enhanced admin check function
CREATE OR REPLACE FUNCTION public.is_admin_secure(user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $$
DECLARE
    user_email TEXT;
    profile_role TEXT;
    has_admin_role BOOLEAN := FALSE;
BEGIN
    IF user_id IS NULL THEN
        RETURN FALSE;
    END IF;
    
    -- Check if user is super admin first
    IF is_super_admin_secure(user_id) THEN
        RETURN TRUE;
    END IF;
    
    -- Get user email and profile role
    SELECT u.email, p.role 
    INTO user_email, profile_role
    FROM auth.users u
    LEFT JOIN public.profiles p ON u.id = p.id
    WHERE u.id = user_id;
    
    -- Check profile role
    IF profile_role IN ('admin', 'hr_admin') THEN
        RETURN TRUE;
    END IF;
    
    -- Check admin_roles table
    SELECT EXISTS(
        SELECT 1 
        FROM public.admin_roles 
        WHERE user_id = user_id 
        AND role IN ('admin', 'hr_admin') 
        AND is_active = TRUE
    ) INTO has_admin_role;
    
    -- Temporary fallback for existing hardcoded emails (to be removed after migration)
    IF user_email = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) THEN
        RETURN TRUE;
    END IF;
    
    RETURN has_admin_role;
END;
$$;

-- Insert initial super admin role for system administrator
INSERT INTO public.admin_roles (user_id, email, role, granted_by, notes)
SELECT 
    u.id,
    u.email,
    'super_admin',
    u.id,
    'Initial system administrator - migrated from hardcoded email'
FROM auth.users u
WHERE u.email = 'andang0376435133@gmail.com'
ON CONFLICT DO NOTHING;

-- Insert existing admin users from hardcoded emails
INSERT INTO public.admin_roles (user_id, email, role, granted_by, notes)
SELECT 
    u.id,
    u.email,
    CASE 
        WHEN p.role = 'admin' THEN 'admin'
        WHEN p.role = 'hr_admin' THEN 'hr_admin'
        ELSE 'hr_admin'
    END,
    (SELECT id FROM auth.users WHERE email = 'andang0376435133@gmail.com' LIMIT 1),
    'Migrated from hardcoded email configuration'
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
WHERE u.email = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
ON CONFLICT DO NOTHING;

-- Update RLS policies to use new admin check functions

-- Update webhook_queue policies
DROP POLICY IF EXISTS "webhook_queue_select_policy" ON public.webhook_queue;
DROP POLICY IF EXISTS "webhook_queue_insert_policy" ON public.webhook_queue;
DROP POLICY IF EXISTS "webhook_queue_update_policy" ON public.webhook_queue;

CREATE POLICY "webhook_queue_select_policy" ON public.webhook_queue
FOR SELECT TO authenticated
USING (
    auth.jwt() ->> 'role' = 'service_role' OR
    is_admin_secure(auth.uid())
);

CREATE POLICY "webhook_queue_insert_policy" ON public.webhook_queue
FOR INSERT TO authenticated
WITH CHECK (
    auth.jwt() ->> 'role' = 'service_role' OR
    is_admin_secure(auth.uid())
);

CREATE POLICY "webhook_queue_update_policy" ON public.webhook_queue
FOR UPDATE TO authenticated
USING (
    auth.jwt() ->> 'role' = 'service_role' OR
    is_admin_secure(auth.uid())
);

-- Update webhook_config policies
DROP POLICY IF EXISTS "webhook_config_admin_only" ON public.webhook_config;

CREATE POLICY "webhook_config_admin_only" ON public.webhook_config
FOR ALL TO authenticated
USING (
    auth.jwt() ->> 'role' = 'service_role' OR
    is_admin_secure(auth.uid())
)
WITH CHECK (
    auth.jwt() ->> 'role' = 'service_role' OR
    is_admin_secure(auth.uid())
);

-- Update security audit log policy
DROP POLICY IF EXISTS "security_audit_log_admin_only" ON public.security_audit_log;

CREATE POLICY "security_audit_log_admin_only" ON public.security_audit_log
FOR ALL TO authenticated
USING (
    auth.jwt() ->> 'role' = 'service_role' OR
    is_admin_secure(auth.uid())
);

-- Function to manage admin roles (only super admins can use this)
CREATE OR REPLACE FUNCTION public.manage_admin_role(
    target_user_id UUID,
    target_email TEXT,
    new_role TEXT,
    action TEXT, -- 'grant', 'revoke', 'update'
    notes TEXT DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $$
DECLARE
    requesting_user_id UUID := auth.uid();
    result jsonb;
BEGIN
    -- Only super admins can manage admin roles
    IF NOT is_super_admin_secure(requesting_user_id) THEN
        RETURN jsonb_build_object('success', false, 'error', 'Access denied: Only super administrators can manage admin roles');
    END IF;
    
    -- Validate inputs
    IF action NOT IN ('grant', 'revoke', 'update') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Invalid action. Must be grant, revoke, or update');
    END IF;
    
    IF new_role IS NOT NULL AND new_role NOT IN ('super_admin', 'admin', 'hr_admin') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Invalid role. Must be super_admin, admin, or hr_admin');
    END IF;
    
    -- Log the attempt
    PERFORM log_security_event('ADMIN_ROLE_MANAGEMENT_ATTEMPT', requesting_user_id, 
        jsonb_build_object(
            'action', action,
            'target_user_id', target_user_id,
            'target_email', target_email,
            'new_role', new_role,
            'notes', notes
        ));
    
    -- Execute the action
    CASE action
        WHEN 'grant' THEN
            INSERT INTO public.admin_roles (user_id, email, role, granted_by, notes)
            VALUES (target_user_id, target_email, new_role, requesting_user_id, notes)
            ON CONFLICT (user_id, role) DO UPDATE SET
                is_active = TRUE,
                granted_by = requesting_user_id,
                notes = EXCLUDED.notes,
                updated_at = NOW();
                
        WHEN 'revoke' THEN
            UPDATE public.admin_roles 
            SET is_active = FALSE, updated_at = NOW()
            WHERE user_id = target_user_id AND role = new_role;
            
        WHEN 'update' THEN
            UPDATE public.admin_roles 
            SET role = new_role, granted_by = requesting_user_id, notes = notes, updated_at = NOW()
            WHERE user_id = target_user_id AND is_active = TRUE;
    END CASE;
    
    -- Log success
    PERFORM log_security_event('ADMIN_ROLE_MANAGEMENT_SUCCESS', requesting_user_id, 
        jsonb_build_object(
            'action', action,
            'target_user_id', target_user_id,
            'target_email', target_email,
            'new_role', new_role
        ));
    
    RETURN jsonb_build_object('success', true, 'message', 'Admin role ' || action || ' completed successfully');
    
EXCEPTION WHEN OTHERS THEN
    PERFORM log_security_event('ADMIN_ROLE_MANAGEMENT_FAILED', requesting_user_id, 
        jsonb_build_object(
            'action', action,
            'target_user_id', target_user_id,
            'error', SQLERRM
        ));
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;

-- Grant permissions
GRANT SELECT ON public.admin_roles TO authenticated;
GRANT ALL ON public.admin_roles TO service_role;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_admin_roles_user_id ON public.admin_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_roles_email ON public.admin_roles(email);
CREATE INDEX IF NOT EXISTS idx_admin_roles_role_active ON public.admin_roles(role, is_active);

-- Add comments
COMMENT ON TABLE public.admin_roles IS 'Centralized admin role management table replacing hardcoded email dependencies';
COMMENT ON FUNCTION public.is_super_admin_secure(UUID) IS 'Securely checks if user has super admin privileges';
COMMENT ON FUNCTION public.is_admin_secure(UUID) IS 'Securely checks if user has admin privileges using database roles';
COMMENT ON FUNCTION public.manage_admin_role(UUID, TEXT, TEXT, TEXT, TEXT) IS 'Manages admin role assignments (super admin only)';

-- Final verification
DO $$
BEGIN
    RAISE NOTICE 'Admin role management system deployed successfully';
    RAISE NOTICE 'Super admin check: %', is_super_admin_secure((SELECT id FROM auth.users WHERE email = 'andang0376435133@gmail.com' LIMIT 1));
    RAISE NOTICE 'Admin role count: %', (SELECT COUNT(*) FROM public.admin_roles WHERE is_active = TRUE);
END;
$$;