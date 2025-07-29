-- CRITICAL SECURITY FIXES - Phase 1: Drop existing functions and recreate securely

-- Drop existing functions that might conflict
DROP FUNCTION IF EXISTS public.validate_role_change(uuid,text,uuid);
DROP FUNCTION IF EXISTS public.get_user_role_secure(uuid);
DROP FUNCTION IF EXISTS public.is_user_admin(uuid);
DROP FUNCTION IF EXISTS public.log_security_event(text,uuid,jsonb);
DROP FUNCTION IF EXISTS public.secure_profile_update();

-- Remove overly permissive RLS policies that allow unrestricted access
DROP POLICY IF EXISTS "Enable all operations for authenticated users on applications" ON applications;
DROP POLICY IF EXISTS "Enable all operations for authenticated users on candidates" ON candidates;
DROP POLICY IF EXISTS "Enable all operations for authenticated users on email_logs" ON email_logs;
DROP POLICY IF EXISTS "Enable all operations for authenticated users on email_template" ON email_templates;

-- Create secure role checking function to prevent privilege escalation
CREATE OR REPLACE FUNCTION public.get_user_role_secure(check_user_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    user_role text;
BEGIN
    SELECT role INTO user_role 
    FROM public.profiles 
    WHERE id = check_user_id AND is_active = true;
    
    RETURN COALESCE(user_role, 'user');
END;
$$;

-- Create admin check function
CREATE OR REPLACE FUNCTION public.is_user_admin(check_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN get_user_role_secure(check_user_id) = 'admin';
END;
$$;

-- Create audit logging function for security events
CREATE OR REPLACE FUNCTION public.log_security_event(
    event_type text,
    acting_user_id uuid,
    details jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO public.hr_actions (
        action_type,
        performed_by,
        performed_at,
        source,
        metadata
    ) VALUES (
        'SECURITY_' || event_type,
        COALESCE((SELECT email FROM profiles WHERE id = acting_user_id), 'UNKNOWN'),
        NOW(),
        'system_audit',
        details
    );
END;
$$;

-- Create role change validation function
CREATE OR REPLACE FUNCTION public.validate_role_change(
    target_user_id uuid,
    new_role text,
    requesting_user_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    requester_role text;
    target_current_role text;
BEGIN
    -- Get current roles
    SELECT get_user_role_secure(requesting_user_id) INTO requester_role;
    SELECT get_user_role_secure(target_user_id) INTO target_current_role;
    
    -- Log the attempt
    PERFORM log_security_event('ROLE_CHANGE_ATTEMPT', requesting_user_id, 
        jsonb_build_object(
            'target_user', target_user_id,
            'old_role', target_current_role,
            'new_role', new_role,
            'requester_role', requester_role
        ));
    
    -- Only admins can change roles
    IF requester_role != 'admin' THEN
        RAISE EXCEPTION 'Access denied: Only administrators can change user roles';
    END IF;
    
    -- Cannot change your own role
    IF target_user_id = requesting_user_id THEN
        RAISE EXCEPTION 'Access denied: Cannot change your own role';
    END IF;
    
    -- Validate new role is allowed
    IF new_role NOT IN ('admin', 'hr_admin', 'hr_staff', 'user') THEN
        RAISE EXCEPTION 'Invalid role: %', new_role;
    END IF;
    
    RETURN true;
END;
$$;

-- Secure profile update trigger with role validation
CREATE OR REPLACE FUNCTION public.secure_profile_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    requesting_user_id uuid;
BEGIN
    requesting_user_id := auth.uid();
    
    -- Allow users to update their own basic profile info (not role)
    IF requesting_user_id = NEW.id THEN
        -- Users can update their own name and email, but not role or is_active
        IF OLD.role != NEW.role OR OLD.is_active != NEW.is_active THEN
            RAISE EXCEPTION 'Access denied: Cannot change your own role or active status';
        END IF;
        NEW.updated_at = NOW();
        RETURN NEW;
    END IF;
    
    -- For role changes, validate through security function
    IF OLD.role != NEW.role THEN
        PERFORM validate_role_change(NEW.id, NEW.role, requesting_user_id);
    END IF;
    
    -- Log the profile update
    PERFORM log_security_event('PROFILE_UPDATE', requesting_user_id,
        jsonb_build_object(
            'target_user', NEW.id,
            'changes', jsonb_build_object(
                'role_changed', OLD.role != NEW.role,
                'active_changed', OLD.is_active != NEW.is_active,
                'name_changed', OLD.full_name != NEW.full_name
            )
        ));
    
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- Create the trigger
DROP TRIGGER IF EXISTS secure_profile_update_trigger ON profiles;
CREATE TRIGGER secure_profile_update_trigger
    BEFORE UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION secure_profile_update();

-- Fix the update_updated_at_column function to have proper search_path
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;