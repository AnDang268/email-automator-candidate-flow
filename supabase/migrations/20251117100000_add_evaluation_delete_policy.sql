-- Migration: Add DELETE policy for candidate_evaluations table
-- Purpose: Allow authenticated users to delete evaluations for batch deletion feature

-- Add DELETE policy for authenticated users
CREATE POLICY "Authenticated users can delete evaluations"
ON candidate_evaluations
FOR DELETE
TO authenticated
USING (true);

-- Add index for better deletion performance
CREATE INDEX IF NOT EXISTS idx_candidate_evaluations_candidate_id_evaluated_at
ON candidate_evaluations(candidate_id, evaluated_at DESC);

COMMENT ON POLICY "Authenticated users can delete evaluations" ON candidate_evaluations IS
'Allows batch deletion of evaluation records. Important for data cleanup and correction.';
