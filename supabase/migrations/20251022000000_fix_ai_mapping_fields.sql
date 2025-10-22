-- ============================================================================
-- FIX AI MAPPING FIELDS - Add missing columns for ai_mapping_config
-- ============================================================================
-- Date: 2025-10-22
-- Purpose: Add missing database columns referenced in ai_mapping_config
-- Related: dynamicFieldMapper.ts, ai_mapping_config table
-- ============================================================================

-- ============================================================================
-- 1. ADD MISSING COLUMNS TO CANDIDATES TABLE
-- ============================================================================

-- Add date_of_birth (Priority 4 in ai_mapping_config)
ALTER TABLE public.candidates
ADD COLUMN IF NOT EXISTS date_of_birth DATE;

COMMENT ON COLUMN public.candidates.date_of_birth IS 'Candidate date of birth (extracted from CV)';

CREATE INDEX IF NOT EXISTS idx_candidates_date_of_birth
ON public.candidates(date_of_birth)
WHERE date_of_birth IS NOT NULL;

-- ============================================================================
-- 2. ADD MISSING COLUMNS TO CANDIDATE_PROFILES TABLE
-- ============================================================================

-- Add education_level (Priority 10)
ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS education_level TEXT;

COMMENT ON COLUMN public.candidate_profiles.education_level IS 'Highest education level (high_school, associate, bachelor, master, doctorate)';

-- Add major (Priority 11)
ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS major TEXT;

COMMENT ON COLUMN public.candidate_profiles.major IS 'Field of study or major subject';

-- Add portfolio_url (Priority 18)
ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS portfolio_url TEXT;

COMMENT ON COLUMN public.candidate_profiles.portfolio_url IS 'Personal portfolio or website URL';

-- Add notes (Priority 20)
ALTER TABLE public.candidate_profiles
ADD COLUMN IF NOT EXISTS notes TEXT;

COMMENT ON COLUMN public.candidate_profiles.notes IS 'Additional notes or comments about the candidate';

-- ============================================================================
-- 3. CREATE INDEXES FOR NEW FIELDS
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_candidate_profiles_education_level
ON public.candidate_profiles(education_level);

CREATE INDEX IF NOT EXISTS idx_candidate_profiles_major
ON public.candidate_profiles(major);

-- ============================================================================
-- 4. GRANT PERMISSIONS
-- ============================================================================

-- Ensure authenticated users can access these columns
GRANT SELECT, INSERT, UPDATE ON public.candidates TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.candidate_profiles TO authenticated;

-- ============================================================================
-- 5. VALIDATION CONSTRAINTS
-- ============================================================================

-- Add check constraint for education_level
ALTER TABLE public.candidate_profiles
DROP CONSTRAINT IF EXISTS check_education_level;

ALTER TABLE public.candidate_profiles
ADD CONSTRAINT check_education_level
CHECK (
  education_level IS NULL OR
  education_level IN (
    'high_school',
    'vocational',
    'associate',
    'bachelor',
    'master',
    'doctorate',
    -- Vietnamese equivalents
    'thpt',
    'trung_cap',
    'cao_dang',
    'dai_hoc',
    'thac_si',
    'tien_si'
  )
);

-- ============================================================================
-- 6. UPDATE STATISTICS
-- ============================================================================

-- Analyze tables for query optimization
ANALYZE public.candidates;
ANALYZE public.candidate_profiles;

-- ============================================================================
-- COMPLETED: Missing columns added
-- ============================================================================
-- Next steps:
-- 1. Update ai_mapping_config to use correct field names
-- 2. Update DynamicFieldMapper to handle field aliases
-- ============================================================================
