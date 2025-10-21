-- ============================================================================
-- CREATE CANDIDATE_PROFILES TABLE FOR DETAILED CV INFORMATION
-- ============================================================================
-- This migration creates the candidate_profiles table to store detailed information
-- extracted from CVs and parsed by AI.

-- Create candidate_profiles table for detailed CV information
CREATE TABLE IF NOT EXISTS public.candidate_profiles (
    candidate_id UUID PRIMARY KEY REFERENCES public.candidates(id) ON DELETE CASCADE,
    birthday DATE,
    marital_status CHARACTER VARYING,
    nationality CHARACTER VARYING,
    salary_expectation_low NUMERIC,
    salary_expectation_high NUMERIC,
    experience_years INTEGER,
    career_level CHARACTER VARYING,          -- e.g., "Manager", "Senior", "Junior"
    job_type CHARACTER VARYING,              -- e.g., "Full time", "Part time", "Contract"
    preferred_location CHARACTER VARYING,
    preferred_industries TEXT,
    career_objectives TEXT,
    language_skills JSONB,                   -- e.g., {"english": "high-level", "ielts": 5.0}
    certs JSONB,                             -- e.g., ["Chief Accountant", "ACCA (F1-F7)"]
    education JSONB,                         -- List of schools and degrees
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_candidate_id ON public.candidate_profiles(candidate_id);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_career_level ON public.candidate_profiles(career_level);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_job_type ON public.candidate_profiles(job_type);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_experience_years ON public.candidate_profiles(experience_years);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_salary_low ON public.candidate_profiles(salary_expectation_low);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_salary_high ON public.candidate_profiles(salary_expectation_high);

-- Enable RLS on candidate_profiles
ALTER TABLE public.candidate_profiles ENABLE ROW LEVEL SECURITY;

-- Create policies for candidate_profiles (similar to candidates table)
CREATE POLICY "candidate_profiles_view_policy" 
ON public.candidate_profiles FOR SELECT 
USING (
  -- Service role has full access
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR admin has full access
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  
  -- Candidates can see their own profile
  candidate_id IN (SELECT id FROM public.candidates WHERE email = (auth.jwt() ->> 'email')) OR
  
  -- HR staff can see all candidate profiles
  (auth.jwt() ->> 'role') = 'hr_staff'
);

CREATE POLICY "candidate_profiles_insert_policy"
ON public.candidate_profiles FOR INSERT
WITH CHECK (
  -- Service role can insert
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR admin can insert
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  
  -- Candidates can create their own profile
  candidate_id IN (SELECT id FROM public.candidates WHERE email = (auth.jwt() ->> 'email'))
);

CREATE POLICY "candidate_profiles_update_policy"
ON public.candidate_profiles FOR UPDATE
USING (
  -- Service role can update
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR admin can update
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  
  -- Candidates can update their own profile
  candidate_id IN (SELECT id FROM public.candidates WHERE email = (auth.jwt() ->> 'email'))
);

CREATE POLICY "candidate_profiles_delete_policy"
ON public.candidate_profiles FOR DELETE
USING (
  -- Only service role and HR admin can delete
  (auth.jwt() ->> 'role') = 'service_role' OR
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_candidate_profiles_updated_at
BEFORE UPDATE ON public.candidate_profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE public.candidate_profiles IS 'Detailed profile information extracted from candidate CVs';
COMMENT ON COLUMN public.candidate_profiles.candidate_id IS 'Foreign key reference to candidates table';
COMMENT ON COLUMN public.candidate_profiles.birthday IS 'Candidate date of birth';
COMMENT ON COLUMN public.candidate_profiles.marital_status IS 'Marital status (single, married, etc.)';
COMMENT ON COLUMN public.candidate_profiles.nationality IS 'Candidate nationality';
COMMENT ON COLUMN public.candidate_profiles.salary_expectation_low IS 'Minimum salary expectation';
COMMENT ON COLUMN public.candidate_profiles.salary_expectation_high IS 'Maximum salary expectation';
COMMENT ON COLUMN public.candidate_profiles.experience_years IS 'Years of work experience';
COMMENT ON COLUMN public.candidate_profiles.career_level IS 'Career level (entry_level, junior, mid_level, senior, manager, director, executive)';
COMMENT ON COLUMN public.candidate_profiles.job_type IS 'Preferred job type (full_time, part_time, contract, freelance)';
COMMENT ON COLUMN public.candidate_profiles.preferred_location IS 'Preferred work location';
COMMENT ON COLUMN public.candidate_profiles.preferred_industries IS 'Preferred industries to work in';
COMMENT ON COLUMN public.candidate_profiles.career_objectives IS 'Career goals and objectives';
COMMENT ON COLUMN public.candidate_profiles.language_skills IS 'JSON object containing language proficiency levels';
COMMENT ON COLUMN public.candidate_profiles.certs IS 'JSON array of certifications and qualifications';
COMMENT ON COLUMN public.candidate_profiles.education IS 'JSON array of educational background'; 