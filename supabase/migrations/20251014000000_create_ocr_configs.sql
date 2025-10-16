-- =====================================================
-- OCR CONFIGURATION SYSTEM
-- =====================================================
-- Purpose: Store OCR provider configurations in database
-- Features: Multiple providers, CRUD, RLS, audit trail
-- Date: 2025-10-14
-- =====================================================

-- 1. Create ocr_configs table
CREATE TABLE IF NOT EXISTS public.ocr_configs (
  -- Primary key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Provider information
  provider_name TEXT NOT NULL, -- 'tesseract', 'ocr_space', 'google_vision', 'azure', etc.
  display_name TEXT NOT NULL,
  description TEXT,
  
  -- Configuration
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Example for OCR.space:
  -- {
  --   "apiKey": "K87989264488957",
  --   "endpoint": "https://api.ocr.space/parse/image",
  --   "engine": "2",
  --   "language": "vie",
  --   "scale": true,
  --   "detectOrientation": true,
  --   "monthlyLimit": 25000
  -- }
  
  -- Status
  enabled BOOLEAN NOT NULL DEFAULT true,
  is_default BOOLEAN NOT NULL DEFAULT false, -- Primary OCR provider
  
  -- Priority (lower = higher priority for fallback chain)
  priority INTEGER NOT NULL DEFAULT 100,
  
  -- Performance metrics
  success_rate DECIMAL(5,2) DEFAULT 0.00, -- Percentage
  avg_processing_time INTEGER DEFAULT 0, -- milliseconds
  total_requests INTEGER DEFAULT 0,
  failed_requests INTEGER DEFAULT 0,
  
  -- Usage tracking
  current_month_usage INTEGER DEFAULT 0,
  usage_month TEXT, -- Format: "2025-10"
  
  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  
  -- Constraints
  CONSTRAINT valid_success_rate CHECK (success_rate >= 0 AND success_rate <= 100),
  CONSTRAINT valid_priority CHECK (priority >= 0),
  CONSTRAINT unique_provider_name UNIQUE(provider_name)
);

-- 2. Create indexes
CREATE INDEX idx_ocr_configs_enabled ON public.ocr_configs(enabled);
CREATE INDEX idx_ocr_configs_priority ON public.ocr_configs(priority);
CREATE INDEX idx_ocr_configs_is_default ON public.ocr_configs(is_default);
CREATE INDEX idx_ocr_configs_provider ON public.ocr_configs(provider_name);

-- 3. Enable RLS
ALTER TABLE public.ocr_configs ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies
-- Admin can do everything
CREATE POLICY "Admin full access to ocr_configs"
  ON public.ocr_configs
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

-- All authenticated users can read enabled configs
CREATE POLICY "Authenticated users can read enabled ocr_configs"
  ON public.ocr_configs
  FOR SELECT
  TO authenticated
  USING (enabled = true);

-- 5. Updated_at trigger
CREATE OR REPLACE FUNCTION update_ocr_configs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_ocr_configs_updated_at
  BEFORE UPDATE ON public.ocr_configs
  FOR EACH ROW
  EXECUTE FUNCTION update_ocr_configs_updated_at();

-- 6. Function to update usage stats
CREATE OR REPLACE FUNCTION update_ocr_usage_stats(
  p_config_id UUID,
  p_success BOOLEAN,
  p_processing_time INTEGER
)
RETURNS void AS $$
DECLARE
  current_month TEXT;
BEGIN
  current_month := TO_CHAR(NOW(), 'YYYY-MM');
  
  UPDATE public.ocr_configs
  SET
    total_requests = total_requests + 1,
    failed_requests = CASE WHEN p_success THEN failed_requests ELSE failed_requests + 1 END,
    success_rate = ROUND(
      ((total_requests * success_rate + CASE WHEN p_success THEN 100 ELSE 0 END) / (total_requests + 1))::numeric,
      2
    ),
    avg_processing_time = ROUND((avg_processing_time * total_requests + p_processing_time) / (total_requests + 1)),
    current_month_usage = CASE 
      WHEN usage_month = current_month THEN current_month_usage + 1
      ELSE 1
    END,
    usage_month = current_month,
    updated_at = NOW()
  WHERE id = p_config_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Function to get active OCR provider chain
CREATE OR REPLACE FUNCTION get_active_ocr_providers()
RETURNS TABLE (
  id UUID,
  provider_name TEXT,
  display_name TEXT,
  config JSONB,
  priority INTEGER,
  is_default BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id,
    c.provider_name,
    c.display_name,
    c.config,
    c.priority,
    c.is_default
  FROM public.ocr_configs c
  WHERE c.enabled = true
  ORDER BY c.priority ASC, c.is_default DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. Insert default configurations
INSERT INTO public.ocr_configs (
  provider_name,
  display_name,
  description,
  config,
  enabled,
  is_default,
  priority
) VALUES
  -- Tesseract (Tier 1 - Always first)
  (
    'tesseract',
    'Tesseract.js',
    'Client-side OCR, FREE & unlimited, best for clear scans',
    '{
      "language": "vie",
      "scale": 4.0,
      "detectOrientation": true,
      "confidenceThreshold": 70
    }'::jsonb,
    true,
    true,
    10
  ),
  -- OCR.space (Tier 2 - Fallback)
  (
    'ocr_space',
    'OCR.space API',
    'Cloud OCR API, FREE 25k/month, excellent for Vietnamese',
    '{
      "apiKey": "",
      "endpoint": "https://api.ocr.space/parse/image",
      "engine": "2",
      "language": "vie",
      "scale": true,
      "detectOrientation": true,
      "monthlyLimit": 25000
    }'::jsonb,
    false,
    false,
    20
  ),
  -- Google Cloud Vision (Tier 3 - Premium, disabled by default)
  (
    'google_vision',
    'Google Cloud Vision',
    'Premium OCR, paid service, highest accuracy',
    '{
      "apiKey": "",
      "endpoint": "https://vision.googleapis.com/v1/images:annotate",
      "features": ["TEXT_DETECTION"],
      "languageHints": ["vi"]
    }'::jsonb,
    false,
    false,
    30
  )
ON CONFLICT (provider_name) DO NOTHING;

-- 9. Grant permissions
GRANT SELECT ON public.ocr_configs TO authenticated;
GRANT ALL ON public.ocr_configs TO service_role;

-- 10. Comments
COMMENT ON TABLE public.ocr_configs IS 'OCR provider configurations with CRUD support';
COMMENT ON COLUMN public.ocr_configs.provider_name IS 'Unique identifier for OCR provider';
COMMENT ON COLUMN public.ocr_configs.config IS 'JSONB configuration specific to each provider';
COMMENT ON COLUMN public.ocr_configs.priority IS 'Lower number = higher priority in fallback chain';
COMMENT ON COLUMN public.ocr_configs.is_default IS 'Primary OCR provider (Tier 1)';
COMMENT ON FUNCTION update_ocr_usage_stats IS 'Update statistics after each OCR operation';
COMMENT ON FUNCTION get_active_ocr_providers IS 'Get enabled providers in priority order';
