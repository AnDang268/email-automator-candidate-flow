-- Fix Critical Security Issues from Linter

-- 1. Enable RLS on any tables that don't have it enabled
ALTER TABLE public.v_email_automation_health ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.v_email_stats ENABLE ROW LEVEL SECURITY;

-- 2. Fix search_path for all functions to prevent security issues
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role = 'admin' 
    AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.can_user_access_application(app_id uuid)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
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
$$;

CREATE OR REPLACE FUNCTION public.validate_role_change(
  user_id uuid,
  new_role text,
  current_user_id uuid
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  current_user_role text;
  target_user_role text;
BEGIN
  -- Get current user's role
  SELECT role INTO current_user_role 
  FROM public.profiles 
  WHERE id = current_user_id AND is_active = true;
  
  -- Get target user's current role
  SELECT role INTO target_user_role 
  FROM public.profiles 
  WHERE id = user_id AND is_active = true;
  
  -- Only admins can change roles
  IF current_user_role != 'admin' THEN
    RETURN false;
  END IF;
  
  -- Prevent self-demotion
  IF current_user_id = user_id AND new_role != 'admin' THEN
    RETURN false;
  END IF;
  
  -- Validate role values
  IF new_role NOT IN ('admin', 'hr_admin', 'hr_staff', 'user') THEN
    RETURN false;
  END IF;
  
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.log_profile_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Log role changes
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    INSERT INTO public.hr_actions (
      application_id,
      action_type,
      old_value,
      new_value,
      performed_by,
      performed_at,
      source,
      metadata
    ) VALUES (
      NULL,
      'ROLE_CHANGE',
      OLD.role,
      NEW.role,
      (SELECT email FROM public.profiles WHERE id = auth.uid()),
      NOW(),
      'profile_update',
      jsonb_build_object(
        'target_user_id', NEW.id,
        'target_user_email', NEW.email,
        'changed_by_user_id', auth.uid()
      )
    );
  END IF;
  
  -- Log status changes
  IF OLD.is_active IS DISTINCT FROM NEW.is_active THEN
    INSERT INTO public.hr_actions (
      application_id,
      action_type,
      old_value,
      new_value,
      performed_by,
      performed_at,
      source,
      metadata
    ) VALUES (
      NULL,
      'USER_STATUS_CHANGE',
      OLD.is_active::text,
      NEW.is_active::text,
      (SELECT email FROM public.profiles WHERE id = auth.uid()),
      NOW(),
      'profile_update',
      jsonb_build_object(
        'target_user_id', NEW.id,
        'target_user_email', NEW.email,
        'changed_by_user_id', auth.uid()
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.validate_profile_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Validate role changes
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    IF NOT public.validate_role_change(NEW.id, NEW.role, auth.uid()) THEN
      RAISE EXCEPTION 'Unauthorized role change attempt';
    END IF;
  END IF;
  
  -- Validate email format
  IF NEW.email IS NOT NULL AND NEW.email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN
    RAISE EXCEPTION 'Invalid email format';
  END IF;
  
  -- Validate name length
  IF NEW.full_name IS NOT NULL AND length(trim(NEW.full_name)) < 2 THEN
    RAISE EXCEPTION 'Full name must be at least 2 characters';
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT role FROM public.profiles WHERE id = user_id AND is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.is_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = user_id AND role = 'admin' AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_profile_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM auth.users u
    WHERE u.id = auth.uid() 
    AND u.email = 'andang0376435133@gmail.com'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_system_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN (auth.jwt() ->> 'email') = 'andang0376435133@gmail.com';
END;
$$;

CREATE OR REPLACE FUNCTION public.can_access_application(app_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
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
    FROM applications WHERE id = app_id;
    
    -- HR staff can access if they handle the application
    IF user_role = 'hr_staff' AND (app_handler = user_email OR app_handler IS NULL) THEN
        RETURN TRUE;
    END IF;
    
    -- Candidates can access their own applications
    SELECT c.email INTO candidate_email
    FROM applications a
    JOIN candidates c ON c.id = a.candidate_id
    WHERE a.id = app_id;
    
    IF candidate_email = user_email THEN
        RETURN TRUE;
    END IF;
    
    RETURN FALSE;
END;
$$;

-- 3. Add secure RLS policies for the view tables
CREATE POLICY "Secure v_email_automation_health access"
ON public.v_email_automation_health FOR SELECT
TO authenticated
USING (
  public.get_current_user_role() IN ('admin', 'hr_admin')
);

CREATE POLICY "Secure v_email_stats access"
ON public.v_email_stats FOR SELECT
TO authenticated
USING (
  public.get_current_user_role() IN ('admin', 'hr_admin')
);