-- ================================================================
-- AI MAPPING CONFIGURATION FOR CV IMPORT
-- ================================================================
-- Purpose: Configure AI-powered field mapping from CV text to database
-- Tables: candidates, candidate_profiles
-- Features: Enable/disable, AI provider selection, field mapping rules
-- Date: 2025-10-14 (Updated: 2025-10-14)
-- ================================================================

-- 1. Create ai_mapping_config table
CREATE TABLE IF NOT EXISTS public.ai_mapping_config (
  -- Primary key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Basic settings
  config_name TEXT NOT NULL UNIQUE, -- 'CV Import - Auto Mapping'
  description TEXT,
  enabled BOOLEAN NOT NULL DEFAULT false,
  
  -- Field mappings (JSONB) - Maps CV text fields to database columns
  field_mappings JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Structure: {"candidates": {...}, "candidate_profiles": {...}}
  
  -- AI Prompt configuration
  system_prompt TEXT, -- System-level instructions for AI
  extraction_prompt_template TEXT, -- Template with {{cv_text}} and {{field_list}} placeholders
  
  -- Trigger conditions (JSONB)
  trigger_conditions JSONB DEFAULT '{}'::jsonb,
  -- Structure: {"enable_ai_mapping": true, "min_confidence_score": 0.7, ...}
  
  -- Validation rules (JSONB)
  validation_rules JSONB DEFAULT '{}'::jsonb,
  -- Structure: {"email": {"regex": "...", "error_message": "..."}, ...}
  
  -- Fallback strategy (JSONB)
  fallback_strategy JSONB DEFAULT '{}'::jsonb,
  -- Structure: {"use_regex_fallback": true, "use_filename_fallback": true, ...}
  
  -- AI Provider preference (JSONB)
  ai_provider_preference JSONB DEFAULT '{}'::jsonb,
  -- Structure: {"preferred_provider": "auto", "provider_priority": [...], ...}
  
  -- Statistics
  total_mappings INTEGER DEFAULT 0,
  successful_mappings INTEGER DEFAULT 0,
  failed_mappings INTEGER DEFAULT 0,
  avg_confidence_score DECIMAL(5,4) DEFAULT 0.0000,
  last_used_at TIMESTAMPTZ,
  
  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

-- 2. Create indexes
CREATE INDEX IF NOT EXISTS idx_ai_mapping_config_enabled ON public.ai_mapping_config(enabled);
CREATE INDEX IF NOT EXISTS idx_ai_mapping_config_name ON public.ai_mapping_config(config_name);

-- 3. Enable RLS
ALTER TABLE public.ai_mapping_config ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies
-- Admin full access
CREATE POLICY "Admin full access to ai_mapping_config"
  ON public.ai_mapping_config
  FOR ALL
  TO authenticated
  USING (
    auth.jwt() ->> 'role' = 'admin'
    OR auth.jwt() ->> 'email' = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
  )
  WITH CHECK (
    auth.jwt() ->> 'role' = 'admin'
    OR auth.jwt() ->> 'email' = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
  );

-- Authenticated users can read enabled configs
CREATE POLICY "Authenticated users can read enabled ai_mapping_config"
  ON public.ai_mapping_config
  FOR SELECT
  TO authenticated
  USING (enabled = true);

-- 5. Updated_at trigger
CREATE OR REPLACE FUNCTION update_ai_mapping_config_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_ai_mapping_config_updated_at
  BEFORE UPDATE ON public.ai_mapping_config
  FOR EACH ROW
  EXECUTE FUNCTION update_ai_mapping_config_updated_at();

-- 6. Function to update mapping statistics
CREATE OR REPLACE FUNCTION update_ai_mapping_stats(
  p_config_name TEXT,
  p_success BOOLEAN,
  p_confidence DECIMAL,
  p_processing_time INTEGER DEFAULT NULL
)
RETURNS void AS $$
BEGIN
  UPDATE public.ai_mapping_config
  SET
    total_mappings = total_mappings + 1,
    successful_mappings = CASE WHEN p_success THEN successful_mappings + 1 ELSE successful_mappings END,
    failed_mappings = CASE WHEN NOT p_success THEN failed_mappings + 1 ELSE failed_mappings END,
    avg_confidence_score = CASE 
      WHEN p_success AND p_confidence IS NOT NULL THEN 
        ROUND(((avg_confidence_score * successful_mappings + p_confidence) / (successful_mappings + 1))::numeric, 4)
      ELSE avg_confidence_score
    END,
    last_used_at = NOW(),
    updated_at = NOW()
  WHERE config_name = p_config_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Function to get active AI mapping config
CREATE OR REPLACE FUNCTION get_active_ai_mapping_config()
RETURNS TABLE (
  id UUID,
  config_name TEXT,
  enabled BOOLEAN,
  field_mappings JSONB,
  system_prompt TEXT,
  extraction_prompt_template TEXT,
  trigger_conditions JSONB,
  validation_rules JSONB,
  fallback_strategy JSONB,
  ai_provider_preference JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id,
    c.config_name,
    c.enabled,
    c.field_mappings,
    c.system_prompt,
    c.extraction_prompt_template,
    c.trigger_conditions,
    c.validation_rules,
    c.fallback_strategy,
    c.ai_provider_preference
  FROM public.ai_mapping_config c
  WHERE c.enabled = true
  ORDER BY c.created_at DESC
  LIMIT 1; -- Only return first enabled config
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. Insert comprehensive default configuration with 20 field mappings
-- This config maps 6 fields from candidates table and 14 fields from candidate_profiles table
INSERT INTO public.ai_mapping_config (
  config_name,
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
  last_used_at
) VALUES (
  'default_cv_import_mapping',
  true,
  '{
    "candidates": {
      "email": {
        "priority": 1,
        "required": true,
        "validation": "email",
        "extraction_hints": ["email", "e-mail", "thư điện tử", "liên hệ email"],
        "fallback": null
      },
      "phone": {
        "priority": 2,
        "required": true,
        "validation": "phone",
        "extraction_hints": ["phone", "telephone", "điện thoại", "số điện thoại", "mobile", "di động"],
        "fallback": null
      },
      "full_name": {
        "priority": 3,
        "required": true,
        "validation": "non_empty",
        "extraction_hints": ["full name", "họ tên", "tên", "name", "applicant name"],
        "fallback": null
      },
      "date_of_birth": {
        "priority": 4,
        "required": false,
        "validation": "date",
        "extraction_hints": ["date of birth", "DOB", "ngày sinh", "sinh ngày", "birthday"],
        "fallback": null
      },
      "address": {
        "priority": 5,
        "required": false,
        "validation": "text",
        "extraction_hints": ["address", "location", "địa chỉ", "nơi ở", "residence"],
        "fallback": null
      },
      "gender": {
        "priority": 6,
        "required": false,
        "validation": "enum",
        "allowed_values": ["male", "female", "other"],
        "extraction_hints": ["gender", "sex", "giới tính", "nam/nữ"],
        "fallback": "other"
      }
    },
    "candidate_profiles": {
      "current_position": {
        "priority": 7,
        "required": false,
        "validation": "text",
        "extraction_hints": ["current position", "job title", "vị trí hiện tại", "chức vụ"],
        "fallback": null
      },
      "current_company": {
        "priority": 8,
        "required": false,
        "validation": "text",
        "extraction_hints": ["current company", "employer", "công ty hiện tại", "nơi làm việc"],
        "fallback": null
      },
      "years_of_experience": {
        "priority": 9,
        "required": false,
        "validation": "numeric",
        "extraction_hints": ["years of experience", "experience", "số năm kinh nghiệm", "kinh nghiệm"],
        "fallback": 0
      },
      "education_level": {
        "priority": 10,
        "required": false,
        "validation": "text",
        "extraction_hints": ["education", "degree", "trình độ học vấn", "bằng cấp"],
        "fallback": null
      },
      "major": {
        "priority": 11,
        "required": false,
        "validation": "text",
        "extraction_hints": ["major", "field of study", "chuyên ngành", "ngành học"],
        "fallback": null
      },
      "skills": {
        "priority": 12,
        "required": false,
        "validation": "array",
        "extraction_hints": ["skills", "competencies", "kỹ năng", "năng lực"],
        "fallback": []
      },
      "certifications": {
        "priority": 13,
        "required": false,
        "validation": "array",
        "extraction_hints": ["certifications", "certificates", "chứng chỉ", "bằng cấp chuyên môn"],
        "fallback": []
      },
      "languages": {
        "priority": 14,
        "required": false,
        "validation": "array",
        "extraction_hints": ["languages", "language skills", "ngoại ngữ", "ngôn ngữ"],
        "fallback": []
      },
      "expected_salary": {
        "priority": 15,
        "required": false,
        "validation": "numeric",
        "extraction_hints": ["expected salary", "salary expectation", "mức lương mong muốn", "lương"],
        "fallback": null
      },
      "availability_date": {
        "priority": 16,
        "required": false,
        "validation": "date",
        "extraction_hints": ["availability", "start date", "ngày có thể bắt đầu", "thời gian bắt đầu"],
        "fallback": null
      },
      "linkedin_url": {
        "priority": 17,
        "required": false,
        "validation": "url",
        "extraction_hints": ["LinkedIn", "LinkedIn profile", "liên kết LinkedIn"],
        "fallback": null
      },
      "portfolio_url": {
        "priority": 18,
        "required": false,
        "validation": "url",
        "extraction_hints": ["portfolio", "website", "personal website", "trang cá nhân"],
        "fallback": null
      },
      "work_experience_json": {
        "priority": 19,
        "required": false,
        "validation": "json",
        "extraction_hints": ["work experience", "employment history", "kinh nghiệm làm việc", "lịch sử công việc"],
        "fallback": null
      },
      "notes": {
        "priority": 20,
        "required": false,
        "validation": "text",
        "extraction_hints": ["notes", "additional information", "ghi chú", "thông tin thêm"],
        "fallback": null
      }
    }
  }'::jsonb,
  'Bạn là một AI chuyên trích xuất thông tin ứng viên từ CV. Nhiệm vụ của bạn là đọc nội dung CV (từ OCR hoặc văn bản gốc) và trích xuất các thông tin chính xác theo cấu trúc JSON đã định nghĩa. Hãy tuân thủ các quy tắc validation và ưu tiên các trường bắt buộc. Nếu không tìm thấy thông tin, sử dụng giá trị fallback đã định nghĩa.',
  'Từ nội dung CV sau, hãy trích xuất các thông tin theo cấu trúc JSON:

CV Content:
{ocr_text}

Trích xuất các trường sau (theo độ ưu tiên):
{field_list}

Trả về kết quả dưới dạng JSON với format:
{
  "candidates": { ... },
  "candidate_profiles": { ... },
  "confidence": 0.95,
  "extraction_notes": "..."
}',
  '{
    "min_ocr_confidence": 0.7,
    "auto_trigger": true,
    "trigger_on_import": true,
    "trigger_on_email_attachment": false,
    "skip_if_fields_exist": true
  }'::jsonb,
  '{
    "email": {
      "pattern": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
      "required": true
    },
    "phone": {
      "pattern": "^[0-9+\\-\\s()]{8,15}$",
      "required": true
    },
    "date_of_birth": {
      "format": "YYYY-MM-DD",
      "min_age": 18,
      "max_age": 65
    },
    "years_of_experience": {
      "min": 0,
      "max": 50
    },
    "expected_salary": {
      "min": 0,
      "currency": "VND"
    }
  }'::jsonb,
  '{
    "on_ai_failure": "manual_review",
    "on_validation_failure": "use_fallback",
    "on_partial_extraction": "save_available_fields",
    "retry_count": 2,
    "timeout_seconds": 30
  }'::jsonb,
  '{
    "primary": {
      "provider": "openai",
      "model": "gpt-4o-mini",
      "temperature": 0.1,
      "max_tokens": 2000
    },
    "fallback": {
      "provider": "anthropic",
      "model": "claude-3-haiku-20240307",
      "temperature": 0.1,
      "max_tokens": 2000
    },
    "alternative": {
      "provider": "gemini",
      "model": "gemini-pro",
      "temperature": 0.1,
      "max_tokens": 2000
    }
  }'::jsonb,
  0,
  0,
  0,
  0.0000,
  NULL
);

-- 9. Grant permissions
GRANT SELECT ON public.ai_mapping_config TO authenticated;
GRANT ALL ON public.ai_mapping_config TO service_role;

-- 10. Comments
COMMENT ON TABLE public.ai_mapping_config IS 'AI mapping configuration for CV import - maps 20 fields from candidates and candidate_profiles tables';
COMMENT ON COLUMN public.ai_mapping_config.config_name IS 'Unique name identifier for the configuration';
COMMENT ON COLUMN public.ai_mapping_config.enabled IS 'Whether this configuration is active';
COMMENT ON COLUMN public.ai_mapping_config.field_mappings IS 'JSONB object defining field extraction rules for candidates and candidate_profiles tables';
COMMENT ON COLUMN public.ai_mapping_config.system_prompt IS 'System prompt for AI to understand the extraction task';
COMMENT ON COLUMN public.ai_mapping_config.extraction_prompt_template IS 'Template for generating extraction prompts with OCR text';
COMMENT ON COLUMN public.ai_mapping_config.trigger_conditions IS 'Conditions for when AI mapping should automatically trigger';
COMMENT ON COLUMN public.ai_mapping_config.validation_rules IS 'Validation rules for extracted fields (regex, formats, ranges)';
COMMENT ON COLUMN public.ai_mapping_config.fallback_strategy IS 'Strategy for handling failures and errors';
COMMENT ON COLUMN public.ai_mapping_config.ai_provider_preference IS 'AI provider configuration with primary, fallback, and alternative options';
COMMENT ON COLUMN public.ai_mapping_config.total_mappings IS 'Total number of mapping operations performed';
COMMENT ON COLUMN public.ai_mapping_config.successful_mappings IS 'Number of successful mapping operations';
COMMENT ON COLUMN public.ai_mapping_config.failed_mappings IS 'Number of failed mapping operations';
COMMENT ON COLUMN public.ai_mapping_config.avg_confidence_score IS 'Average confidence score across successful mappings (0-1 scale)';
COMMENT ON COLUMN public.ai_mapping_config.last_used_at IS 'Timestamp of last usage';
COMMENT ON FUNCTION update_ai_mapping_stats IS 'Update statistics after each AI mapping operation - tracks success, failure, confidence';
COMMENT ON FUNCTION get_active_ai_mapping_config IS 'Get currently enabled AI mapping configuration for CV import';
