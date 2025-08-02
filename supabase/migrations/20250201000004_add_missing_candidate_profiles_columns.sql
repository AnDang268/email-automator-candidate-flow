-- Add missing columns to candidate_profiles table
-- This fixes: Could not find the 'availability_date' column of 'candidate_profiles' in the schema cache

-- Add missing columns that ImportExportService is trying to insert
ALTER TABLE public.candidate_profiles 
ADD COLUMN IF NOT EXISTS skills TEXT;

ALTER TABLE public.candidate_profiles 
ADD COLUMN IF NOT EXISTS cv_summary TEXT;

ALTER TABLE public.candidate_profiles 
ADD COLUMN IF NOT EXISTS current_position TEXT;

ALTER TABLE public.candidate_profiles 
ADD COLUMN IF NOT EXISTS current_company TEXT;

ALTER TABLE public.candidate_profiles 
ADD COLUMN IF NOT EXISTS availability_date DATE;

-- Add additional useful columns for CV processing
ALTER TABLE public.candidate_profiles 
ADD COLUMN IF NOT EXISTS work_history JSONB;

ALTER TABLE public.candidate_profiles 
ADD COLUMN IF NOT EXISTS technical_skills JSONB;

ALTER TABLE public.candidate_profiles 
ADD COLUMN IF NOT EXISTS soft_skills JSONB;

ALTER TABLE public.candidate_profiles 
ADD COLUMN IF NOT EXISTS achievements TEXT;

ALTER TABLE public.candidate_profiles 
ADD COLUMN IF NOT EXISTS professional_references JSONB;

-- Add comments to document the purpose
COMMENT ON COLUMN public.candidate_profiles.skills IS 'General skills overview (text format)';
COMMENT ON COLUMN public.candidate_profiles.cv_summary IS 'Summary extracted from CV (up to 2000 chars)';
COMMENT ON COLUMN public.candidate_profiles.current_position IS 'Current job position/title';
COMMENT ON COLUMN public.candidate_profiles.current_company IS 'Current employer company name';
COMMENT ON COLUMN public.candidate_profiles.availability_date IS 'Date when candidate is available to start';
COMMENT ON COLUMN public.candidate_profiles.work_history IS 'JSON array of work experience history';
COMMENT ON COLUMN public.candidate_profiles.technical_skills IS 'JSON object of technical skills with proficiency levels';
COMMENT ON COLUMN public.candidate_profiles.soft_skills IS 'JSON object of soft skills and competencies';
COMMENT ON COLUMN public.candidate_profiles.achievements IS 'Notable achievements and accomplishments';
COMMENT ON COLUMN public.candidate_profiles.professional_references IS 'JSON array of professional references';

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_current_position ON public.candidate_profiles(current_position);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_current_company ON public.candidate_profiles(current_company);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_availability_date ON public.candidate_profiles(availability_date); 