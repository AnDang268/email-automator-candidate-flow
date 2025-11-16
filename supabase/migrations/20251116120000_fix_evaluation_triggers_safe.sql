/**
 * 🔧 Fix trigger functions to handle missing dependencies gracefully
 *
 * This migration fixes the trigger functions that may cause 400 errors
 * when the required tables/columns don't exist.
 */

-- Drop existing triggers first
DROP TRIGGER IF EXISTS trigger_auto_complete_interview ON candidate_evaluations;
DROP TRIGGER IF EXISTS trigger_update_candidate_status_from_evaluation ON candidate_evaluations;
DROP TRIGGER IF EXISTS trigger_update_candidate_evaluations_updated_at ON candidate_evaluations;

-- 1. Simple updated_at trigger (should always work)
CREATE OR REPLACE FUNCTION update_candidate_evaluations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_candidate_evaluations_updated_at
  BEFORE UPDATE ON candidate_evaluations
  FOR EACH ROW
  EXECUTE FUNCTION update_candidate_evaluations_updated_at();

-- 2. Auto-complete interview (with safe checks)
CREATE OR REPLACE FUNCTION auto_complete_interview_from_evaluation()
RETURNS TRIGGER AS $$
DECLARE
  schedule_id_value UUID;
  interview_schedules_exists BOOLEAN;
BEGIN
  -- Check if interview_schedules table exists
  SELECT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'interview_schedules'
  ) INTO interview_schedules_exists;

  IF NOT interview_schedules_exists THEN
    RAISE NOTICE 'interview_schedules table not found, skipping auto-complete';
    RETURN NEW;
  END IF;

  -- Try to find matching interview schedule
  BEGIN
    SELECT id INTO schedule_id_value
    FROM interview_schedules
    WHERE candidate_id = NEW.candidate_id
      AND interview_stage = NEW.evaluation_stage
      AND completed_at IS NULL
    ORDER BY interview_date DESC
    LIMIT 1;

    -- If found, mark as completed
    IF schedule_id_value IS NOT NULL THEN
      UPDATE interview_schedules
      SET completed_at = NOW(),
          evaluation_id = NEW.id
      WHERE id = schedule_id_value;

      RAISE NOTICE 'Auto-completed interview schedule % for evaluation %',
        schedule_id_value, NEW.id;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Error in auto_complete_interview: %', SQLERRM;
  END;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_auto_complete_interview
  AFTER INSERT ON candidate_evaluations
  FOR EACH ROW
  EXECUTE FUNCTION auto_complete_interview_from_evaluation();

-- 3. Update candidate status (with safe checks)
CREATE OR REPLACE FUNCTION update_candidate_status_from_evaluation()
RETURNS TRIGGER AS $$
DECLARE
  next_stage_value VARCHAR(50);
  is_final_stage_value BOOLEAN;
  has_status_column BOOLEAN;
  has_routing_column BOOLEAN;
BEGIN
  -- Check if candidates table has required columns
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'candidates'
      AND column_name = 'status'
  ) INTO has_status_column;

  IF NOT has_status_column THEN
    RAISE NOTICE 'candidates.status column not found, skipping status update';
    RETURN NEW;
  END IF;

  -- Check if routing_template_id column exists
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'candidates'
      AND column_name = 'routing_template_id'
  ) INTO has_routing_column;

  -- Only update status for final evaluations or specific decisions
  IF NEW.is_final = true OR NEW.evaluation_type IN ('accept', 'reject', 'hold') THEN
    BEGIN
      -- For 'accept' or 'forward', find next stage from routing template
      IF NEW.evaluation_type IN ('accept', 'forward') THEN

        -- Try to get next stage from routing template
        IF has_routing_column THEN
          BEGIN
            SELECT irr.next_stage, irr.is_final_stage
            INTO next_stage_value, is_final_stage_value
            FROM candidates c
            LEFT JOIN interview_routing_rules irr
              ON irr.routing_template_id = c.routing_template_id
              AND irr.stage = NEW.evaluation_stage
            WHERE c.id = NEW.candidate_id
            LIMIT 1;
          EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Could not get routing info: %', SQLERRM;
            next_stage_value := NULL;
            is_final_stage_value := FALSE;
          END;
        END IF;

        -- Update candidate with new stage and status
        UPDATE public.candidates
        SET
          status = CASE
            WHEN is_final_stage_value = true AND NEW.evaluation_type = 'accept' THEN 'OFFERED'
            WHEN NEW.evaluation_type = 'accept' THEN 'INTERVIEWING'
            WHEN NEW.evaluation_type = 'forward' THEN 'INTERVIEWING'
            ELSE status
          END,
          status_updated_at = NEW.evaluated_at
        WHERE id = NEW.candidate_id;

      -- For 'reject', update status to REJECTED
      ELSIF NEW.evaluation_type = 'reject' THEN
        UPDATE public.candidates
        SET
          status = 'REJECTED',
          status_updated_at = NEW.evaluated_at
        WHERE id = NEW.candidate_id;

      -- For 'hold', update status to ON_HOLD
      ELSIF NEW.evaluation_type = 'hold' THEN
        UPDATE public.candidates
        SET
          status = 'ON_HOLD',
          status_updated_at = NEW.evaluated_at
        WHERE id = NEW.candidate_id;
      END IF;

      RAISE NOTICE 'Updated candidate % status based on evaluation type %',
        NEW.candidate_id,
        NEW.evaluation_type;

    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Error updating candidate status: %', SQLERRM;
    END;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_update_candidate_status_from_evaluation
  AFTER INSERT OR UPDATE ON public.candidate_evaluations
  FOR EACH ROW
  EXECUTE FUNCTION update_candidate_status_from_evaluation();

-- Comments
COMMENT ON FUNCTION update_candidate_evaluations_updated_at IS 'Auto-update updated_at timestamp';
COMMENT ON FUNCTION auto_complete_interview_from_evaluation IS 'Auto-mark interview as completed when evaluation is created (safe version)';
COMMENT ON FUNCTION update_candidate_status_from_evaluation IS 'Auto-update candidate status based on evaluation (safe version with error handling)';
