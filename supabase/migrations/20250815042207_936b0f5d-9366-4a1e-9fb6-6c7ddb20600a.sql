-- Critical Security Fixes for Database Access Control

-- =============================================================================
-- PHASE 1: Remove Overly Permissive RLS Policies for Candidates Table
-- =============================================================================

-- Remove policies that allow public/unauthenticated access to candidate data
DROP POLICY IF EXISTS "frontend_candidates_read" ON public.candidates;
DROP POLICY IF EXISTS "frontend_candidates_insert" ON public.candidates; 
DROP POLICY IF EXISTS "frontend_candidates_update" ON public.candidates;
DROP POLICY IF EXISTS "Allow full access to authenticated users" ON public.candidates;
DROP POLICY IF EXISTS "Debug: Allow all operations for authenticated users" ON public.candidates;
DROP POLICY IF EXISTS "candidates_allow_authenticated" ON public.candidates;

-- Remove overly broad policies from other critical tables
DROP POLICY IF EXISTS "frontend_candidate_sources_read" ON public.candidate_sources;
DROP POLICY IF EXISTS "frontend_departments_read" ON public.departments;
DROP POLICY IF EXISTS "frontend_interviewers_read" ON public.interviewers;
DROP POLICY IF EXISTS "frontend_hr_action_types_read" ON public.hr_action_types;
DROP POLICY IF EXISTS "frontend_email_templates_read" ON public.email_templates;
DROP POLICY IF EXISTS "frontend_gender_options_read" ON public.gender_options;
DROP POLICY IF EXISTS "frontend_status_options_read" ON public.application_status_options;

-- =============================================================================
-- PHASE 2: Create Secure, Role-Based Access Policies
-- =============================================================================

-- Create secure system admin function
CREATE OR REPLACE FUNCTION public.is_system_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() 
        AND role_code = 'super_admin' 
        AND is_active = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Secure candidates access - only authenticated HR staff and candidate owners
CREATE POLICY "Secure authenticated candidates access" 
ON public.candidates FOR ALL
USING (
    -- HR staff can access all candidates
    (get_user_role_secure(auth.uid()) IN ('admin', 'hr_admin', 'hr_staff'))
    OR 
    -- Candidates can only access their own data
    ((email)::text = (SELECT email FROM public.profiles WHERE id = auth.uid())::text)
)
WITH CHECK (
    (get_user_role_secure(auth.uid()) IN ('admin', 'hr_admin', 'hr_staff'))
    OR 
    ((email)::text = (SELECT email FROM public.profiles WHERE id = auth.uid())::text)
);

-- Secure read-only access for authenticated users to reference data
CREATE POLICY "Authenticated read reference data" 
ON public.candidate_sources FOR SELECT
USING (auth.uid() IS NOT NULL AND is_active = true);

CREATE POLICY "Authenticated read departments" 
ON public.departments FOR SELECT
USING (auth.uid() IS NOT NULL AND is_active = true);

CREATE POLICY "Authenticated read interviewers" 
ON public.interviewers FOR SELECT
USING (auth.uid() IS NOT NULL AND is_active = true);

CREATE POLICY "Authenticated read hr_action_types" 
ON public.hr_action_types FOR SELECT
USING (auth.uid() IS NOT NULL AND is_active = true);

CREATE POLICY "Authenticated read email_templates" 
ON public.email_templates FOR SELECT
USING (auth.uid() IS NOT NULL AND is_active = true);

CREATE POLICY "Authenticated read gender_options" 
ON public.gender_options FOR SELECT
USING (auth.uid() IS NOT NULL AND is_active = true);

CREATE POLICY "Authenticated read status_options" 
ON public.application_status_options FOR SELECT
USING (auth.uid() IS NOT NULL AND is_active = true);

-- =============================================================================
-- PHASE 3: Strengthen Database Function Security
-- =============================================================================

-- Update all custom functions to use proper search_path
CREATE OR REPLACE FUNCTION public.validate_email_template_input(template_name text, subject_template text, body_template text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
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
    
    -- Enhanced XSS prevention check
    IF subject_template ~* '<script|javascript:|on\w+=|vbscript:|data:text/html' OR 
       body_template ~* '<script|javascript:|on\w+=|vbscript:|data:text/html|<iframe|<object|<embed' THEN
        RAISE EXCEPTION 'Templates cannot contain potentially unsafe scripts or embedded content';
    END IF;
    
    RETURN true;
END;
$$;

-- Add role change functions with enhanced security
CREATE OR REPLACE FUNCTION public.toggle_user_status_safe(user_id uuid, new_status boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    current_user_role text;
    target_user_role text;
BEGIN
    -- Get current user role
    SELECT get_user_role_secure(auth.uid()) INTO current_user_role;
    
    -- Only admins can change user status
    IF current_user_role NOT IN ('admin', 'hr_admin') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Insufficient privileges');
    END IF;
    
    -- Cannot change your own status
    IF user_id = auth.uid() THEN
        RETURN jsonb_build_object('success', false, 'error', 'Cannot change your own status');
    END IF;
    
    -- Update user status
    UPDATE public.profiles 
    SET is_active = new_status, updated_at = NOW()
    WHERE id = user_id;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'User not found');
    END IF;
    
    -- Log the action
    PERFORM log_security_event('USER_STATUS_CHANGE', auth.uid(), 
        jsonb_build_object(
            'target_user', user_id,
            'new_status', new_status,
            'timestamp', NOW()
        ));
    
    RETURN jsonb_build_object('success', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.update_user_role_safe(user_id uuid, new_role text, new_role_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    current_user_role text;
BEGIN
    -- Get current user role
    SELECT get_user_role_secure(auth.uid()) INTO current_user_role;
    
    -- Only admins can change roles
    IF current_user_role NOT IN ('admin', 'hr_admin') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Insufficient privileges');
    END IF;
    
    -- Cannot change your own role
    IF user_id = auth.uid() THEN
        RETURN jsonb_build_object('success', false, 'error', 'Cannot change your own role');
    END IF;
    
    -- Validate new role
    IF new_role NOT IN ('admin', 'hr_admin', 'hr_staff', 'user') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Invalid role');
    END IF;
    
    -- Update user role
    UPDATE public.profiles 
    SET role = new_role, role_code = new_role_code, updated_at = NOW()
    WHERE id = user_id;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'User not found');
    END IF;
    
    -- Log the action
    PERFORM log_security_event('ROLE_CHANGE', auth.uid(), 
        jsonb_build_object(
            'target_user', user_id,
            'new_role', new_role,
            'new_role_code', new_role_code,
            'timestamp', NOW()
        ));
    
    RETURN jsonb_build_object('success', true);
END;
$$;