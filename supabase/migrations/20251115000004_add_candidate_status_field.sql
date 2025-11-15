-- ================================================================
-- MIGRATION: Add Status Field to Candidates Table
-- ================================================================
-- Purpose: Add candidate lifecycle status tracking
-- Integrates with: candidate_evaluations, applications, routing_templates
-- Date: 2025-11-14
-- ================================================================
--
-- NOTE: This works alongside routing_templates system:
-- - current_stage: Which interview stage (dynamic from routing template)
-- - status: Overall lifecycle status (this migration)
-- - routing_template_id: Which interview flow the candidate follows
-- ================================================================

-- 1. ADD STATUS FIELD TO CANDIDATES TABLE
-- ==========================================

-- Status enum values:
-- ACTIVE: Candidate is actively being considered (default for new candidates)
-- SCREENING: In CV screening stage
-- INTERVIEWING: In interview process (one or more interview rounds)
-- OFFERED: Job offer made
-- HIRED: Accepted offer and hired
-- REJECTED: Rejected at any stage
-- WITHDRAWN: Candidate withdrew application
-- ON_HOLD: Temporarily paused

ALTER TABLE public.candidates
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'ACTIVE';

-- Add comment
COMMENT ON COLUMN public.candidates.status IS
  'Candidate lifecycle status (separate from current_stage which tracks interview stage from routing template). ACTIVE, SCREENING, INTERVIEWING, OFFERED, HIRED, REJECTED, WITHDRAWN, ON_HOLD';

-- Add status updated timestamp
ALTER TABLE public.candidates
ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMPTZ DEFAULT NOW();

COMMENT ON COLUMN public.candidates.status_updated_at IS
  'Timestamp when status was last changed';

-- Add status change reason
ALTER TABLE public.candidates
ADD COLUMN IF NOT EXISTS status_change_reason TEXT;

COMMENT ON COLUMN public.candidates.status_change_reason IS
  'Reason for status change (from evaluation decision_reason)';


-- 2. CREATE INDEX FOR STATUS QUERIES
-- ====================================

CREATE INDEX IF NOT EXISTS idx_candidates_status
  ON public.candidates(status);

CREATE INDEX IF NOT EXISTS idx_candidates_status_updated
  ON public.candidates(status, status_updated_at DESC);

-- For filtering by status + created date
CREATE INDEX IF NOT EXISTS idx_candidates_status_created
  ON public.candidates(status, created_at DESC);


-- 3. POPULATE EXISTING DATA WITH STATUS
-- =======================================

-- Update status based on existing application status
UPDATE public.candidates c
SET
  status = CASE
    WHEN a.status = 'REJECT' THEN 'REJECTED'
    WHEN a.status = 'ACCEPT' THEN 'OFFERED'
    WHEN a.status = 'INTERVIEW' THEN 'INTERVIEWING'
    WHEN a.status = 'PENDING' THEN 'SCREENING'
    ELSE 'ACTIVE'
  END,
  status_updated_at = a.updated_at
FROM (
  SELECT DISTINCT ON (candidate_id)
    candidate_id,
    status,
    updated_at
  FROM public.applications
  ORDER BY candidate_id, updated_at DESC
) a
WHERE c.id = a.candidate_id
  AND c.status = 'ACTIVE'; -- Only update if still default


-- 4. CREATE TRIGGER TO AUTO-UPDATE STATUS FROM EVALUATIONS
-- ===========================================================

-- Function to update candidate status when evaluation is created
-- Works with routing template system - updates both status and current_stage
CREATE OR REPLACE FUNCTION update_candidate_status_from_evaluation()
RETURNS TRIGGER AS $$
DECLARE
  next_stage_value VARCHAR(50);
  is_final_stage_value BOOLEAN;
BEGIN
  -- Only update status for final evaluations or specific decisions
  IF NEW.is_final = true OR NEW.evaluation_type IN ('accept', 'reject') THEN

    -- For 'accept' or 'forward', find next stage from routing template
    IF NEW.evaluation_type IN ('accept', 'forward') THEN
      -- Get candidate's routing template and find next stage
      SELECT irr.next_stage, irr.is_final_stage
      INTO next_stage_value, is_final_stage_value
      FROM candidates c
      LEFT JOIN interview_routing_rules irr
        ON irr.routing_template_id = c.routing_template_id
        AND irr.stage = NEW.evaluation_stage
      WHERE c.id = NEW.candidate_id
      LIMIT 1;

      -- Update candidate with new stage and status
      UPDATE public.candidates
      SET
        -- Update current_stage to next stage (if found from routing template)
        current_stage = COALESCE(next_stage_value, current_stage),
        current_stage_updated_at = NEW.evaluated_at,

        -- Update lifecycle status
        status = CASE
          WHEN is_final_stage_value = true AND NEW.evaluation_type = 'accept' THEN 'OFFERED'
          WHEN NEW.evaluation_type = 'accept' THEN 'INTERVIEWING'
          WHEN NEW.evaluation_type = 'forward' THEN 'INTERVIEWING'
          ELSE status
        END,
        status_updated_at = NEW.evaluated_at,
        status_change_reason = NEW.decision_reason
      WHERE id = NEW.candidate_id;

    -- For 'reject', update status to REJECTED
    ELSIF NEW.evaluation_type = 'reject' THEN
      UPDATE public.candidates
      SET
        status = 'REJECTED',
        status_updated_at = NEW.evaluated_at,
        status_change_reason = NEW.decision_reason
      WHERE id = NEW.candidate_id;

    -- For 'hold', update status to ON_HOLD
    ELSIF NEW.evaluation_type = 'hold' THEN
      UPDATE public.candidates
      SET
        status = 'ON_HOLD',
        status_updated_at = NEW.evaluated_at,
        status_change_reason = NEW.decision_reason
      WHERE id = NEW.candidate_id;
    END IF;

    RAISE NOTICE 'Updated candidate % status based on evaluation type %',
      NEW.candidate_id,
      NEW.evaluation_type;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_update_candidate_status_from_evaluation
  ON public.candidate_evaluations;

CREATE TRIGGER trigger_update_candidate_status_from_evaluation
  AFTER INSERT OR UPDATE ON public.candidate_evaluations
  FOR EACH ROW
  EXECUTE FUNCTION update_candidate_status_from_evaluation();

COMMENT ON TRIGGER trigger_update_candidate_status_from_evaluation
  ON public.candidate_evaluations IS
  'Auto-update candidate status when evaluation is created/updated';


-- 5. SYNC STATUS WITH APPLICATION STATUS
-- ========================================

-- Function to sync candidate status with application status
CREATE OR REPLACE FUNCTION sync_candidate_status_from_application()
RETURNS TRIGGER AS $$
BEGIN
  -- Update candidate status based on application status
  UPDATE public.candidates
  SET
    status = CASE NEW.status
      WHEN 'REJECT' THEN 'REJECTED'
      WHEN 'ACCEPT' THEN 'OFFERED'
      WHEN 'INTERVIEW' THEN 'INTERVIEWING'
      WHEN 'PENDING' THEN 'SCREENING'
      ELSE status
    END,
    status_updated_at = NEW.updated_at
  WHERE id = NEW.candidate_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers for applications
-- Separate INSERT and UPDATE triggers because INSERT doesn't have OLD

-- Trigger for INSERT
DROP TRIGGER IF EXISTS trigger_sync_candidate_status_from_application_insert
  ON public.applications;

CREATE TRIGGER trigger_sync_candidate_status_from_application_insert
  AFTER INSERT ON public.applications
  FOR EACH ROW
  EXECUTE FUNCTION sync_candidate_status_from_application();

COMMENT ON TRIGGER trigger_sync_candidate_status_from_application_insert
  ON public.applications IS
  'Sync candidate status when new application is created';

-- Trigger for UPDATE
DROP TRIGGER IF EXISTS trigger_sync_candidate_status_from_application_update
  ON public.applications;

CREATE TRIGGER trigger_sync_candidate_status_from_application_update
  AFTER UPDATE OF status ON public.applications
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION sync_candidate_status_from_application();

COMMENT ON TRIGGER trigger_sync_candidate_status_from_application_update
  ON public.applications IS
  'Sync candidate status when application status changes';


-- 6. ADD RLS POLICIES FOR STATUS FIELD
-- ======================================

-- Users can read candidate status
-- (No new policy needed - existing SELECT policies cover this)

-- Users can update candidate status manually
-- Drop policy if exists, then create
DROP POLICY IF EXISTS candidates_update_status_policy ON public.candidates;

CREATE POLICY candidates_update_status_policy
  ON public.candidates
  FOR UPDATE
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);


-- 7. CREATE VIEW FOR CANDIDATE STATUS SUMMARY
-- =============================================

CREATE OR REPLACE VIEW candidate_status_summary AS
SELECT
  status,
  COUNT(*) as total_candidates,
  COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days') as last_30_days,
  COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days') as last_7_days,
  MAX(status_updated_at) as latest_status_change
FROM public.candidates
GROUP BY status
ORDER BY total_candidates DESC;

COMMENT ON VIEW candidate_status_summary IS
  'Summary statistics of candidates by status';


-- 8. MIGRATION VERIFICATION
-- ===========================

DO $$
DECLARE
  total_candidates INTEGER;
  candidates_with_status INTEGER;
  rec RECORD;
BEGIN
  -- Count total candidates
  SELECT COUNT(*) INTO total_candidates FROM public.candidates;

  -- Count candidates with non-null status
  SELECT COUNT(*) INTO candidates_with_status
  FROM public.candidates
  WHERE status IS NOT NULL;

  RAISE NOTICE '✅ Candidate status migration completed';
  RAISE NOTICE '📊 Total candidates: %', total_candidates;
  RAISE NOTICE '📊 Candidates with status: %', candidates_with_status;
  RAISE NOTICE '🔧 Created 3 indexes for status queries';
  RAISE NOTICE '⚡ Created 2 triggers for auto-update';
  RAISE NOTICE '📈 Created candidate_status_summary view';

  -- Show status distribution
  RAISE NOTICE '📊 Status distribution:';
  FOR rec IN
    SELECT status, COUNT(*) as count
    FROM public.candidates
    GROUP BY status
    ORDER BY count DESC
  LOOP
    RAISE NOTICE '   % - % candidates', rec.status, rec.count;
  END LOOP;
END $$;


-- 9. GRANT PERMISSIONS
-- =====================

-- Grant access to view
GRANT SELECT ON candidate_status_summary TO authenticated;
GRANT SELECT ON candidate_status_summary TO anon;
