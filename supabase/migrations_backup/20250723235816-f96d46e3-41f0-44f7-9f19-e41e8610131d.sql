-- Add address field to candidates table
ALTER TABLE public.candidates 
ADD COLUMN address text;

-- Create candidate_profiles table for detailed CV information
CREATE TABLE public.candidate_profiles (
  candidate_id uuid PRIMARY KEY REFERENCES public.candidates(id) ON DELETE CASCADE,
  birthday date,
  marital_status character varying,
  nationality character varying,
  salary_expectation_low numeric,
  salary_expectation_high numeric,
  experience_years integer,
  career_level character varying,          -- e.g., "Manager"
  job_type character varying,              -- e.g., "Full time"
  preferred_location character varying,
  preferred_industries text,
  career_objectives text,
  language_skills jsonb,                  -- e.g., {"english": "high-level", "ielts": 5.0}
  certs jsonb,                            -- e.g., Chief Accountant, ACCA (F1-F7),...
  education jsonb,                        -- List of schools and degrees
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on candidate_profiles
ALTER TABLE public.candidate_profiles ENABLE ROW LEVEL SECURITY;

-- Create policies for candidate_profiles (similar to candidates table)
CREATE POLICY "candidate_profiles_view_policy" 
ON candidate_profiles FOR SELECT 
USING (
  -- Service role has full access
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR admin has full access
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  
  -- Candidates can see their own profile
  candidate_id IN (SELECT id FROM candidates WHERE email = (auth.jwt() ->> 'email')) OR
  
  -- HR staff can see all candidate profiles
  (auth.jwt() ->> 'role') = 'hr_staff'
);

CREATE POLICY "candidate_profiles_insert_policy"
ON candidate_profiles FOR INSERT
WITH CHECK (
  -- Service role can insert
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR admin can insert
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  
  -- Candidates can create their own profile
  candidate_id IN (SELECT id FROM candidates WHERE email = (auth.jwt() ->> 'email'))
);

CREATE POLICY "candidate_profiles_update_policy"
ON candidate_profiles FOR UPDATE
USING (
  -- Service role can update
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR admin can update
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  
  -- Candidates can update their own profile
  candidate_id IN (SELECT id FROM candidates WHERE email = (auth.jwt() ->> 'email'))
);

CREATE POLICY "candidate_profiles_delete_policy"
ON candidate_profiles FOR DELETE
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