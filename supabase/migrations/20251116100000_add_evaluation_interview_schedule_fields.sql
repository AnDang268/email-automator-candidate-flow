/**
 * 📅 Add interview scheduling fields to candidate_evaluations
 *
 * Adds columns to link evaluations with interview schedules:
 * - next_interview_round: The round of the next interview
 * - next_interviewer_id: FK to company_contacts
 * - next_interviewer_name: Name of next interviewer
 * - interview_schedule_id: FK to interview_schedules
 */

-- Add next_interview_round column
ALTER TABLE candidate_evaluations
ADD COLUMN IF NOT EXISTS next_interview_round VARCHAR(20) NULL
CHECK (
  next_interview_round IN (
    'screening',
    'interview_r1',
    'interview_r2',
    'final_decision'
  )
);

-- Add next_interviewer_id column (FK to company_contacts)
ALTER TABLE candidate_evaluations
ADD COLUMN IF NOT EXISTS next_interviewer_id UUID NULL;

-- Add foreign key constraint for next_interviewer_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'candidate_evaluations_next_interviewer_id_fkey'
    AND table_name = 'candidate_evaluations'
  ) THEN
    -- Check if company_contacts table exists before adding FK
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'company_contacts'
    ) THEN
      ALTER TABLE candidate_evaluations
      ADD CONSTRAINT candidate_evaluations_next_interviewer_id_fkey
      FOREIGN KEY (next_interviewer_id) REFERENCES company_contacts(id);
    END IF;
  END IF;
END $$;

-- Add next_interviewer_name column
ALTER TABLE candidate_evaluations
ADD COLUMN IF NOT EXISTS next_interviewer_name VARCHAR(255) NULL;

-- Add interview_schedule_id column (FK to interview_schedules)
ALTER TABLE candidate_evaluations
ADD COLUMN IF NOT EXISTS interview_schedule_id UUID NULL;

-- Add foreign key constraint for interview_schedule_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'candidate_evaluations_interview_schedule_id_fkey'
    AND table_name = 'candidate_evaluations'
  ) THEN
    -- Check if interview_schedules table exists before adding FK
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'interview_schedules'
    ) THEN
      ALTER TABLE candidate_evaluations
      ADD CONSTRAINT candidate_evaluations_interview_schedule_id_fkey
      FOREIGN KEY (interview_schedule_id) REFERENCES interview_schedules(id);
    END IF;
  END IF;
END $$;

-- Add index for interview_schedule_id
CREATE INDEX IF NOT EXISTS idx_candidate_evaluations_schedule
ON candidate_evaluations(interview_schedule_id)
WHERE interview_schedule_id IS NOT NULL;

-- Comments
COMMENT ON COLUMN candidate_evaluations.next_interview_round IS 'The round of the next interview (if scheduling next interview)';
COMMENT ON COLUMN candidate_evaluations.next_interviewer_id IS 'FK to company_contacts - the next interviewer';
COMMENT ON COLUMN candidate_evaluations.next_interviewer_name IS 'Name of the next interviewer';
COMMENT ON COLUMN candidate_evaluations.interview_schedule_id IS 'FK to interview_schedules - linked interview schedule';
