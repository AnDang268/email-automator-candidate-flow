-- Enable RLS policies for authenticated users on all main tables
-- This migration fixes the security issues where frontend cannot load data

-- Enable RLS policies for candidates table
CREATE POLICY "Enable all operations for authenticated users on candidates"
ON public.candidates FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Enable RLS policies for applications table  
CREATE POLICY "Enable all operations for authenticated users on applications"
ON public.applications FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Enable RLS policies for email_logs table
CREATE POLICY "Enable all operations for authenticated users on email_logs"
ON public.email_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Enable RLS policies for email_templates table
CREATE POLICY "Enable all operations for authenticated users on email_templates"
ON public.email_templates FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Enable RLS policies for supporting tables
CREATE POLICY "Enable all operations for authenticated users on application_status_options"
ON public.application_status_options FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Add policy for gender_options if it exists
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'gender_options') THEN
        EXECUTE 'CREATE POLICY "Enable all operations for authenticated users on gender_options"
                 ON public.gender_options FOR ALL TO authenticated USING (true) WITH CHECK (true)';
    END IF;
END $$;