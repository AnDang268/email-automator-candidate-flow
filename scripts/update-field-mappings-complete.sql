-- ================================================================
-- UPDATE field_mappings to include ALL 34 AI extraction prompts
-- Run this directly in Supabase SQL Editor
-- ================================================================

UPDATE ai_mapping_config
SET field_mappings = '{
  "candidates": {
    "full_name": {"source_field": "full_name", "required": true, "priority": 1, "target_column": "full_name"},
    "email": {"source_field": "email", "required": true, "priority": 1, "target_column": "email"},
    "phone": {"source_field": "phone", "required": true, "priority": 1, "target_column": "phone"},
    "gender": {"source_field": "gender", "required": false, "priority": 2, "target_column": "gender"},
    "address": {"source_field": "address", "required": false, "priority": 3, "target_column": "address"},
    "linkedin_url": {"source_field": "linkedin_url", "required": false, "priority": 3, "target_column": "linkedin_url"}
  },
  "candidate_profiles": {
    "birthday": {"source_field": "birthday", "required": false, "priority": 4, "target_column": "birthday"},
    "date_of_birth": {"source_field": "date_of_birth", "required": false, "priority": 4, "target_column": "date_of_birth"},
    "marital_status": {"source_field": "marital_status", "required": false, "priority": 3, "target_column": "marital_status"},
    "nationality": {"source_field": "nationality", "required": false, "priority": 3, "target_column": "nationality"},
    "current_position": {"source_field": "current_position", "required": false, "priority": 2, "target_column": "current_position"},
    "current_company": {"source_field": "current_company", "required": false, "priority": 2, "target_column": "current_company"},
    "experience_years": {"source_field": "experience_years", "required": false, "priority": 2, "target_column": "years_of_experience"},
    "years_of_experience": {"source_field": "years_of_experience", "required": false, "priority": 2, "target_column": "years_of_experience"},
    "skills": {"source_field": "skills", "required": false, "priority": 2, "target_column": "skills"},
    "language_skills": {"source_field": "language_skills", "required": false, "priority": 3, "target_column": "languages"},
    "languages": {"source_field": "languages", "required": false, "priority": 3, "target_column": "languages"},
    "education": {"source_field": "education", "required": false, "priority": 2, "target_column": "education"},
    "education_level": {"source_field": "education_level", "required": false, "priority": 2, "target_column": "education_level"},
    "major": {"source_field": "major", "required": false, "priority": 3, "target_column": "major"},
    "work_history": {"source_field": "work_history", "required": false, "priority": 2, "target_column": "work_experience"},
    "work_experience": {"source_field": "work_experience", "required": false, "priority": 2, "target_column": "work_experience"},
    "certs": {"source_field": "certs", "required": false, "priority": 3, "target_column": "certifications"},
    "certifications": {"source_field": "certifications", "required": false, "priority": 3, "target_column": "certifications"},
    "career_objectives": {"source_field": "career_objectives", "required": false, "priority": 3, "target_column": "career_objectives"},
    "career_objective": {"source_field": "career_objective", "required": false, "priority": 3, "target_column": "career_objectives"},
    "salary_expectation_low": {"source_field": "salary_expectation_low", "required": false, "priority": 3, "target_column": "salary_expectation_low"},
    "salary_expectation_high": {"source_field": "salary_expectation_high", "required": false, "priority": 3, "target_column": "salary_expectation_high"},
    "preferred_location": {"source_field": "preferred_location", "required": false, "priority": 3, "target_column": "preferred_location"},
    "preferred_industries": {"source_field": "preferred_industries", "required": false, "priority": 3, "target_column": "preferred_industries"},
    "career_level": {"source_field": "career_level", "required": false, "priority": 2, "target_column": "career_level"},
    "job_type": {"source_field": "job_type", "required": false, "priority": 3, "target_column": "job_type"},
    "cv_summary": {"source_field": "cv_summary", "required": false, "priority": 3, "target_column": "notes"},
    "availability_date": {"source_field": "availability_date", "required": false, "priority": 3, "target_column": "availability_date"},
    "achievements": {"source_field": "achievements", "required": false, "priority": 3, "target_column": "achievements"},
    "portfolio_url": {"source_field": "portfolio_url", "required": false, "priority": 3, "target_column": "portfolio_url"},
    "technical_skills": {"source_field": "technical_skills", "required": false, "priority": 3, "target_column": "skills"},
    "soft_skills": {"source_field": "soft_skills", "required": false, "priority": 3, "target_column": "skills"},
    "professional_references": {"source_field": "professional_references", "required": false, "priority": 3, "target_column": "references"}
  }
}'::jsonb
WHERE config_name = 'default_cv_import_mapping';

-- Verify the update
DO $$
DECLARE
  candidates_count INTEGER;
  profiles_count INTEGER;
  total_count INTEGER;
BEGIN
  SELECT 
    (SELECT COUNT(*) FROM jsonb_object_keys(field_mappings->'candidates')),
    (SELECT COUNT(*) FROM jsonb_object_keys(field_mappings->'candidate_profiles'))
  INTO candidates_count, profiles_count
  FROM ai_mapping_config
  WHERE config_name = 'default_cv_import_mapping';
  
  total_count := candidates_count + profiles_count;
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ field_mappings UPDATE COMPLETED';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Candidates table mappings: % fields', candidates_count;
  RAISE NOTICE 'Candidate_profiles mappings: % fields', profiles_count;
  RAISE NOTICE 'TOTAL: % fields mapped', total_count;
  RAISE NOTICE '';
  RAISE NOTICE '📊 Target: 34 AI extraction prompts';
  RAISE NOTICE '📊 Current: % mapped fields', total_count;
  
  IF total_count >= 34 THEN
    RAISE NOTICE '✅ All AI prompts are covered!';
  ELSE
    RAISE NOTICE '⚠️  Missing % fields', (34 - total_count);
  END IF;
  RAISE NOTICE '========================================';
END $$;
