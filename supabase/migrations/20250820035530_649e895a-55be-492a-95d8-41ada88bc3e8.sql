-- PHASE 2: Fix remaining database function security (search_path issues)

-- Fix all remaining functions to include proper search_path
CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
  SELECT role FROM public.profiles WHERE id = user_id AND is_active = true;
$function$;

CREATE OR REPLACE FUNCTION public.is_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = user_id AND role = 'admin' AND is_active = true
  );
$function$;

CREATE OR REPLACE FUNCTION public.can_user_access_application(app_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
  SELECT CASE
    WHEN public.get_current_user_role() IN ('admin', 'hr_admin') THEN true
    WHEN public.get_current_user_role() = 'hr_staff' THEN 
      EXISTS (
        SELECT 1 FROM public.applications a
        JOIN public.profiles p ON p.id = auth.uid()
        WHERE a.id = app_id 
        AND (a.hr_handler = p.email OR a.hr_handler IS NULL)
      )
    ELSE false
  END;
$function$;

CREATE OR REPLACE FUNCTION public.validate_role_change(target_user_id uuid, new_role text, requesting_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.log_security_event(event_type text, acting_user_id uuid, details jsonb DEFAULT '{}'::jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'pg_temp'
AS $function$
BEGIN
    INSERT INTO public.hr_actions (
        action_type,
        performed_by,
        performed_at,
        source,
        metadata
    ) VALUES (
        'SECURITY_' || event_type,
        COALESCE((SELECT email FROM public.profiles WHERE id = acting_user_id), 'UNKNOWN'),
        NOW(),
        'system_audit',
        details
    );
END;
$function$;

-- Move vector extension to extensions schema for security
ALTER EXTENSION vector SET SCHEMA extensions;