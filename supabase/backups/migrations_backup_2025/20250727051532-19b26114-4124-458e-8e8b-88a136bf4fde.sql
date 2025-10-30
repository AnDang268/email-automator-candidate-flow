-- CRITICAL SECURITY FIXES - Phase 2: Fix RLS and create secure policies

-- Enable RLS on all public tables that don't have it
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Create secure, role-based RLS policies for applications
CREATE POLICY "Secure applications access" ON applications
FOR ALL
TO authenticated
USING (
    -- Admins can access everything
    get_user_role_secure(auth.uid()) = 'admin' OR
    -- HR admins can access everything  
    get_user_role_secure(auth.uid()) = 'hr_admin' OR
    -- HR staff can access applications they handle or unassigned ones
    (get_user_role_secure(auth.uid()) = 'hr_staff' AND 
     (hr_handler = (SELECT email FROM profiles WHERE id = auth.uid()) OR hr_handler IS NULL)) OR
    -- Candidates can access their own applications
    (candidate_id IN (SELECT id FROM candidates WHERE email = (SELECT email FROM profiles WHERE id = auth.uid())))
)
WITH CHECK (
    -- Only allow inserts/updates by authorized users
    get_user_role_secure(auth.uid()) IN ('admin', 'hr_admin', 'hr_staff') OR
    -- Candidates can create applications for themselves
    (candidate_id IN (SELECT id FROM candidates WHERE email = (SELECT email FROM profiles WHERE id = auth.uid())))
);

-- Create secure RLS policies for candidates
CREATE POLICY "Secure candidates access" ON candidates
FOR ALL
TO authenticated
USING (
    -- Admins and HR can access all candidates
    get_user_role_secure(auth.uid()) IN ('admin', 'hr_admin', 'hr_staff') OR
    -- Users can access their own candidate record
    email = (SELECT email FROM profiles WHERE id = auth.uid())
)
WITH CHECK (
    -- Only admins/HR can create/update candidate records, or users their own
    get_user_role_secure(auth.uid()) IN ('admin', 'hr_admin', 'hr_staff') OR
    email = (SELECT email FROM profiles WHERE id = auth.uid())
);

-- Create secure RLS policies for email_logs  
CREATE POLICY "Secure email_logs access" ON email_logs
FOR ALL
TO authenticated
USING (
    -- Admins and HR admins can access all logs
    get_user_role_secure(auth.uid()) IN ('admin', 'hr_admin') OR
    -- HR staff can access logs for applications they handle
    (get_user_role_secure(auth.uid()) = 'hr_staff' AND 
     application_id IN (
         SELECT id FROM applications 
         WHERE hr_handler = (SELECT email FROM profiles WHERE id = auth.uid()) OR hr_handler IS NULL
     )) OR
    -- Candidates can access their own email logs
    candidate_email = (SELECT email FROM profiles WHERE id = auth.uid())
)
WITH CHECK (
    -- Only admins and HR can insert email logs
    get_user_role_secure(auth.uid()) IN ('admin', 'hr_admin', 'hr_staff')
);

-- Create secure RLS policies for email_templates
CREATE POLICY "Secure email_templates access" ON email_templates
FOR SELECT
TO authenticated
USING (
    -- Anyone can read active templates
    is_active = true
);

CREATE POLICY "Secure email_templates modify" ON email_templates
FOR ALL
TO authenticated
USING (
    -- Only admins and HR admins can modify templates
    get_user_role_secure(auth.uid()) IN ('admin', 'hr_admin')
)
WITH CHECK (
    -- Only admins and HR admins can create/update templates
    get_user_role_secure(auth.uid()) IN ('admin', 'hr_admin')
);

-- Create input validation function for email templates
CREATE OR REPLACE FUNCTION public.validate_email_template_input(
    template_name text,
    subject_template text,
    body_template text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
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
$$;

-- Create input validation trigger for email templates
CREATE OR REPLACE FUNCTION public.email_template_validation_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    PERFORM validate_email_template_input(NEW.template_name, NEW.subject_template, NEW.body_template);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS email_template_validation ON email_templates;
CREATE TRIGGER email_template_validation
    BEFORE INSERT OR UPDATE ON email_templates
    FOR EACH ROW
    EXECUTE FUNCTION email_template_validation_trigger();