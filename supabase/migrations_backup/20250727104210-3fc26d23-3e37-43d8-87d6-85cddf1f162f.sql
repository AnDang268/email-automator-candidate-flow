-- Fix remaining function search_path issues - final batch
-- Update all remaining functions that need search_path

CREATE OR REPLACE FUNCTION public.can_access_application(app_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    user_role TEXT;
    user_email TEXT;
    app_handler TEXT;
    candidate_email TEXT;
BEGIN
    -- Get user info from JWT
    user_role := auth.jwt() ->> 'role';
    user_email := auth.jwt() ->> 'email';
    
    -- Service role and HR admin have full access
    IF user_role IN ('service_role', 'hr_admin') OR 
       user_email IN ('nhansu@kienthanhtin.com', 'it@kienthanhtin.com') THEN
        RETURN TRUE;
    END IF;
    
    -- Get application details
    SELECT hr_handler INTO app_handler 
    FROM public.applications WHERE id = app_id;
    
    -- HR staff can access if they handle the application
    IF user_role = 'hr_staff' AND (app_handler = user_email OR app_handler IS NULL) THEN
        RETURN TRUE;
    END IF;
    
    -- Candidates can access their own applications
    SELECT c.email INTO candidate_email
    FROM public.applications a
    JOIN public.candidates c ON c.id = a.candidate_id
    WHERE a.id = app_id;
    
    IF candidate_email = user_email THEN
        RETURN TRUE;
    END IF;
    
    RETURN FALSE;
END;
$function$;

CREATE OR REPLACE FUNCTION public.secure_profile_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.validate_email_template_input(template_name text, subject_template text, body_template text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    -- Validate template name
    IF template_name IS NULL OR length(trim(template_name)) < 3 THEN
        RAISE EXCEPTION 'Template name must be at least 3 characters long';
    END IF;
    
    -- Validate subject template
    IF subject_template IS NULL OR length(trim(subject_template)) < 5 THEN
        RAISE EXCEPTION 'Subject template must be at least 5 characters long';
    END IF;
    
    -- Validate body template
    IF body_template IS NULL OR length(trim(body_template)) < 10 THEN
        RAISE EXCEPTION 'Body template must be at least 10 characters long';
    END IF;
    
    -- Check for potential XSS in templates (basic check)
    IF subject_template ~* '<script|javascript:|on\w+=' OR 
       body_template ~* '<script|javascript:|on\w+=' THEN
        RAISE EXCEPTION 'Templates cannot contain potentially unsafe scripts';
    END IF;
    
    RETURN true;
END;
$function$;

-- Create extensions schema and move vector extension
CREATE SCHEMA IF NOT EXISTS extensions;
-- Note: Moving vector extension requires manual Supabase dashboard action
-- This cannot be done via SQL migration alone