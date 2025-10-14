-- ================================================================
-- Migration: Insert AI Mapping Configuration for CV Import
-- ================================================================
-- Date: 2025-01-14
-- Purpose: Configure AI-powered field mapping from CV text to database
-- Tables: candidates, candidate_profiles, documents, applications
-- ================================================================

-- Insert default AI mapping configuration
INSERT INTO public.ai_mapping_config (
  config_name,
  description,
  enabled,
  field_mappings,
  system_prompt,
  extraction_prompt_template,
  trigger_conditions,
  validation_rules,
  fallback_strategy,
  ai_provider_preference,
  total_mappings,
  successful_mappings,
  failed_mappings,
  avg_confidence_score,
  last_used_at,
  created_at,
  updated_at
) VALUES (
  'CV Import - Auto Mapping',
  'AI-powered automatic field mapping from CV text to candidates and candidate_profiles tables',
  true, -- enabled by default
  
  -- ============================================================
  -- FIELD MAPPINGS (JSONB)
  -- ============================================================
  '{
    "candidates": {
      "full_name": {
        "source_fields": ["name", "fullName", "họ_tên", "họ_và_tên", "tên_đầy_đủ"],
        "ai_prompt": "Extract the full name of the candidate. Return full Vietnamese or English name.",
        "required": true,
        "type": "string",
        "max_length": 255,
        "validation": "non_empty_string",
        "example": "Nguyễn Văn An",
        "fallback_regex": "(?:Họ và tên|Họ tên|Name|Full Name)[:\\s]+([A-ZÀ-Ỹ][a-zà-ỹ]+(?: [A-ZÀ-Ỹ][a-zà-ỹ]+)*)"
      },
      "email": {
        "source_fields": ["email", "mail", "e-mail", "gmail", "contact_email"],
        "ai_prompt": "Extract email address. Must be valid email format.",
        "required": true,
        "type": "string",
        "validation": "email_format",
        "example": "nguyenvanan@gmail.com",
        "fallback_regex": "[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}"
      },
      "phone": {
        "source_fields": ["phone", "mobile", "telephone", "điện_thoại", "sđt", "di_động"],
        "ai_prompt": "Extract phone number. Vietnamese format: 0xxx-xxx-xxx or +84xxx-xxx-xxx or 10-11 digits.",
        "required": false,
        "type": "string",
        "validation": "phone_format",
        "example": "0912345678",
        "fallback_regex": "(?:\\+84|0)\\d{9,10}"
      },
      "address": {
        "source_fields": ["address", "location", "địa_chỉ", "nơi_ở"],
        "ai_prompt": "Extract current address or location. Include district and city if available.",
        "required": false,
        "type": "string",
        "max_length": 500,
        "example": "123 Nguyễn Huệ, Quận 1, TP.HCM"
      },
      "linkedin_url": {
        "source_fields": ["linkedin", "linkedin_url", "profile_url", "social"],
        "ai_prompt": "Extract LinkedIn profile URL if mentioned.",
        "required": false,
        "type": "string",
        "validation": "url_format",
        "example": "https://linkedin.com/in/nguyenvanan",
        "fallback_regex": "(?:https?:\\/\\/)?(?:www\\.)?linkedin\\.com\\/in\\/[a-zA-Z0-9-]+"
      },
      "gender": {
        "source_fields": ["gender", "sex", "giới_tính"],
        "ai_prompt": "Extract gender. Return: Male, Female, or Other. If not explicitly stated, infer from Vietnamese name patterns.",
        "required": false,
        "type": "enum",
        "enum_values": ["Male", "Female", "Other"],
        "example": "Male"
      }
    },
    
    "candidate_profiles": {
      "birthday": {
        "source_fields": ["birthday", "dob", "date_of_birth", "ngày_sinh", "sinh_nhật"],
        "ai_prompt": "Extract date of birth. Return in format YYYY-MM-DD or null if not found.",
        "required": false,
        "type": "date",
        "validation": "date_format",
        "example": "1995-03-15",
        "fallback_regex": "(?:Ngày sinh|Date of Birth|DOB)[:\\s]+([0-9]{1,2}[\\/\\-][0-9]{1,2}[\\/\\-][0-9]{4})"
      },
      "marital_status": {
        "source_fields": ["marital_status", "tình_trạng_hôn_nhân", "hôn_nhân"],
        "ai_prompt": "Extract marital status. Return: Single, Married, Divorced, or null.",
        "required": false,
        "type": "enum",
        "enum_values": ["Single", "Married", "Divorced", "Widowed"],
        "example": "Single"
      },
      "nationality": {
        "source_fields": ["nationality", "quốc_tịch", "citizenship"],
        "ai_prompt": "Extract nationality. Default to Vietnamese if not stated.",
        "required": false,
        "type": "string",
        "default_value": "Vietnamese",
        "example": "Vietnamese"
      },
      "salary_expectation_low": {
        "source_fields": ["salary", "expected_salary", "mức_lương_mong_muốn", "salary_range"],
        "ai_prompt": "Extract minimum salary expectation in VND. Convert to number (no commas). Return null if not found.",
        "required": false,
        "type": "numeric",
        "example": 15000000,
        "fallback_regex": "(?:Mức lương|Salary)[:\\s]+([0-9,]+)"
      },
      "salary_expectation_high": {
        "source_fields": ["salary", "expected_salary", "mức_lương_mong_muốn", "salary_range"],
        "ai_prompt": "Extract maximum salary expectation in VND. Convert to number (no commas). Return null if not found.",
        "required": false,
        "type": "numeric",
        "example": 20000000
      },
      "experience_years": {
        "source_fields": ["experience", "kinh_nghiệm", "years_of_experience", "work_experience"],
        "ai_prompt": "Calculate total years of work experience from CV. Sum all job durations. Return integer or 0.",
        "required": false,
        "type": "integer",
        "default_value": 0,
        "example": 5
      },
      "career_level": {
        "source_fields": ["position", "level", "title", "chức_vụ", "cấp_bậc"],
        "ai_prompt": "Determine career level based on job titles and experience. Return one of: entry_level, junior, mid_level, senior, manager, director, executive.",
        "required": false,
        "type": "enum",
        "enum_values": ["entry_level", "junior", "mid_level", "senior", "manager", "director", "executive"],
        "example": "senior"
      },
      "job_type": {
        "source_fields": ["job_type", "employment_type", "loại_hình_công_việc"],
        "ai_prompt": "Extract preferred job type. Return one of: full_time, part_time, contract, freelance, internship.",
        "required": false,
        "type": "enum",
        "enum_values": ["full_time", "part_time", "contract", "freelance", "internship"],
        "default_value": "full_time",
        "example": "full_time"
      },
      "preferred_location": {
        "source_fields": ["location", "work_location", "địa_điểm_làm_việc", "nơi_làm_việc"],
        "ai_prompt": "Extract preferred work location or city.",
        "required": false,
        "type": "string",
        "example": "TP. Hồ Chí Minh"
      },
      "preferred_industries": {
        "source_fields": ["industry", "industries", "ngành_nghề", "lĩnh_vực"],
        "ai_prompt": "Extract preferred industries or sectors. Comma-separated if multiple.",
        "required": false,
        "type": "text",
        "example": "IT, Finance, Banking"
      },
      "career_objectives": {
        "source_fields": ["objective", "career_objective", "mục_tiêu_nghề_nghiệp", "career_goal"],
        "ai_prompt": "Extract career objectives or goals section from CV.",
        "required": false,
        "type": "text",
        "max_length": 2000,
        "example": "Seeking a challenging position in software development..."
      },
      "language_skills": {
        "source_fields": ["languages", "language_skills", "ngoại_ngữ", "foreign_languages"],
        "ai_prompt": "Extract language skills as JSON object with language name as key and proficiency level as value. Example: {\"English\": \"Fluent\", \"IELTS\": 7.5, \"Japanese\": \"Basic\"}",
        "required": false,
        "type": "jsonb",
        "example": "{\"English\": \"Fluent\", \"IELTS\": 7.5}",
        "schema": {
          "type": "object",
          "properties": {
            "language_name": {"type": "string"},
            "proficiency": {"type": ["string", "number"]}
          }
        }
      },
      "certs": {
        "source_fields": ["certifications", "certificates", "chứng_chỉ", "bằng_cấp"],
        "ai_prompt": "Extract certifications and certificates as JSON array. Each item should be a string with cert name and year if available. Example: [\"ACCA (F1-F7) - 2020\", \"AWS Certified Solutions Architect - 2022\"]",
        "required": false,
        "type": "jsonb",
        "example": "[\"PMP - 2023\", \"IELTS 7.5 - 2022\"]",
        "schema": {
          "type": "array",
          "items": {"type": "string"}
        }
      },
      "education": {
        "source_fields": ["education", "học_vấn", "academic", "schools"],
        "ai_prompt": "Extract education history as JSON array. Each item should have: school, degree, major, year_graduated. Example: [{\"school\": \"ĐH Bách Khoa\", \"degree\": \"Bachelor\", \"major\": \"Computer Science\", \"year_graduated\": 2020}]",
        "required": false,
        "type": "jsonb",
        "example": "[{\"school\": \"ĐH Kinh Tế\", \"degree\": \"Bachelor\", \"major\": \"Finance\", \"year_graduated\": 2018}]",
        "schema": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "school": {"type": "string"},
              "degree": {"type": "string"},
              "major": {"type": "string"},
              "year_graduated": {"type": "integer"}
            }
          }
        }
      }
    },
    
    "documents": {
      "metadata": {
        "ai_prompt": "Extract document metadata like file type, pages, quality assessment.",
        "type": "jsonb",
        "auto_generated": true
      }
    }
  }'::jsonb,
  
  -- ============================================================
  -- SYSTEM PROMPT (for AI Provider)
  -- ============================================================
  'You are an expert CV/Resume data extraction assistant specializing in Vietnamese and English documents.

Your task is to extract structured information from CV text and map it to database fields.

INSTRUCTIONS:
1. Extract information EXACTLY as it appears in the CV
2. For Vietnamese names: Preserve proper capitalization (e.g., "Nguyễn Văn An")
3. For dates: Return in YYYY-MM-DD format
4. For numbers: Remove commas and currency symbols, return pure numbers
5. For JSON fields: Return valid JSON structure matching the provided schema
6. If information is not found: Return null (not empty string)
7. Be conservative: Only extract if you are confident (>70% confidence)
8. Infer gender from Vietnamese name patterns if not explicitly stated:
   - Common male names: Văn, Hữu, Đức, Anh, Duy, etc.
   - Common female names: Thị, Thu, Hương, Hà, Linh, etc.

QUALITY REQUIREMENTS:
- Email: Must be valid format with @ and domain
- Phone: Must be Vietnamese format (10-11 digits starting with 0 or +84)
- Career level: Infer from job titles (e.g., "Senior Developer" → "senior", "Manager" → "manager")
- Experience years: Calculate by summing duration of all jobs listed

LANGUAGE SKILLS EXTRACTION:
- Look for: "English: Fluent", "IELTS 7.5", "TOEIC 850", "日本語 N2"
- Format as: {"English": "Fluent", "IELTS": 7.5, "Japanese": "N2"}

EDUCATION EXTRACTION:
- Extract school name, degree type, major, and graduation year
- Common Vietnamese universities: Bách Khoa, Kinh Tế, Ngoại Thương, FPT, etc.
- Common degrees: Bachelor, Master, MBA, PhD, Associate

Return only valid, structured data that matches the field schema.',

  -- ============================================================
  -- EXTRACTION PROMPT TEMPLATE
  -- ============================================================
  'Extract the following information from this CV text:

CV TEXT:
"""
{{cv_text}}
"""

REQUIRED FIELDS:
{{field_list}}

OUTPUT FORMAT:
Return a valid JSON object with the extracted data. Use null for missing information.

Example output structure:
{
  "full_name": "Nguyễn Văn An",
  "email": "nguyenvanan@gmail.com",
  "phone": "0912345678",
  "experience_years": 5,
  "career_level": "senior",
  "language_skills": {"English": "Fluent", "IELTS": 7.5},
  "education": [
    {
      "school": "ĐH Bách Khoa TP.HCM",
      "degree": "Bachelor",
      "major": "Computer Science",
      "year_graduated": 2018
    }
  ]
}

IMPORTANT: Return ONLY the JSON object, no explanations or markdown formatting.',

  -- ============================================================
  -- TRIGGER CONDITIONS
  -- ============================================================
  '{
    "enable_ai_mapping": true,
    "min_confidence_score": 0.7,
    "fallback_to_regex": true,
    "required_fields": ["full_name", "email"],
    "skip_if_all_fields_empty": true,
    "auto_validate_after_extraction": true,
    "retry_on_failure": true,
    "max_retries": 2
  }'::jsonb,
  
  -- ============================================================
  -- VALIDATION RULES
  -- ============================================================
  '{
    "email": {
      "regex": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
      "error_message": "Invalid email format"
    },
    "phone": {
      "regex": "^(\\+84|0)\\d{9,10}$",
      "error_message": "Invalid Vietnamese phone number format"
    },
    "birthday": {
      "regex": "^\\d{4}-\\d{2}-\\d{2}$",
      "min_year": 1950,
      "max_year": 2010,
      "error_message": "Invalid date format or unrealistic birth year"
    },
    "salary_expectation_low": {
      "min_value": 1000000,
      "max_value": 100000000,
      "error_message": "Salary must be between 1M and 100M VND"
    },
    "salary_expectation_high": {
      "min_value": 1000000,
      "max_value": 100000000,
      "error_message": "Salary must be between 1M and 100M VND"
    },
    "experience_years": {
      "min_value": 0,
      "max_value": 50,
      "error_message": "Experience must be between 0 and 50 years"
    },
    "career_level": {
      "allowed_values": ["entry_level", "junior", "mid_level", "senior", "manager", "director", "executive"],
      "error_message": "Invalid career level"
    },
    "job_type": {
      "allowed_values": ["full_time", "part_time", "contract", "freelance", "internship"],
      "error_message": "Invalid job type"
    }
  }'::jsonb,
  
  -- ============================================================
  -- FALLBACK STRATEGY
  -- ============================================================
  '{
    "use_regex_fallback": true,
    "use_filename_fallback": true,
    "use_default_values": true,
    "skip_field_on_low_confidence": true,
    "min_fallback_confidence": 0.5
  }'::jsonb,
  
  -- ============================================================
  -- AI PROVIDER PREFERENCE
  -- ============================================================
  '{
    "preferred_provider": "auto",
    "provider_priority": ["openai", "anthropic", "google", "local"],
    "model_preference": {
      "openai": "gpt-4o-mini",
      "anthropic": "claude-3-5-sonnet-20241022",
      "google": "gemini-1.5-flash"
    },
    "fallback_on_error": true,
    "timeout_seconds": 30
  }'::jsonb,
  
  -- ============================================================
  -- STATISTICS (Initial values)
  -- ============================================================
  0,    -- total_mappings
  0,    -- successful_mappings
  0,    -- failed_mappings
  0.0,  -- avg_confidence_score
  NULL, -- last_used_at
  now(), -- created_at
  now()  -- updated_at
)
ON CONFLICT (config_name) DO UPDATE
SET 
  field_mappings = EXCLUDED.field_mappings,
  system_prompt = EXCLUDED.system_prompt,
  extraction_prompt_template = EXCLUDED.extraction_prompt_template,
  trigger_conditions = EXCLUDED.trigger_conditions,
  validation_rules = EXCLUDED.validation_rules,
  fallback_strategy = EXCLUDED.fallback_strategy,
  ai_provider_preference = EXCLUDED.ai_provider_preference,
  updated_at = now();

-- ================================================================
-- Add helpful comments
-- ================================================================
COMMENT ON COLUMN ai_mapping_config.field_mappings IS 'JSONB structure defining how to map CV text fields to database columns for candidates, candidate_profiles, and documents tables';
COMMENT ON COLUMN ai_mapping_config.system_prompt IS 'System prompt instructing AI how to extract and format CV data';
COMMENT ON COLUMN ai_mapping_config.extraction_prompt_template IS 'Template for extraction prompt with placeholders for cv_text and field_list';
COMMENT ON COLUMN ai_mapping_config.trigger_conditions IS 'Conditions to trigger AI mapping (confidence thresholds, required fields, etc)';
COMMENT ON COLUMN ai_mapping_config.validation_rules IS 'Regex patterns and constraints for validating extracted data';
COMMENT ON COLUMN ai_mapping_config.fallback_strategy IS 'Strategy when AI extraction fails (use regex, filename, defaults)';
COMMENT ON COLUMN ai_mapping_config.ai_provider_preference IS 'AI provider selection and model preferences';

-- ================================================================
-- Verification Query
-- ================================================================
-- Run this to verify the migration worked:
-- SELECT config_name, enabled, 
--        jsonb_pretty(field_mappings->'candidates'),
--        total_mappings, successful_mappings 
-- FROM ai_mapping_config 
-- WHERE config_name = 'CV Import - Auto Mapping';

-- ================================================================
-- USAGE NOTES
-- ================================================================
-- 1. This config is used by enhancedPDFImportFixService.ts during CV import
-- 2. AI will extract fields based on field_mappings definitions
-- 3. Validation rules are checked before inserting to database
-- 4. Statistics are updated after each successful/failed mapping
-- 5. Admin can enable/disable AI mapping via UI (SystemAdmin → OCR tab)
-- ================================================================
