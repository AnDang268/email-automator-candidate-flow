-- Add Enhanced AI Import columns to candidates table
-- This fixes: Could not find the 'career_level' column of 'candidates' in the schema cache

-- Add Enhanced AI Import specific columns to candidates table
ALTER TABLE public.candidates 
ADD COLUMN IF NOT EXISTS suggested_position TEXT;

ALTER TABLE public.candidates 
ADD COLUMN IF NOT EXISTS career_level TEXT;

ALTER TABLE public.candidates 
ADD COLUMN IF NOT EXISTS department TEXT;

ALTER TABLE public.candidates 
ADD COLUMN IF NOT EXISTS address TEXT;

-- Add additional AI-related metadata columns
ALTER TABLE public.candidates 
ADD COLUMN IF NOT EXISTS ai_confidence_score NUMERIC(3,2);

ALTER TABLE public.candidates 
ADD COLUMN IF NOT EXISTS processing_metadata JSONB;

-- Add comments to document the purpose
COMMENT ON COLUMN public.candidates.suggested_position IS 'AI-suggested job position based on CV analysis';
COMMENT ON COLUMN public.candidates.career_level IS 'AI-determined career level (entry_level, junior, mid_level, senior, manager, director, executive)';
COMMENT ON COLUMN public.candidates.department IS 'AI-suggested department placement based on skills and experience';
COMMENT ON COLUMN public.candidates.address IS 'Candidate address extracted from CV';
COMMENT ON COLUMN public.candidates.ai_confidence_score IS 'AI confidence score for categorization (0.00 to 1.00)';
COMMENT ON COLUMN public.candidates.processing_metadata IS 'Metadata from AI processing (duplicate detection, categorization details)';

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_candidates_suggested_position ON public.candidates(suggested_position);
CREATE INDEX IF NOT EXISTS idx_candidates_career_level ON public.candidates(career_level);
CREATE INDEX IF NOT EXISTS idx_candidates_department ON public.candidates(department);
CREATE INDEX IF NOT EXISTS idx_candidates_ai_confidence ON public.candidates(ai_confidence_score) WHERE ai_confidence_score IS NOT NULL; 