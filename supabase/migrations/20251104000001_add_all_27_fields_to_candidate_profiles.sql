-- Migration: Add all 27 fields from 33 AI prompts to candidate_profiles table
-- Date: 2025-11-04
-- Purpose: Align candidate_profiles schema with DynamicFieldMapper output

-- Background:
-- - We have 33 AI prompts (6 for candidates + 27 for candidate_profiles)
-- - DynamicFieldMapper returns these 27 fields
-- - But database schema was missing them
-- - This caused INSERT to fail with 400 error

-- Add core identity fields (duplicate with candidates table for ease of query)
ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS full_name TEXT;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS email TEXT;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS phone TEXT;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS date_of_birth DATE;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS gender TEXT;

-- Add location fields
ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS address TEXT;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS city TEXT;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS district TEXT;

-- Add social/portfolio links
ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS linkedin_url TEXT;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS facebook_url TEXT;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS portfolio_url TEXT;

-- Add work experience summary
ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS years_of_experience INTEGER;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS career_objective TEXT;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS work_experience TEXT;

-- Add detailed career sections
ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS languages TEXT;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS certifications TEXT;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS projects TEXT;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS awards TEXT;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS hobbies TEXT;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS "references" TEXT;

ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Add raw_text for AI re-extraction
ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS raw_text TEXT;

-- Add comments
COMMENT ON COLUMN public.candidate_profiles.full_name IS 'Duplicate of candidates.full_name for ease of query';
COMMENT ON COLUMN public.candidate_profiles.email IS 'Duplicate of candidates.email for ease of query';
COMMENT ON COLUMN public.candidate_profiles.phone IS 'Duplicate of candidates.phone for ease of query';
COMMENT ON COLUMN public.candidate_profiles.date_of_birth IS 'Date of birth from CV';
COMMENT ON COLUMN public.candidate_profiles.gender IS 'Gender identity';
COMMENT ON COLUMN public.candidate_profiles.address IS 'Full address from CV';
COMMENT ON COLUMN public.candidate_profiles.city IS 'City/Province';
COMMENT ON COLUMN public.candidate_profiles.district IS 'District/Ward';
COMMENT ON COLUMN public.candidate_profiles.linkedin_url IS 'LinkedIn profile URL';
COMMENT ON COLUMN public.candidate_profiles.facebook_url IS 'Facebook profile URL';
COMMENT ON COLUMN public.candidate_profiles.portfolio_url IS 'Portfolio/personal website URL';
COMMENT ON COLUMN public.candidate_profiles.years_of_experience IS 'Total years of work experience';
COMMENT ON COLUMN public.candidate_profiles.career_objective IS 'Career goals and objectives from CV';
COMMENT ON COLUMN public.candidate_profiles.work_experience IS 'Full work experience section from CV';
COMMENT ON COLUMN public.candidate_profiles.languages IS 'Language skills and proficiency';
COMMENT ON COLUMN public.candidate_profiles.certifications IS 'Professional certifications';
COMMENT ON COLUMN public.candidate_profiles.projects IS 'Notable projects';
COMMENT ON COLUMN public.candidate_profiles.awards IS 'Awards and recognitions';
COMMENT ON COLUMN public.candidate_profiles.hobbies IS 'Hobbies and interests';
COMMENT ON COLUMN public.candidate_profiles."references" IS 'Professional references';
COMMENT ON COLUMN public.candidate_profiles.notes IS 'Additional notes or miscellaneous info';
COMMENT ON COLUMN public.candidate_profiles.raw_text IS 'Full raw text extracted from CV PDF for AI re-extraction';

-- Create indexes for commonly searched fields
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_full_name ON public.candidate_profiles(full_name);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_email ON public.candidate_profiles(email);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_phone ON public.candidate_profiles(phone);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_city ON public.candidate_profiles(city);

-- Update RLS policies if needed (inherit from existing policies)
-- No changes needed - RLS already configured on this table
