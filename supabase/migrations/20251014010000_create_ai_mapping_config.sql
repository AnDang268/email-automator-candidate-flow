-- =====================================================
-- AI MAPPING CONFIGURATION
-- =====================================================
-- Purpose: Configure AI auto-mapping after OCR
-- Features: Enable/disable, provider selection, field mapping rules
-- Date: 2025-10-14
-- =====================================================

-- 1. Create ai_mapping_config table
CREATE TABLE IF NOT EXISTS public.ai_mapping_config (
  -- Primary key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Basic settings
  enabled BOOLEAN NOT NULL DEFAULT false,
  name TEXT NOT NULL UNIQUE, -- Config name: 'default', 'candidate_import', etc.
  description TEXT,
  
  -- AI Provider settings
  ai_provider TEXT NOT NULL DEFAULT 'gemini', -- 'gemini', 'openai', 'azure', 'claude'
  ai_model TEXT, -- 'gemini-1.5-flash', 'gpt-4o-mini', etc.
  
  -- Trigger conditions
  auto_trigger BOOLEAN NOT NULL DEFAULT true, -- Auto-trigger sau OCR?
  min_ocr_confidence DECIMAL(5,2) DEFAULT 70.00, -- Chỉ trigger nếu OCR confidence >= này
  max_text_length INTEGER DEFAULT 10000, -- Giới hạn độ dài text để mapping
  
  -- Field mapping rules
  fields_to_map JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- Example:
  -- [
  --   {"field": "ho_ten", "required": true, "priority": 1},
  --   {"field": "so_dien_thoai", "required": true, "priority": 2},
  --   {"field": "email", "required": false, "priority": 3}
  -- ]
  
  -- AI Prompt configuration
  system_prompt TEXT,
  user_prompt_template TEXT,
  
  -- Validation rules
  validate_before_apply BOOLEAN DEFAULT true, -- User phải review trước khi apply
  confidence_threshold DECIMAL(5,2) DEFAULT 80.00, -- AI confidence threshold
  
  -- Fallback behavior
  fallback_to_manual BOOLEAN DEFAULT true, -- Nếu AI fail, cho user nhập manual
  
  -- Performance settings
  timeout_seconds INTEGER DEFAULT 30,
  retry_on_failure BOOLEAN DEFAULT true,
  max_retries INTEGER DEFAULT 2,
  
  -- Statistics
  total_mappings INTEGER DEFAULT 0,
  successful_mappings INTEGER DEFAULT 0,
  failed_mappings INTEGER DEFAULT 0,
  avg_confidence DECIMAL(5,2) DEFAULT 0.00,
  avg_processing_time INTEGER DEFAULT 0, -- milliseconds
  
  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

-- 2. Create indexes
CREATE INDEX idx_ai_mapping_config_enabled ON public.ai_mapping_config(enabled);
CREATE INDEX idx_ai_mapping_config_name ON public.ai_mapping_config(name);
CREATE INDEX idx_ai_mapping_config_provider ON public.ai_mapping_config(ai_provider);

-- 3. Enable RLS
ALTER TABLE public.ai_mapping_config ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies
-- Admin full access
CREATE POLICY "Admin full access to ai_mapping_config"
  ON public.ai_mapping_config
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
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
  p_config_id UUID,
  p_success BOOLEAN,
  p_confidence DECIMAL,
  p_processing_time INTEGER
)
RETURNS void AS $$
BEGIN
  UPDATE public.ai_mapping_config
  SET
    total_mappings = total_mappings + 1,
    successful_mappings = CASE WHEN p_success THEN successful_mappings + 1 ELSE successful_mappings END,
    failed_mappings = CASE WHEN NOT p_success THEN failed_mappings + 1 ELSE failed_mappings END,
    avg_confidence = CASE 
      WHEN p_success THEN 
        ROUND(((avg_confidence * successful_mappings + p_confidence) / (successful_mappings + 1))::numeric, 2)
      ELSE avg_confidence
    END,
    avg_processing_time = ROUND((avg_processing_time * total_mappings + p_processing_time) / (total_mappings + 1)),
    updated_at = NOW()
  WHERE id = p_config_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Function to get active AI mapping config
CREATE OR REPLACE FUNCTION get_active_ai_mapping_config()
RETURNS TABLE (
  id UUID,
  name TEXT,
  enabled BOOLEAN,
  ai_provider TEXT,
  ai_model TEXT,
  auto_trigger BOOLEAN,
  min_ocr_confidence DECIMAL,
  fields_to_map JSONB,
  validate_before_apply BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id,
    c.name,
    c.enabled,
    c.ai_provider,
    c.ai_model,
    c.auto_trigger,
    c.min_ocr_confidence,
    c.fields_to_map,
    c.validate_before_apply
  FROM public.ai_mapping_config c
  WHERE c.enabled = true
  LIMIT 1; -- Only return first enabled config
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. Insert default configuration
INSERT INTO public.ai_mapping_config (
  name,
  description,
  enabled,
  ai_provider,
  ai_model,
  auto_trigger,
  min_ocr_confidence,
  fields_to_map,
  system_prompt,
  user_prompt_template,
  validate_before_apply,
  confidence_threshold
) VALUES (
  'default',
  'Default AI mapping configuration for candidate import',
  false, -- Disabled by default
  'gemini',
  'gemini-1.5-flash',
  true, -- Auto-trigger after OCR
  70.00, -- Only if OCR confidence >= 70%
  '[
    {"field": "ho_ten", "required": true, "priority": 1, "description": "Họ và tên đầy đủ"},
    {"field": "so_dien_thoai", "required": true, "priority": 2, "description": "Số điện thoại"},
    {"field": "email", "required": false, "priority": 3, "description": "Địa chỉ email"},
    {"field": "gioi_tinh", "required": false, "priority": 4, "description": "Giới tính (Nam/Nữ)"},
    {"field": "ngay_sinh", "required": false, "priority": 5, "description": "Ngày sinh (DD/MM/YYYY)"},
    {"field": "dia_chi", "required": false, "priority": 6, "description": "Địa chỉ"},
    {"field": "trinh_do", "required": false, "priority": 7, "description": "Trình độ học vấn"},
    {"field": "kinh_nghiem", "required": false, "priority": 8, "description": "Số năm kinh nghiệm"}
  ]'::jsonb,
  'Bạn là AI assistant chuyên trích xuất thông tin ứng viên từ CV/hồ sơ. Nhiệm vụ: phân tích text và mapping vào các trường dữ liệu.',
  'Từ text sau đây, hãy trích xuất thông tin ứng viên và trả về JSON format:\n\n{text}\n\nCác trường cần mapping: {fields}',
  true, -- User must review before applying
  80.00 -- AI confidence >= 80% to auto-fill
) ON CONFLICT (name) DO NOTHING;

-- 9. Grant permissions
GRANT SELECT ON public.ai_mapping_config TO authenticated;
GRANT ALL ON public.ai_mapping_config TO service_role;

-- 10. Comments
COMMENT ON TABLE public.ai_mapping_config IS 'AI mapping configuration after OCR extraction';
COMMENT ON COLUMN public.ai_mapping_config.auto_trigger IS 'Automatically trigger AI mapping after OCR completes';
COMMENT ON COLUMN public.ai_mapping_config.min_ocr_confidence IS 'Minimum OCR confidence required to trigger AI mapping';
COMMENT ON COLUMN public.ai_mapping_config.fields_to_map IS 'Array of fields to extract and map';
COMMENT ON COLUMN public.ai_mapping_config.validate_before_apply IS 'Require user review before applying mapped data';
COMMENT ON FUNCTION update_ai_mapping_stats IS 'Update statistics after each AI mapping operation';
COMMENT ON FUNCTION get_active_ai_mapping_config IS 'Get currently enabled AI mapping configuration';
