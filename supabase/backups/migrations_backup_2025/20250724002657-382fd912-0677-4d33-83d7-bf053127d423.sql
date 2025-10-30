-- Ensure admin has full permissions across all tables
-- Update admin profile to ensure full access
UPDATE public.profiles 
SET role = 'admin', is_active = true, full_name = 'System Admin'
WHERE email = 'andang0376435133@gmail.com';

-- Create function to check if user is system admin
CREATE OR REPLACE FUNCTION public.is_system_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (auth.jwt() ->> 'email') = 'andang0376435133@gmail.com';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Update RLS policies to give system admin full access
-- For profiles table
DROP POLICY IF EXISTS "System admin full access" ON public.profiles;
CREATE POLICY "System admin full access" 
ON public.profiles FOR ALL
USING (public.is_system_admin());

-- For candidates table  
DROP POLICY IF EXISTS "System admin candidates access" ON public.candidates;
CREATE POLICY "System admin candidates access"
ON public.candidates FOR ALL
USING (public.is_system_admin());

-- For applications table
DROP POLICY IF EXISTS "System admin applications access" ON public.applications;
CREATE POLICY "System admin applications access"
ON public.applications FOR ALL
USING (public.is_system_admin());

-- For candidate_profiles table
DROP POLICY IF EXISTS "System admin candidate_profiles access" ON public.candidate_profiles;
CREATE POLICY "System admin candidate_profiles access"
ON public.candidate_profiles FOR ALL
USING (public.is_system_admin());

-- For email_logs table
DROP POLICY IF EXISTS "System admin email_logs access" ON public.email_logs;
CREATE POLICY "System admin email_logs access"
ON public.email_logs FOR ALL
USING (public.is_system_admin());

-- For email_templates table
DROP POLICY IF EXISTS "System admin email_templates access" ON public.email_templates;
CREATE POLICY "System admin email_templates access"
ON public.email_templates FOR ALL
USING (public.is_system_admin());

-- For hr_actions table
DROP POLICY IF EXISTS "System admin hr_actions access" ON public.hr_actions;
CREATE POLICY "System admin hr_actions access"
ON public.hr_actions FOR ALL
USING (public.is_system_admin());

-- For webhook_queue table
DROP POLICY IF EXISTS "System admin webhook_queue access" ON public.webhook_queue;
CREATE POLICY "System admin webhook_queue access"
ON public.webhook_queue FOR ALL
USING (public.is_system_admin());

-- For all reference tables (departments, interviewers, etc.)
DROP POLICY IF EXISTS "System admin departments access" ON public.departments;
CREATE POLICY "System admin departments access"
ON public.departments FOR ALL
USING (public.is_system_admin());

DROP POLICY IF EXISTS "System admin interviewers access" ON public.interviewers;
CREATE POLICY "System admin interviewers access"
ON public.interviewers FOR ALL
USING (public.is_system_admin());

DROP POLICY IF EXISTS "System admin gender_options access" ON public.gender_options;
CREATE POLICY "System admin gender_options access"
ON public.gender_options FOR ALL
USING (public.is_system_admin());

DROP POLICY IF EXISTS "System admin candidate_sources access" ON public.candidate_sources;
CREATE POLICY "System admin candidate_sources access"
ON public.candidate_sources FOR ALL
USING (public.is_system_admin());

DROP POLICY IF EXISTS "System admin application_status_options access" ON public.application_status_options;
CREATE POLICY "System admin application_status_options access"
ON public.application_status_options FOR ALL
USING (public.is_system_admin());

DROP POLICY IF EXISTS "System admin hr_action_types access" ON public.hr_action_types;
CREATE POLICY "System admin hr_action_types access"
ON public.hr_action_types FOR ALL
USING (public.is_system_admin());