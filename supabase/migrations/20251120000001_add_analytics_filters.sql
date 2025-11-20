/**
 * Analytics Filters Enhancement
 *
 * Adds additional filter parameters to analytics functions:
 * - Filter by evaluator role (HR, Interviewer, Manager, Director)
 * - Filter by evaluation stage (Screening, Interview R1/R2, Final)
 * - Filter by evaluation type (Accept, Reject, Hold, Forward)
 */

-- ==========================================
-- DROP OLD FUNCTIONS FIRST
-- ==========================================
DROP FUNCTION IF EXISTS get_recruitment_funnel_analytics(timestamptz, timestamptz) CASCADE;
DROP FUNCTION IF EXISTS compare_evaluator_performance(integer) CASCADE;
DROP FUNCTION IF EXISTS get_rejection_analysis(integer) CASCADE;
DROP FUNCTION IF EXISTS get_candidate_quality_by_source(integer) CASCADE;

-- ==========================================
-- UPDATE: Recruitment Funnel Analytics
-- ==========================================
CREATE OR REPLACE FUNCTION get_recruitment_funnel_analytics(
  start_date TIMESTAMPTZ DEFAULT NOW() - INTERVAL '30 days',
  end_date TIMESTAMPTZ DEFAULT NOW(),
  filter_evaluator_role TEXT DEFAULT NULL,
  filter_evaluation_type TEXT DEFAULT NULL
)
RETURNS TABLE(
  stage TEXT,
  total_evaluations BIGINT,
  accept_count BIGINT,
  reject_count BIGINT,
  hold_count BIGINT,
  forward_count BIGINT,
  pass_rate NUMERIC,
  reject_rate NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ce.evaluation_stage::TEXT as stage,
    COUNT(*) as total_evaluations,
    COUNT(*) FILTER (WHERE ce.evaluation_type = 'accept') as accept_count,
    COUNT(*) FILTER (WHERE ce.evaluation_type = 'reject') as reject_count,
    COUNT(*) FILTER (WHERE ce.evaluation_type = 'hold') as hold_count,
    COUNT(*) FILTER (WHERE ce.evaluation_type = 'forward') as forward_count,
    ROUND(
      (COUNT(*) FILTER (WHERE ce.evaluation_type = 'accept')::numeric /
       NULLIF(COUNT(*), 0)) * 100,
      2
    ) as pass_rate,
    ROUND(
      (COUNT(*) FILTER (WHERE ce.evaluation_type = 'reject')::numeric /
       NULLIF(COUNT(*), 0)) * 100,
      2
    ) as reject_rate
  FROM candidate_evaluations ce
  WHERE ce.evaluated_at BETWEEN start_date AND end_date
    AND (filter_evaluator_role IS NULL OR ce.evaluator_role = filter_evaluator_role)
    AND (filter_evaluation_type IS NULL OR ce.evaluation_type = filter_evaluation_type)
  GROUP BY ce.evaluation_stage
  ORDER BY
    CASE ce.evaluation_stage
      WHEN 'screening' THEN 1
      WHEN 'interview_r1' THEN 2
      WHEN 'interview_r2' THEN 3
      WHEN 'final_decision' THEN 4
      ELSE 5
    END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- UPDATE: Evaluator Performance Comparison
-- ==========================================
CREATE OR REPLACE FUNCTION compare_evaluator_performance(
  start_date TIMESTAMPTZ DEFAULT NOW() - INTERVAL '30 days',
  end_date TIMESTAMPTZ DEFAULT NOW(),
  filter_evaluation_stage TEXT DEFAULT NULL,
  filter_evaluation_type TEXT DEFAULT NULL
)
RETURNS TABLE(
  evaluator_role TEXT,
  total_evaluations BIGINT,
  avg_overall_rating NUMERIC,
  avg_technical_rating NUMERIC,
  avg_cultural_fit NUMERIC,
  accept_rate NUMERIC,
  reject_rate NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ce.evaluator_role,
    COUNT(*) as total_evaluations,
    ROUND(AVG(ce.overall_rating)::numeric, 2) as avg_overall_rating,
    ROUND(AVG(ce.technical_rating)::numeric, 2) as avg_technical_rating,
    ROUND(AVG(ce.cultural_fit_rating)::numeric, 2) as avg_cultural_fit,
    ROUND(
      (COUNT(*) FILTER (WHERE ce.evaluation_type = 'accept')::numeric /
       NULLIF(COUNT(*), 0)) * 100,
      2
    ) as accept_rate,
    ROUND(
      (COUNT(*) FILTER (WHERE ce.evaluation_type = 'reject')::numeric /
       NULLIF(COUNT(*), 0)) * 100,
      2
    ) as reject_rate
  FROM candidate_evaluations ce
  WHERE ce.evaluated_at BETWEEN start_date AND end_date
    AND (filter_evaluation_stage IS NULL OR ce.evaluation_stage = filter_evaluation_stage)
    AND (filter_evaluation_type IS NULL OR ce.evaluation_type = filter_evaluation_type)
  GROUP BY ce.evaluator_role
  ORDER BY total_evaluations DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- UPDATE: Rejection Analysis
-- ==========================================
CREATE OR REPLACE FUNCTION get_rejection_analysis(
  start_date TIMESTAMPTZ DEFAULT NOW() - INTERVAL '30 days',
  end_date TIMESTAMPTZ DEFAULT NOW(),
  filter_evaluator_role TEXT DEFAULT NULL,
  filter_evaluation_stage TEXT DEFAULT NULL
)
RETURNS TABLE(
  decision_reason TEXT,
  rejection_count BIGINT,
  avg_overall_rating NUMERIC,
  percentage NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  WITH rejection_totals AS (
    SELECT COUNT(*) as total
    FROM candidate_evaluations
    WHERE evaluation_type = 'reject'
      AND evaluated_at BETWEEN start_date AND end_date
      AND (filter_evaluator_role IS NULL OR evaluator_role = filter_evaluator_role)
      AND (filter_evaluation_stage IS NULL OR evaluation_stage = filter_evaluation_stage)
  )
  SELECT
    COALESCE(ce.decision_reason, 'Không có lý do') as decision_reason,
    COUNT(*) as rejection_count,
    ROUND(AVG(ce.overall_rating)::numeric, 2) as avg_overall_rating,
    ROUND(
      (COUNT(*)::numeric / NULLIF((SELECT total FROM rejection_totals), 0)) * 100,
      2
    ) as percentage
  FROM candidate_evaluations ce
  WHERE ce.evaluation_type = 'reject'
    AND ce.evaluated_at BETWEEN start_date AND end_date
    AND (filter_evaluator_role IS NULL OR ce.evaluator_role = filter_evaluator_role)
    AND (filter_evaluation_stage IS NULL OR ce.evaluation_stage = filter_evaluation_stage)
  GROUP BY ce.decision_reason
  ORDER BY rejection_count DESC
  LIMIT 20;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- UPDATE: Candidate Quality by Source
-- ==========================================
CREATE OR REPLACE FUNCTION get_candidate_quality_by_source(
  start_date TIMESTAMPTZ DEFAULT NOW() - INTERVAL '30 days',
  end_date TIMESTAMPTZ DEFAULT NOW(),
  filter_evaluator_role TEXT DEFAULT NULL,
  filter_evaluation_stage TEXT DEFAULT NULL
)
RETURNS TABLE(
  source TEXT,
  total_candidates BIGINT,
  avg_overall_rating NUMERIC,
  accept_rate NUMERIC,
  reject_rate NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.source,
    COUNT(DISTINCT c.id) as total_candidates,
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
    ) as reject_rate
  FROM candidates c
  LEFT JOIN candidate_evaluations ce ON c.id = ce.candidate_id
  WHERE c.created_at BETWEEN start_date AND end_date
    AND (filter_evaluator_role IS NULL OR ce.evaluator_role = filter_evaluator_role)
    AND (filter_evaluation_stage IS NULL OR ce.evaluation_stage = filter_evaluation_stage)
  GROUP BY c.source
  HAVING COUNT(*) > 0
  ORDER BY total_candidates DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_recruitment_funnel_analytics TO authenticated;
GRANT EXECUTE ON FUNCTION compare_evaluator_performance TO authenticated;
GRANT EXECUTE ON FUNCTION get_rejection_analysis TO authenticated;
GRANT EXECUTE ON FUNCTION get_candidate_quality_by_source TO authenticated;
