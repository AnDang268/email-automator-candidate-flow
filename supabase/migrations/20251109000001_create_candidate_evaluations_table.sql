/**
 * 📊 Candidate Evaluations System
 *
 * Tracks HR evaluations at each stage of the recruitment process:
 * - Screening (CV review)
 * - Interview Round 1
 * - Interview Round 2
 * - Final Decision
 *
 * Purpose: Enable data-driven hiring analytics and process improvement
 */

-- Create candidate_evaluations table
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

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_evaluations_candidate ON candidate_evaluations(candidate_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_application ON candidate_evaluations(application_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_stage ON candidate_evaluations(evaluation_stage);
CREATE INDEX IF NOT EXISTS idx_evaluations_type ON candidate_evaluations(evaluation_type);
CREATE INDEX IF NOT EXISTS idx_evaluations_evaluator ON candidate_evaluations(evaluator_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_date ON candidate_evaluations(evaluated_at DESC);
CREATE INDEX IF NOT EXISTS idx_evaluations_final ON candidate_evaluations(is_final) WHERE is_final = true;

-- Composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_evaluations_candidate_stage ON candidate_evaluations(candidate_id, evaluation_stage);
CREATE INDEX IF NOT EXISTS idx_evaluations_stage_rating ON candidate_evaluations(evaluation_stage, overall_rating);

-- Enable Row Level Security
ALTER TABLE candidate_evaluations ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Policy: Users can view all evaluations (read-only for analytics)
CREATE POLICY "Users can view all evaluations"
  ON candidate_evaluations
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Users can create evaluations
CREATE POLICY "Users can create evaluations"
  ON candidate_evaluations
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = evaluator_id);

-- Policy: Users can update their own evaluations within 24 hours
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

-- Policy: Users cannot delete evaluations (audit trail)
-- No DELETE policy - evaluations are permanent for compliance

-- Function: Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_candidate_evaluations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Update timestamp on modification
DROP TRIGGER IF EXISTS trigger_update_candidate_evaluations_updated_at ON candidate_evaluations;
CREATE TRIGGER trigger_update_candidate_evaluations_updated_at
  BEFORE UPDATE ON candidate_evaluations
  FOR EACH ROW
  EXECUTE FUNCTION update_candidate_evaluations_updated_at();

-- Function: Get evaluation summary for a candidate
CREATE OR REPLACE FUNCTION get_candidate_evaluation_summary(p_candidate_id UUID)
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'total_evaluations', COUNT(*),
    'avg_overall_rating', ROUND(AVG(overall_rating)::numeric, 2),
    'avg_technical_rating', ROUND(AVG(technical_rating)::numeric, 2),
    'avg_cultural_fit_rating', ROUND(AVG(cultural_fit_rating)::numeric, 2),
    'stages_completed', ARRAY_AGG(DISTINCT evaluation_stage ORDER BY evaluation_stage),
    'latest_stage', (
      SELECT evaluation_stage
      FROM candidate_evaluations
      WHERE candidate_id = p_candidate_id
      ORDER BY evaluated_at DESC
      LIMIT 1
    ),
    'latest_decision', (
      SELECT evaluation_type
      FROM candidate_evaluations
      WHERE candidate_id = p_candidate_id
      ORDER BY evaluated_at DESC
      LIMIT 1
    ),
    'is_rejected', EXISTS(
      SELECT 1
      FROM candidate_evaluations
      WHERE candidate_id = p_candidate_id
        AND evaluation_type = 'reject'
        AND is_final = true
    ),
    'can_reconsider', COALESCE((
      SELECT can_reconsider
      FROM candidate_evaluations
      WHERE candidate_id = p_candidate_id
        AND is_final = true
      ORDER BY evaluated_at DESC
      LIMIT 1
    ), false)
  ) INTO result
  FROM candidate_evaluations
  WHERE candidate_id = p_candidate_id;

  RETURN COALESCE(result, '{}'::jsonb);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get evaluation statistics by HR evaluator
CREATE OR REPLACE FUNCTION get_evaluator_statistics(p_evaluator_id UUID, p_days INTEGER DEFAULT 30)
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'total_evaluations', COUNT(*),
    'avg_overall_rating', ROUND(AVG(overall_rating)::numeric, 2),
    'accept_rate', ROUND(
      (COUNT(*) FILTER (WHERE evaluation_type = 'accept')::numeric / NULLIF(COUNT(*), 0)) * 100,
      2
    ),
    'reject_rate', ROUND(
      (COUNT(*) FILTER (WHERE evaluation_type = 'reject')::numeric / NULLIF(COUNT(*), 0)) * 100,
      2
    ),
    'avg_time_per_evaluation', EXTRACT(EPOCH FROM AVG(
      evaluated_at - LAG(evaluated_at) OVER (PARTITION BY evaluator_id ORDER BY evaluated_at)
    )) / 60, -- Average minutes between evaluations
    'evaluations_by_stage', jsonb_object_agg(
      evaluation_stage,
      COUNT(*) FILTER (WHERE evaluation_stage = evaluation_stage)
    )
  ) INTO result
  FROM candidate_evaluations
  WHERE evaluator_id = p_evaluator_id
    AND evaluated_at > NOW() - (p_days || ' days')::INTERVAL;

  RETURN COALESCE(result, '{}'::jsonb);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- ANALYTICS FUNCTIONS FOR FUTURE REPORTING
-- ==========================================

-- Function: Get recruitment funnel analytics
CREATE OR REPLACE FUNCTION get_recruitment_funnel_analytics(
  p_start_date TIMESTAMPTZ DEFAULT NOW() - INTERVAL '30 days',
  p_end_date TIMESTAMPTZ DEFAULT NOW()
)
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'total_candidates', (
      SELECT COUNT(DISTINCT candidate_id)
      FROM candidate_evaluations
      WHERE evaluated_at BETWEEN p_start_date AND p_end_date
    ),
    'screening_pass_rate', ROUND(
      (SELECT COUNT(*) FILTER (WHERE evaluation_stage = 'screening' AND evaluation_type = 'accept')::numeric /
       NULLIF(COUNT(*) FILTER (WHERE evaluation_stage = 'screening'), 0)) * 100,
      2
    ),
    'interview_r1_pass_rate', ROUND(
      (SELECT COUNT(*) FILTER (WHERE evaluation_stage = 'interview_r1' AND evaluation_type = 'accept')::numeric /
       NULLIF(COUNT(*) FILTER (WHERE evaluation_stage = 'interview_r1'), 0)) * 100,
      2
    ),
    'interview_r2_pass_rate', ROUND(
      (SELECT COUNT(*) FILTER (WHERE evaluation_stage = 'interview_r2' AND evaluation_type = 'accept')::numeric /
       NULLIF(COUNT(*) FILTER (WHERE evaluation_stage = 'interview_r2'), 0)) * 100,
      2
    ),
    'final_hire_rate', ROUND(
      (SELECT COUNT(*) FILTER (WHERE evaluation_stage = 'final_decision' AND evaluation_type = 'accept')::numeric /
       NULLIF(COUNT(DISTINCT candidate_id), 0)) * 100,
      2
    ),
    'avg_time_to_hire_days', (
      SELECT ROUND(AVG(
        EXTRACT(EPOCH FROM (
          MAX(evaluated_at) FILTER (WHERE is_final = true) -
          MIN(evaluated_at)
        )) / 86400
      )::numeric, 1)
      FROM candidate_evaluations
      WHERE evaluated_at BETWEEN p_start_date AND p_end_date
      GROUP BY candidate_id
    )
  ) INTO result
  FROM candidate_evaluations
  WHERE evaluated_at BETWEEN p_start_date AND p_end_date;

  RETURN COALESCE(result, '{}'::jsonb);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Compare HR vs Interviewer performance
CREATE OR REPLACE FUNCTION compare_evaluator_performance(
  p_days INTEGER DEFAULT 30
)
RETURNS TABLE(
  evaluator_role TEXT,
  total_evaluations BIGINT,
  avg_overall_rating NUMERIC,
  accept_rate NUMERIC,
  reject_rate NUMERIC,
  avg_evaluation_time_minutes NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ce.evaluator_role,
    COUNT(*) as total_evaluations,
    ROUND(AVG(ce.overall_rating)::numeric, 2) as avg_overall_rating,
    ROUND(
      (COUNT(*) FILTER (WHERE ce.evaluation_type = 'accept')::numeric /
       NULLIF(COUNT(*), 0)) * 100,
      2
    ) as accept_rate,
    ROUND(
      (COUNT(*) FILTER (WHERE ce.evaluation_type = 'reject')::numeric /
       NULLIF(COUNT(*), 0)) * 100,
      2
    ) as reject_rate,
    ROUND(
      AVG(EXTRACT(EPOCH FROM (
        ce.evaluated_at - LAG(ce.evaluated_at) OVER (
          PARTITION BY ce.evaluator_id ORDER BY ce.evaluated_at
        )
      )) / 60)::numeric,
      2
    ) as avg_evaluation_time_minutes
  FROM candidate_evaluations ce
  WHERE ce.evaluated_at > NOW() - (p_days || ' days')::INTERVAL
  GROUP BY ce.evaluator_role
  ORDER BY total_evaluations DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get rejection analysis (why candidates fail)
CREATE OR REPLACE FUNCTION get_rejection_analysis(
  p_days INTEGER DEFAULT 30
)
RETURNS TABLE(
  rejection_stage TEXT,
  total_rejections BIGINT,
  top_weaknesses TEXT[],
  avg_rating_before_rejection NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    evaluation_stage::TEXT,
    COUNT(*) as total_rejections,
    ARRAY_AGG(DISTINCT unnested_weakness ORDER BY unnested_weakness) FILTER (WHERE unnested_weakness IS NOT NULL) as top_weaknesses,
    ROUND(AVG(overall_rating)::numeric, 2) as avg_rating_before_rejection
  FROM candidate_evaluations,
       LATERAL unnest(weaknesses) as unnested_weakness
  WHERE evaluation_type = 'reject'
    AND evaluated_at > NOW() - (p_days || ' days')::INTERVAL
  GROUP BY evaluation_stage
  ORDER BY total_rejections DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get candidate quality by source (for import analytics)
CREATE OR REPLACE FUNCTION get_candidate_quality_by_source(
  p_days INTEGER DEFAULT 30
)
RETURNS TABLE(
  source TEXT,
  total_candidates BIGINT,
  avg_screening_rating NUMERIC,
  screening_pass_rate NUMERIC,
  final_hire_rate NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.source,
    COUNT(DISTINCT c.id) as total_candidates,
    ROUND(AVG(ce.overall_rating) FILTER (WHERE ce.evaluation_stage = 'screening')::numeric, 2) as avg_screening_rating,
    ROUND(
      (COUNT(*) FILTER (WHERE ce.evaluation_stage = 'screening' AND ce.evaluation_type = 'accept')::numeric /
       NULLIF(COUNT(*) FILTER (WHERE ce.evaluation_stage = 'screening'), 0)) * 100,
      2
    ) as screening_pass_rate,
    ROUND(
      (COUNT(*) FILTER (WHERE ce.is_final = true AND ce.evaluation_type = 'accept')::numeric /
       NULLIF(COUNT(DISTINCT c.id), 0)) * 100,
      2
    ) as final_hire_rate
  FROM candidates c
  LEFT JOIN candidate_evaluations ce ON c.id = ce.candidate_id
  WHERE c.created_at > NOW() - (p_days || ' days')::INTERVAL
  GROUP BY c.source
  ORDER BY total_candidates DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comment on table
COMMENT ON TABLE candidate_evaluations IS 'Stores HR/Interviewer evaluations at each stage - OPTIONAL feature, does not affect main workflow';

-- Comments on important columns
COMMENT ON COLUMN candidate_evaluations.evaluation_stage IS 'Stage of recruitment: screening, interview_r1, interview_r2, final_decision';
COMMENT ON COLUMN candidate_evaluations.evaluation_type IS 'Decision type: accept, reject, hold, forward';
COMMENT ON COLUMN candidate_evaluations.strengths IS 'Array of candidate strength tags';
COMMENT ON COLUMN candidate_evaluations.weaknesses IS 'Array of candidate weakness tags';
COMMENT ON COLUMN candidate_evaluations.can_reconsider IS 'Flag indicating if rejected candidate can be reconsidered';
COMMENT ON COLUMN candidate_evaluations.is_final IS 'Flag indicating this is the final decision for the candidate';
COMMENT ON COLUMN candidate_evaluations.evaluator_department IS 'Department of evaluator - for cross-department analytics';
