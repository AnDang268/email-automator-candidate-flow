-- ================================================================================
-- MIGRATION: Create Interview Schedules System
-- Date: 2025-11-10
-- Description: Creates tables and functions for multi-round interview scheduling
-- ================================================================================

-- 1. Create interview_schedules table
-- ============================================================================

CREATE TABLE IF NOT EXISTS interview_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Links to other tables
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  application_id UUID REFERENCES applications(id) ON DELETE SET NULL,
  evaluation_id UUID REFERENCES candidate_evaluations(id) ON DELETE SET NULL,

  -- Interview details
  interview_round VARCHAR(20) NOT NULL CHECK (interview_round IN ('interview_r1', 'interview_r2')),
  scheduled_date DATE NOT NULL,
  scheduled_time TIME NOT NULL,
  duration_minutes INTEGER DEFAULT 60 CHECK (duration_minutes > 0 AND duration_minutes <= 480),

  -- Location
  location_type VARCHAR(20) NOT NULL DEFAULT 'office'
    CHECK (location_type IN ('office', 'google_meet', 'zoom', 'microsoft_teams', 'other')),
  location VARCHAR(255) NOT NULL,
  meeting_link TEXT,

  -- Interviewer assignment
  interviewer_id UUID REFERENCES company_contacts(id) ON DELETE SET NULL,
  interviewer_name VARCHAR(255) NOT NULL,
  interviewer_email VARCHAR(255) NOT NULL,
  interviewer_phone VARCHAR(20),
  interviewer_role VARCHAR(50),

  -- Status tracking
  status VARCHAR(20) NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'confirmed', 'completed', 'cancelled', 'rescheduled', 'no_show')),

  -- Notification tracking
  invitation_sent_at TIMESTAMPTZ,
  reminder_sent_at TIMESTAMPTZ,
  confirmed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,

  -- Additional information
  notes TEXT,
  cancellation_reason TEXT,
  reschedule_count INTEGER DEFAULT 0,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_interview_schedules_candidate
  ON interview_schedules(candidate_id);

CREATE INDEX IF NOT EXISTS idx_interview_schedules_interviewer
  ON interview_schedules(interviewer_id);

CREATE INDEX IF NOT EXISTS idx_interview_schedules_date
  ON interview_schedules(scheduled_date);

CREATE INDEX IF NOT EXISTS idx_interview_schedules_status
  ON interview_schedules(status);

CREATE INDEX IF NOT EXISTS idx_interview_schedules_round
  ON interview_schedules(interview_round);

CREATE INDEX IF NOT EXISTS idx_interview_schedules_created
  ON interview_schedules(created_at DESC);

-- Composite index for finding pending interviews by interviewer
CREATE INDEX IF NOT EXISTS idx_interview_schedules_interviewer_pending
  ON interview_schedules(interviewer_id, status, scheduled_date)
  WHERE status IN ('scheduled', 'confirmed');

-- ============================================================================
-- 2. Extend candidate_evaluations table
-- ============================================================================

-- Add next interview tracking columns
ALTER TABLE candidate_evaluations
ADD COLUMN IF NOT EXISTS next_interview_date TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS next_interview_round VARCHAR(20)
  CHECK (next_interview_round IN ('screening', 'interview_r1', 'interview_r2', 'final_decision')),
ADD COLUMN IF NOT EXISTS next_interviewer_id UUID REFERENCES company_contacts(id),
ADD COLUMN IF NOT EXISTS next_interviewer_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS interview_schedule_id UUID REFERENCES interview_schedules(id);

-- Create index for interview schedule link
CREATE INDEX IF NOT EXISTS idx_candidate_evaluations_schedule
  ON candidate_evaluations(interview_schedule_id)
  WHERE interview_schedule_id IS NOT NULL;

-- ============================================================================
-- 3. Extend candidates table
-- ============================================================================

-- Add current stage tracking
ALTER TABLE candidates
ADD COLUMN IF NOT EXISTS current_stage VARCHAR(20) DEFAULT 'screening'
  CHECK (current_stage IN ('screening', 'interview_r1', 'interview_r2',
                            'final_decision', 'offered', 'hired', 'rejected')),
ADD COLUMN IF NOT EXISTS current_stage_updated_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS next_interview_scheduled BOOLEAN DEFAULT FALSE;

-- Create index for current stage
CREATE INDEX IF NOT EXISTS idx_candidates_current_stage
  ON candidates(current_stage);

-- ============================================================================
-- 4. Create updated_at trigger function
-- ============================================================================

CREATE OR REPLACE FUNCTION update_interview_schedules_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach trigger to interview_schedules table
DROP TRIGGER IF EXISTS set_interview_schedules_updated_at ON interview_schedules;
CREATE TRIGGER set_interview_schedules_updated_at
  BEFORE UPDATE ON interview_schedules
  FOR EACH ROW
  EXECUTE FUNCTION update_interview_schedules_updated_at();

-- ============================================================================
-- 5. RLS Policies for interview_schedules
-- ============================================================================

-- Enable RLS
ALTER TABLE interview_schedules ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can view all interview schedules
DROP POLICY IF EXISTS "Authenticated users can view interview schedules" ON interview_schedules;
CREATE POLICY "Authenticated users can view interview schedules"
  ON interview_schedules
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: HR and Admins can insert interview schedules
DROP POLICY IF EXISTS "HR can create interview schedules" ON interview_schedules;
CREATE POLICY "HR can create interview schedules"
  ON interview_schedules
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role_code IN ('hr_admin', 'hr_staff', 'super_admin')
    )
  );

-- Policy: HR, Admins, and assigned interviewers can update
DROP POLICY IF EXISTS "Users can update interview schedules" ON interview_schedules;
CREATE POLICY "Users can update interview schedules"
  ON interview_schedules
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND (
        profiles.role_code IN ('hr_admin', 'hr_staff', 'super_admin')
        OR profiles.id::text = interview_schedules.interviewer_id::text
      )
    )
  );

-- Policy: Only super admin can delete
DROP POLICY IF EXISTS "Super admin can delete interview schedules" ON interview_schedules;
CREATE POLICY "Super admin can delete interview schedules"
  ON interview_schedules
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role_code = 'super_admin'
    )
  );

-- ============================================================================
-- 6. Helper functions
-- ============================================================================

-- Function: Get interviewer's pending interview count
CREATE OR REPLACE FUNCTION get_interviewer_pending_count(interviewer_uuid UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)::INTEGER
    FROM interview_schedules
    WHERE interviewer_id = interviewer_uuid
    AND status IN ('scheduled', 'confirmed')
    AND scheduled_date >= CURRENT_DATE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get candidate's upcoming interview
CREATE OR REPLACE FUNCTION get_candidate_next_interview(candidate_uuid UUID)
RETURNS TABLE (
  id UUID,
  interview_round VARCHAR(20),
  scheduled_date DATE,
  scheduled_time TIME,
  interviewer_name VARCHAR(255),
  location VARCHAR(255),
  status VARCHAR(20)
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    i.id,
    i.interview_round,
    i.scheduled_date,
    i.scheduled_time,
    i.interviewer_name,
    i.location,
    i.status
  FROM interview_schedules i
  WHERE i.candidate_id = candidate_uuid
  AND i.status IN ('scheduled', 'confirmed')
  AND i.scheduled_date >= CURRENT_DATE
  ORDER BY i.scheduled_date ASC, i.scheduled_time ASC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Mark interview as completed
CREATE OR REPLACE FUNCTION complete_interview_schedule(
  schedule_uuid UUID,
  eval_uuid UUID
)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE interview_schedules
  SET
    status = 'completed',
    completed_at = NOW(),
    evaluation_id = eval_uuid,
    updated_at = NOW()
  WHERE id = schedule_uuid;

  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 7. Comments for documentation
-- ============================================================================

COMMENT ON TABLE interview_schedules IS 'Stores interview schedules for multi-round interview process';
COMMENT ON COLUMN interview_schedules.interview_round IS 'Round: interview_r1 or interview_r2';
COMMENT ON COLUMN interview_schedules.status IS 'Status: scheduled, confirmed, completed, cancelled, rescheduled, no_show';
COMMENT ON COLUMN interview_schedules.location_type IS 'Type: office, google_meet, zoom, microsoft_teams, other';
COMMENT ON COLUMN interview_schedules.reschedule_count IS 'Number of times this interview has been rescheduled';

COMMENT ON FUNCTION get_interviewer_pending_count(UUID) IS 'Returns count of pending interviews for an interviewer';
COMMENT ON FUNCTION get_candidate_next_interview(UUID) IS 'Returns candidate''s next scheduled interview';
COMMENT ON FUNCTION complete_interview_schedule(UUID, UUID) IS 'Marks an interview as completed and links to evaluation';

-- ============================================================================
-- Migration complete
-- ============================================================================

-- Verify table creation
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'interview_schedules') THEN
    RAISE NOTICE '✅ interview_schedules table created successfully';
  ELSE
    RAISE EXCEPTION '❌ Failed to create interview_schedules table';
  END IF;
END $$;
