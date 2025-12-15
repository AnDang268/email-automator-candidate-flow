-- Migration: Link candidates to employee profiles
-- Purpose: Track hiring history - which candidates became employees
-- Date: 2025-12-15

-- Add columns to profiles table to link with candidates
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS candidate_id UUID REFERENCES candidates(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS hired_date DATE,
  ADD COLUMN IF NOT EXISTS hired_position TEXT,
  ADD COLUMN IF NOT EXISTS interview_notes TEXT;

-- Add index for lookups
CREATE INDEX IF NOT EXISTS idx_profiles_candidate_id ON public.profiles(candidate_id);

-- Add column to candidates to track employee conversion
ALTER TABLE public.candidates
  ADD COLUMN IF NOT EXISTS converted_to_employee BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS employee_profile_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS hired_at TIMESTAMP WITH TIME ZONE;

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_candidates_converted ON public.candidates(converted_to_employee) WHERE converted_to_employee = true;
CREATE INDEX IF NOT EXISTS idx_candidates_employee_profile_id ON public.candidates(employee_profile_id);

-- Comments
COMMENT ON COLUMN public.profiles.candidate_id IS 'Reference to original candidate record if hired from recruitment process';
COMMENT ON COLUMN public.profiles.hired_date IS 'Date when candidate was officially hired';
COMMENT ON COLUMN public.profiles.hired_position IS 'Position they were hired for';
COMMENT ON COLUMN public.profiles.interview_notes IS 'Summary of interview process and decision';

COMMENT ON COLUMN public.candidates.converted_to_employee IS 'Flag indicating if candidate was hired and converted to employee';
COMMENT ON COLUMN public.candidates.employee_profile_id IS 'Reference to employee profile if hired';
COMMENT ON COLUMN public.candidates.hired_at IS 'Timestamp when candidate was converted to employee';
