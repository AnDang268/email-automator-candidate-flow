-- Migration: Create interview_routing_rules table
-- Purpose: Allow dynamic configuration of interview routing by stage

-- Create interview_routing_rules table
CREATE TABLE IF NOT EXISTS interview_routing_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Stage configuration
  stage TEXT NOT NULL CHECK (stage IN ('screening', 'interview_r1', 'interview_r2', 'final_decision')),
  stage_name TEXT NOT NULL, -- Display name: "Sàng lọc CV", "Phỏng vấn vòng 1", etc.

  -- Routing configuration
  next_stage TEXT CHECK (next_stage IN ('screening', 'interview_r1', 'interview_r2', 'final_decision')),
  requires_interviewer BOOLEAN NOT NULL DEFAULT true,

  -- Interviewer roles for this stage (stored as JSONB array)
  -- Example: ["technical_lead", "senior_developer", "team_lead"]
  default_roles JSONB NOT NULL DEFAULT '[]'::jsonb,

  -- Additional settings
  min_interviewers INTEGER DEFAULT 1, -- Minimum number of interviewers required
  max_interviewers INTEGER DEFAULT 1, -- Maximum number of interviewers allowed
  auto_assign BOOLEAN DEFAULT true, -- Auto-assign interviewer based on load balancing

  -- Description
  description TEXT,

  -- Status
  is_active BOOLEAN NOT NULL DEFAULT true,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),

  -- Unique constraint: one rule per stage
  UNIQUE(stage)
);

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_interview_routing_rules_stage ON interview_routing_rules(stage);
CREATE INDEX IF NOT EXISTS idx_interview_routing_rules_active ON interview_routing_rules(is_active);

-- Insert default routing rules
INSERT INTO interview_routing_rules (
  stage,
  stage_name,
  next_stage,
  requires_interviewer,
  default_roles,
  description,
  is_active
) VALUES
  (
    'screening',
    'Sàng lọc CV',
    'interview_r1',
    true,
    '["technical_lead", "senior_developer", "team_lead", "manager"]'::jsonb,
    'Sàng lọc hồ sơ và đánh giá sơ bộ ứng viên. Người phỏng vấn: Technical Lead, Senior Dev, Team Lead, Manager',
    true
  ),
  (
    'interview_r1',
    'Phỏng vấn vòng 1',
    'interview_r2',
    true,
    '["manager", "director", "department_head", "technical_lead"]'::jsonb,
    'Phỏng vấn chuyên môn và kỹ thuật. Người phỏng vấn: Manager, Director, Department Head, Technical Lead',
    true
  ),
  (
    'interview_r2',
    'Phỏng vấn vòng 2',
    'final_decision',
    true,
    '["director", "ceo", "department_head", "hr_manager"]'::jsonb,
    'Phỏng vấn văn hóa và quyết định cuối. Người phỏng vấn: Director, CEO, Department Head, HR Manager',
    true
  ),
  (
    'final_decision',
    'Quyết định cuối cùng',
    NULL,
    false,
    '[]'::jsonb,
    'Quyết định tuyển dụng cuối cùng. Không cần phỏng vấn thêm.',
    true
  )
ON CONFLICT (stage) DO UPDATE SET
  stage_name = EXCLUDED.stage_name,
  next_stage = EXCLUDED.next_stage,
  requires_interviewer = EXCLUDED.requires_interviewer,
  default_roles = EXCLUDED.default_roles,
  description = EXCLUDED.description,
  updated_at = NOW();

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_interview_routing_rules_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_interview_routing_rules_updated_at
  BEFORE UPDATE ON interview_routing_rules
  FOR EACH ROW
  EXECUTE FUNCTION update_interview_routing_rules_updated_at();

-- RLS Policies
ALTER TABLE interview_routing_rules ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read routing rules
CREATE POLICY "Allow authenticated users to read routing rules"
  ON interview_routing_rules
  FOR SELECT
  TO authenticated
  USING (true);

-- Only HR admins and admins can modify routing rules
CREATE POLICY "Allow HR admins to modify routing rules"
  ON interview_routing_rules
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('admin', 'hr_admin', 'hr_manager')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('admin', 'hr_admin', 'hr_manager')
    )
  );

-- Grant permissions
GRANT SELECT ON interview_routing_rules TO authenticated;
GRANT ALL ON interview_routing_rules TO service_role;

-- Comments
COMMENT ON TABLE interview_routing_rules IS 'Interview routing configuration - defines which roles interview at each stage';
COMMENT ON COLUMN interview_routing_rules.stage IS 'Interview stage: screening, interview_r1, interview_r2, final_decision';
COMMENT ON COLUMN interview_routing_rules.default_roles IS 'JSONB array of position codes/roles that can interview at this stage';
COMMENT ON COLUMN interview_routing_rules.auto_assign IS 'Auto-assign interviewer based on load balancing';
