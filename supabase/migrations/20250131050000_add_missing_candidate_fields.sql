-- Add missing fields to candidates table
-- These fields are used in the EditCandidateDialog form but are missing from the database schema

-- Add linkedin_url field
ALTER TABLE public.candidates 
ADD COLUMN IF NOT EXISTS linkedin_url TEXT;

-- Add source field to track where the candidate came from
ALTER TABLE public.candidates 
ADD COLUMN IF NOT EXISTS source TEXT;

-- Add gender field
ALTER TABLE public.candidates 
ADD COLUMN IF NOT EXISTS gender TEXT;

-- Add comments to document the purpose of these fields
COMMENT ON COLUMN public.candidates.linkedin_url IS 'LinkedIn profile URL of the candidate';
COMMENT ON COLUMN public.candidates.source IS 'Source of the candidate application (e.g., WEBSITE, REFERRAL, LINKEDIN)';
COMMENT ON COLUMN public.candidates.gender IS 'Gender of the candidate';

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_candidates_source ON public.candidates(source);
CREATE INDEX IF NOT EXISTS idx_candidates_gender ON public.candidates(gender); 