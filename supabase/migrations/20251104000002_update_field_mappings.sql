-- ================================================================
-- Migration: Update field_mappings in ai_mapping_config
-- Purpose: Populate field_mappings column with proper structure
-- Date: 2025-11-04
-- ================================================================

-- Update field_mappings with complete mapping structure
UPDATE ai_mapping_config
SET field_mappings = '{
  "candidates": {
    "full_name": {
      "source_field": "full_name",
      "target_column": "full_name",
      "required": true,
      "priority": 1,
      "validation": "string"
    },
    "email": {
      "source_field": "email",
      "target_column": "email",
      "required": true,
      "priority": 1,
      "validation": "email"
    },
    "phone": {
      "source_field": "phone",
      "target_column": "phone",
      "required": true,
      "priority": 1,
      "validation": "phone"
    },
    "gender": {
      "source_field": "gender",
      "target_column": "gender",
      "required": false,
      "priority": 2,
      "validation": "string"
    },
    "address": {
      "source_field": "address",
      "target_column": "address",
      "required": false,
      "priority": 3,
      "validation": "string"
    },
    "linkedin_url": {
      "source_field": "linkedin_url",
      "target_column": "linkedin_url",
      "required": false,
      "priority": 3,
      "validation": "url"
    }
  },
  "candidate_profiles": {
    "birthday": {
      "source_field": "birthday",
      "target_column": "birthday",
      "required": false,
      "priority": 2,
      "validation": "date"
    },
    "marital_status": {
      "source_field": "marital_status",
      "target_column": "marital_status",
      "required": false,
      "priority": 3,
      "validation": "string"
    },
    "nationality": {
      "source_field": "nationality",
      "target_column": "nationality",
      "required": false,
      "priority": 3,
      "validation": "string"
    },
    "current_position": {
      "source_field": "current_position",
      "target_column": "current_position",
      "required": false,
      "priority": 2,
      "validation": "string"
    },
    "current_company": {
      "source_field": "current_company",
      "target_column": "current_company",
      "required": false,
      "priority": 2,
      "validation": "string"
    },
    "experience_years": {
      "source_field": "experience_years",
      "target_column": "years_of_experience",
      "required": false,
      "priority": 2,
      "validation": "number"
    },
    "skills": {
      "source_field": "skills",
      "target_column": "skills",
      "required": false,
      "priority": 2,
      "validation": "array"
    },
    "language_skills": {
      "source_field": "language_skills",
      "target_column": "languages",
      "required": false,
      "priority": 3,
      "validation": "jsonb"
    },
    "education_level": {
      "source_field": "education_level",
      "target_column": "education_level",
      "required": false,
      "priority": 2,
      "validation": "string"
    },
    "major": {
      "source_field": "major",
      "target_column": "major",
      "required": false,
      "priority": 3,
      "validation": "string"
    },
    "work_history": {
      "source_field": "work_history",
      "target_column": "work_experience",
      "required": false,
      "priority": 2,
      "validation": "jsonb"
    },
    "certs": {
      "source_field": "certs",
      "target_column": "certifications",
      "required": false,
      "priority": 3,
      "validation": "jsonb"
    },
    "career_objectives": {
      "source_field": "career_objectives",
      "target_column": "career_objectives",
      "required": false,
      "priority": 3,
      "validation": "string"
    },
    "salary_expectation_low": {
      "source_field": "salary_expectation_low",
      "target_column": "salary_expectation_low",
      "required": false,
      "priority": 3,
      "validation": "number"
    },
    "salary_expectation_high": {
      "source_field": "salary_expectation_high",
      "target_column": "salary_expectation_high",
      "required": false,
      "priority": 3,
      "validation": "number"
    },
    "preferred_location": {
      "source_field": "preferred_location",
      "target_column": "preferred_location",
      "required": false,
      "priority": 3,
      "validation": "string"
    },
    "preferred_industries": {
      "source_field": "preferred_industries",
      "target_column": "preferred_industries",
      "required": false,
      "priority": 3,
      "validation": "string"
    },
    "career_level": {
      "source_field": "career_level",
      "target_column": "career_level",
      "required": false,
      "priority": 2,
      "validation": "string"
    },
    "job_type": {
      "source_field": "job_type",
      "target_column": "job_type",
      "required": false,
      "priority": 3,
      "validation": "string"
    },
    "cv_summary": {
      "source_field": "cv_summary",
      "target_column": "notes",
      "required": false,
      "priority": 3,
      "validation": "string"
    },
    "availability_date": {
      "source_field": "availability_date",
      "target_column": "availability_date",
      "required": false,
      "priority": 3,
      "validation": "date"
    },
    "achievements": {
      "source_field": "achievements",
      "target_column": "achievements",
      "required": false,
      "priority": 3,
      "validation": "string"
    },
    "portfolio_url": {
      "source_field": "portfolio_url",
      "target_column": "portfolio_url",
      "required": false,
      "priority": 3,
      "validation": "url"
    },
    "technical_skills": {
      "source_field": "technical_skills",
      "target_column": "skills",
      "required": false,
      "priority": 3,
      "validation": "jsonb"
    },
    "soft_skills": {
      "source_field": "soft_skills",
      "target_column": "skills",
      "required": false,
      "priority": 3,
      "validation": "jsonb"
    },
    "professional_references": {
      "source_field": "professional_references",
      "target_column": "references",
      "required": false,
      "priority": 3,
      "validation": "jsonb"
    }
  }
}'::jsonb
WHERE config_name = 'default_cv_import_mapping';

-- Verify the update
DO $$
DECLARE
  mapping_count INTEGER;
BEGIN
  SELECT 
    COALESCE(jsonb_object_length(field_mappings->'candidates'), 0) +
    COALESCE(jsonb_object_length(field_mappings->'candidate_profiles'), 0)
  INTO mapping_count
  FROM ai_mapping_config
  WHERE config_name = 'default_cv_import_mapping';
  
  RAISE NOTICE '✅ Updated field_mappings with % total mappings', mapping_count;
END $$;

-- Add helpful comment
COMMENT ON COLUMN ai_mapping_config.field_mappings IS 'Complete field mapping: AI extracted field → database column. Includes validation rules and priority.';
