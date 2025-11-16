/**
 * 📊 Ensure candidates table has status and routing fields
 *
 * This migration ensures the candidates table has all required fields
 * for the evaluation trigger functions to work properly.
 */

-- Add status field (lifecycle status)
ALTER TABLE candidates
ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'ACTIVE';

-- Add status_updated_at field
ALTER TABLE candidates
ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMPTZ DEFAULT NOW();

-- Add status_change_reason field
ALTER TABLE candidates
ADD COLUMN IF NOT EXISTS status_change_reason TEXT;

-- Add current_stage field (interview stage)
ALTER TABLE candidates
ADD COLUMN IF NOT EXISTS current_stage VARCHAR(50) DEFAULT 'screening';

-- Add current_stage_updated_at field
ALTER TABLE candidates
ADD COLUMN IF NOT EXISTS current_stage_updated_at TIMESTAMPTZ DEFAULT NOW();

-- Add routing_template_id field (FK to routing_templates)
ALTER TABLE candidates
ADD COLUMN IF NOT EXISTS routing_template_id UUID;

-- Add foreign key constraint for routing_template_id (if routing_templates exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'candidates_routing_template_id_fkey'
    AND table_name = 'candidates'
  ) THEN
    -- Check if routing_templates table exists before adding FK
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'routing_templates'
    ) THEN
      ALTER TABLE candidates
      ADD CONSTRAINT candidates_routing_template_id_fkey
      FOREIGN KEY (routing_template_id) REFERENCES routing_templates(id);
    END IF;
  END IF;
END $$;

-- Add index for status queries
CREATE INDEX IF NOT EXISTS idx_candidates_status ON candidates(status);

-- Add index for current_stage queries
CREATE INDEX IF NOT EXISTS idx_candidates_current_stage ON candidates(current_stage);

-- Add index for routing_template_id queries
CREATE INDEX IF NOT EXISTS idx_candidates_routing_template
ON candidates(routing_template_id)
WHERE routing_template_id IS NOT NULL;

-- Add check constraint for status values (if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'candidates_status_check'
    AND table_name = 'candidates'
  ) THEN
    ALTER TABLE candidates
    ADD CONSTRAINT candidates_status_check CHECK (
      status IN (
        'ACTIVE',
        'SCREENING',
        'INTERVIEWING',
        'OFFERED',
        'HIRED',
        'REJECTED',
        'ON_HOLD',
        'WITHDRAWN'
      )
    );
  END IF;
END $$;

-- Comments
COMMENT ON COLUMN candidates.status IS 'Lifecycle status: ACTIVE, SCREENING, INTERVIEWING, OFFERED, HIRED, REJECTED, ON_HOLD, WITHDRAWN';
COMMENT ON COLUMN candidates.status_updated_at IS 'When the status was last updated';
COMMENT ON COLUMN candidates.status_change_reason IS 'Reason for the last status change';
COMMENT ON COLUMN candidates.current_stage IS 'Current interview stage: screening, interview_r1, interview_r2, final_decision';
COMMENT ON COLUMN candidates.current_stage_updated_at IS 'When the candidate moved to current stage';
COMMENT ON COLUMN candidates.routing_template_id IS 'FK to routing_templates - defines interview process';
