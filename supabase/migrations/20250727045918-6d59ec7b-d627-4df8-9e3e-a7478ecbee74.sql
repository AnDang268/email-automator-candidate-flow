-- Priority 1: Fix Critical RLS Issues and Security Vulnerabilities

-- 1. Remove overly permissive RLS policies
DROP POLICY IF EXISTS "Enable all operations for authenticated users on email_logs" ON public.email_logs;
DROP POLICY IF EXISTS "Enable all operations for authenticated users on applications" ON public.applications;
DROP POLICY IF EXISTS "Enable all operations for authenticated users on candidates" ON public.candidates;
DROP POLICY IF EXISTS "Enable all operations for authenticated users on email_template" ON public.email_templates;

-- 2. Create secure role checking function to prevent infinite recursion
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE SECURITY DEFINER
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND is_active = true;
$$;

-- 3. Create function to check if user is admin without hardcoded emails
CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role = 'admin' 
    AND is_active = true
  );
$$;

-- 4. Create function to check if user can access specific application
CREATE OR REPLACE FUNCTION public.can_user_access_application(app_id uuid)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE SECURITY DEFINER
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

-- 5. Replace email_logs policies with secure ones
CREATE POLICY "Secure email_logs select"
ON public.email_logs FOR SELECT
TO authenticated
USING (
  CASE
    WHEN public.get_current_user_role() IN ('admin', 'hr_admin') THEN true
    WHEN public.get_current_user_role() = 'hr_staff' THEN 
      public.can_user_access_application(application_id)
    WHEN auth.jwt() ->> 'email' = candidate_email THEN true
    ELSE false
  END
);

CREATE POLICY "Secure email_logs insert"
ON public.email_logs FOR INSERT
TO authenticated
WITH CHECK (
  public.get_current_user_role() IN ('admin', 'hr_admin', 'service_role')
);

CREATE POLICY "Secure email_logs update"
ON public.email_logs FOR UPDATE
TO authenticated
USING (
  public.get_current_user_role() IN ('admin', 'hr_admin')
);

CREATE POLICY "Secure email_logs delete"
ON public.email_logs FOR DELETE
TO authenticated
USING (
  public.get_current_user_role() = 'admin'
);

-- 6. Replace applications policies with secure ones
CREATE POLICY "Secure applications select"
ON public.applications FOR SELECT
TO authenticated
USING (
  CASE
    WHEN public.get_current_user_role() IN ('admin', 'hr_admin') THEN true
    WHEN public.get_current_user_role() = 'hr_staff' THEN 
      public.can_user_access_application(id)
    WHEN EXISTS (
      SELECT 1 FROM public.candidates c
      JOIN public.profiles p ON p.id = auth.uid()
      WHERE c.id = candidate_id AND c.email = p.email
    ) THEN true
    ELSE false
  END
);

CREATE POLICY "Secure applications insert"
ON public.applications FOR INSERT
TO authenticated
WITH CHECK (
  public.get_current_user_role() IN ('admin', 'hr_admin', 'hr_staff')
  OR (
    candidate_id IS NOT NULL 
    AND position IS NOT NULL 
    AND length(position) > 2
  )
);

CREATE POLICY "Secure applications update"
ON public.applications FOR UPDATE
TO authenticated
USING (
  CASE
    WHEN public.get_current_user_role() IN ('admin', 'hr_admin') THEN true
    WHEN public.get_current_user_role() = 'hr_staff' THEN 
      public.can_user_access_application(id)
    ELSE false
  END
);

CREATE POLICY "Secure applications delete"
ON public.applications FOR DELETE
TO authenticated
USING (
  public.get_current_user_role() IN ('admin', 'hr_admin')
);

-- 7. Add role change validation function
CREATE OR REPLACE FUNCTION public.validate_role_change(
  user_id uuid,
  new_role text,
  current_user_id uuid
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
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

-- 8. Add audit logging function
CREATE OR REPLACE FUNCTION public.log_profile_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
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

-- 9. Create trigger for audit logging
DROP TRIGGER IF EXISTS profile_audit_trigger ON public.profiles;
CREATE TRIGGER profile_audit_trigger
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.log_profile_change();

-- 10. Add validation trigger for role changes
CREATE OR REPLACE FUNCTION public.validate_profile_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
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

-- 11. Create validation trigger
DROP TRIGGER IF EXISTS profile_validation_trigger ON public.profiles;
CREATE TRIGGER profile_validation_trigger
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_profile_update();

-- 12. Update profiles policies to use secure functions
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;

CREATE POLICY "Secure profiles select"
ON public.profiles FOR SELECT
TO authenticated
USING (
  auth.uid() = id OR public.is_current_user_admin()
);

CREATE POLICY "Secure profiles update"
ON public.profiles FOR UPDATE
TO authenticated
USING (
  auth.uid() = id OR public.is_current_user_admin()
);

-- 13. Fix search_path in functions
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;