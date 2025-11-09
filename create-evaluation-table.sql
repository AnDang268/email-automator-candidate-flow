-- ============================================================================
-- AUTO-RUN MIGRATION: Candidate Evaluations Table
-- ============================================================================
--
-- Run this entire file in Supabase SQL Editor to create evaluation system
--
-- URL: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql
--
-- ============================================================================

-- Step 1: Check if table already exists
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM pg_tables
    WHERE schemaname = 'public'
    AND tablename = 'candidate_evaluations'
  ) THEN
    RAISE NOTICE '✅ Table candidate_evaluations already exists - skipping creation';
  ELSE
    RAISE NOTICE '⚠️  Table candidate_evaluations does NOT exist - creating now...';
  END IF;
END $$;

-- Step 2: Create table (with IF NOT EXISTS for safety)
CREATE TABLE IF NOT EXISTS candidate_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  application_id UUID REFERENCES applications(id) ON DELETE CASCADE,

  -- Evaluation context
  evaluation_stage TEXT NOT NULL CHECK (evaluation_stage IN (
    'screening',      -- Initial CV review
    'interview_r1',   -- First interview round
    'interview_r2',   -- Second interview round (technical/manager)
    'final_decision'  -- Final hiring decision
  )),
  evaluation_type TEXT NOT NULL CHECK (evaluation_type IN (
    'accept',   -- Move to next stage
    'reject',   -- Reject candidate
    'hold',     -- Put on hold for later
    'forward'   -- Forward to next interviewer
  )),

  -- Ratings (1-5 scale)
  overall_rating INTEGER CHECK (overall_rating >= 1 AND overall_rating <= 5),
  technical_rating INTEGER CHECK (technical_rating >= 1 AND technical_rating <= 5),
  cultural_fit_rating INTEGER CHECK (cultural_fit_rating >= 1 AND cultural_fit_rating <= 5),
  communication_rating INTEGER CHECK (communication_rating >= 1 AND communication_rating <= 5),

  -- Detailed feedback
  strengths TEXT[], -- Array of strength tags
  weaknesses TEXT[], -- Array of weakness tags
  notes TEXT, -- Detailed notes from evaluator
  decision_reason TEXT, -- Why this decision was made

  -- Salary and offer details (for final decisions)
  salary_offered INTEGER,
  offer_details JSONB,

  -- Evaluator information
  evaluator_id UUID REFERENCES auth.users(id),
  evaluator_name TEXT,
  evaluator_role TEXT CHECK (evaluator_role IN ('hr', 'interviewer', 'manager', 'director')),
  evaluator_department TEXT, -- For analytics: which department/team

  -- Metadata
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  can_reconsider BOOLEAN DEFAULT false, -- Can this candidate be reconsidered later?
  is_final BOOLEAN DEFAULT false, -- Is this the final decision?

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Step 3: Create indexes
CREATE INDEX IF NOT EXISTS idx_evaluations_candidate ON candidate_evaluations(candidate_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_application ON candidate_evaluations(application_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_stage ON candidate_evaluations(evaluation_stage);
CREATE INDEX IF NOT EXISTS idx_evaluations_type ON candidate_evaluations(evaluation_type);
CREATE INDEX IF NOT EXISTS idx_evaluations_evaluator ON candidate_evaluations(evaluator_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_date ON candidate_evaluations(evaluated_at DESC);
CREATE INDEX IF NOT EXISTS idx_evaluations_final ON candidate_evaluations(is_final) WHERE is_final = true;
CREATE INDEX IF NOT EXISTS idx_evaluations_candidate_stage ON candidate_evaluations(candidate_id, evaluation_stage);
CREATE INDEX IF NOT EXISTS idx_evaluations_stage_rating ON candidate_evaluations(evaluation_stage, overall_rating);

-- Step 4: Enable RLS
ALTER TABLE candidate_evaluations ENABLE ROW LEVEL SECURITY;

-- Step 5: Create RLS Policies
DO $$
BEGIN
  -- Drop existing policies if they exist
  DROP POLICY IF EXISTS "Users can view all evaluations" ON candidate_evaluations;
  DROP POLICY IF EXISTS "Users can create evaluations" ON candidate_evaluations;
  DROP POLICY IF EXISTS "Users can update own recent evaluations" ON candidate_evaluations;
END $$;

-- Policy: View all evaluations
CREATE POLICY "Users can view all evaluations"
  ON candidate_evaluations
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Create evaluations
CREATE POLICY "Users can create evaluations"
  ON candidate_evaluations
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = evaluator_id);

-- Policy: Update own recent evaluations (within 24h, not final)
CREATE POLICY "Users can update own recent evaluations"
  ON candidate_evaluations
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = evaluator_id
    AND evaluated_at > NOW() - INTERVAL '24 hours'
    AND is_final = false
  )
  WITH CHECK (
    auth.uid() = evaluator_id
  );

-- Step 6: Create trigger function
CREATE OR REPLACE FUNCTION update_candidate_evaluations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 7: Create trigger
DROP TRIGGER IF EXISTS trigger_update_candidate_evaluations_updated_at ON candidate_evaluations;
CREATE TRIGGER trigger_update_candidate_evaluations_updated_at
  BEFORE UPDATE ON candidate_evaluations
  FOR EACH ROW
  EXECUTE FUNCTION update_candidate_evaluations_updated_at();

-- Step 8: Verify success
DO $$
DECLARE
  table_exists BOOLEAN;
  policy_count INTEGER;
  index_count INTEGER;
BEGIN
  -- Check table
  SELECT EXISTS (
    SELECT FROM pg_tables
    WHERE schemaname = 'public'
    AND tablename = 'candidate_evaluations'
  ) INTO table_exists;

  -- Check policies
  SELECT COUNT(*)
  FROM pg_policies
  WHERE tablename = 'candidate_evaluations'
  INTO policy_count;

  -- Check indexes
  SELECT COUNT(*)
  FROM pg_indexes
  WHERE tablename = 'candidate_evaluations'
  INTO index_count;

  -- Report
  RAISE NOTICE '';
  RAISE NOTICE '====================================';
  RAISE NOTICE '✅ MIGRATION COMPLETE!';
  RAISE NOTICE '====================================';
  RAISE NOTICE 'Table exists: %', table_exists;
  RAISE NOTICE 'RLS policies: %', policy_count;
  RAISE NOTICE 'Indexes: %', index_count;
  RAISE NOTICE '';

  IF NOT table_exists THEN
    RAISE EXCEPTION 'Migration failed: Table was not created';
  END IF;

  IF policy_count < 3 THEN
    RAISE WARNING 'Expected 3 policies, found %', policy_count;
  END IF;

  RAISE NOTICE '🎉 Evaluation system is ready to use!';
  RAISE NOTICE '';
END $$;
