-- Add AI Provider Configurations to app_config table
-- This migration adds support for multiple AI providers (Gemini, OpenAI, Claude, etc.)

-- Insert AI provider configurations
INSERT INTO public.app_config (key, value, encrypted_value, description, category, data_type, is_encrypted, is_public, is_active) VALUES
  
  -- Active AI Provider Setting
  ('ai.active_provider', 'gemini', NULL, 'Currently active AI provider', 'ai', 'string', false, false, true),
  ('ai.fallback_enabled', 'true', NULL, 'Enable fallback to basic processing if AI fails', 'ai', 'boolean', false, false, true),
  
  -- Gemini AI Configuration
  ('ai.gemini.enabled', 'false', NULL, 'Enable Gemini AI provider', 'ai', 'boolean', false, false, false),
  ('ai.gemini.api_key', NULL, '', 'Gemini API key from Google AI Studio', 'ai', 'string', true, false, false),
  ('ai.gemini.endpoint', 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent', NULL, 'Gemini API endpoint URL', 'ai', 'string', false, false, true),
  ('ai.gemini.model', 'gemini-1.5-flash-latest', NULL, 'Gemini model name', 'ai', 'string', false, false, true),
  ('ai.gemini.temperature', '0.1', NULL, 'Gemini response creativity (0-2)', 'ai', 'number', false, false, true),
  ('ai.gemini.max_tokens', '8192', NULL, 'Gemini maximum response tokens', 'ai', 'number', false, false, true),
  ('ai.gemini.timeout_ms', '30000', NULL, 'Gemini request timeout in milliseconds', 'ai', 'number', false, false, true),
  
  -- OpenAI Configuration
  ('ai.openai.enabled', 'false', NULL, 'Enable OpenAI provider', 'ai', 'boolean', false, false, false),
  ('ai.openai.api_key', NULL, '', 'OpenAI API key', 'ai', 'string', true, false, false),
  ('ai.openai.endpoint', 'https://api.openai.com/v1/chat/completions', NULL, 'OpenAI API endpoint URL', 'ai', 'string', false, false, true),
  ('ai.openai.model', 'gpt-3.5-turbo', NULL, 'OpenAI model name', 'ai', 'string', false, false, true),
  ('ai.openai.temperature', '0.1', NULL, 'OpenAI response creativity (0-2)', 'ai', 'number', false, false, true),
  ('ai.openai.max_tokens', '4096', NULL, 'OpenAI maximum response tokens', 'ai', 'number', false, false, true),
  ('ai.openai.timeout_ms', '30000', NULL, 'OpenAI request timeout in milliseconds', 'ai', 'number', false, false, true),
  
  -- Claude AI Configuration  
  ('ai.claude.enabled', 'false', NULL, 'Enable Claude AI provider', 'ai', 'boolean', false, false, false),
  ('ai.claude.api_key', NULL, '', 'Claude API key from Anthropic', 'ai', 'string', true, false, false),
  ('ai.claude.endpoint', 'https://api.anthropic.com/v1/messages', NULL, 'Claude API endpoint URL', 'ai', 'string', false, false, true),
  ('ai.claude.model', 'claude-3-sonnet-20240229', NULL, 'Claude model name', 'ai', 'string', false, false, true),
  ('ai.claude.temperature', '0.1', NULL, 'Claude response creativity (0-1)', 'ai', 'number', false, false, true),
  ('ai.claude.max_tokens', '4096', NULL, 'Claude maximum response tokens', 'ai', 'number', false, false, true),
  ('ai.claude.timeout_ms', '30000', NULL, 'Claude request timeout in milliseconds', 'ai', 'number', false, false, true),
  
  -- AI Feature Settings
  ('ai.smart_composer.enabled', 'true', NULL, 'Enable AI Smart Email Composer', 'ai', 'boolean', false, false, true),
  ('ai.sharelink_processor.enabled', 'true', NULL, 'Enable AI ShareLink Processor', 'ai', 'boolean', false, false, true),
  ('ai.cv_parser.enabled', 'true', NULL, 'Enable AI CV Parser enhancement', 'ai', 'boolean', false, false, true),
  ('ai.email_templates.enabled', 'true', NULL, 'Enable AI Email Templates generation', 'ai', 'boolean', false, false, true),
  
  -- AI Global Settings
  ('ai.retry_attempts', '3', NULL, 'Number of retry attempts for failed AI requests', 'ai', 'number', false, false, true),
  ('ai.fallback_delay_ms', '5000', NULL, 'Delay before falling back to basic processing', 'ai', 'number', false, false, true),
  ('ai.rate_limit_per_minute', '60', NULL, 'AI requests rate limit per minute', 'ai', 'number', false, false, true),
  ('ai.cost_tracking.enabled', 'true', NULL, 'Enable AI cost tracking and monitoring', 'ai', 'boolean', false, false, true)

ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  encrypted_value = EXCLUDED.encrypted_value,
  description = EXCLUDED.description,
  data_type = EXCLUDED.data_type,
  is_encrypted = EXCLUDED.is_encrypted,
  is_active = EXCLUDED.is_active,
  updated_at = now();

-- Create AI Provider Usage Tracking Table
CREATE TABLE IF NOT EXISTS public.ai_usage_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider VARCHAR(50) NOT NULL, -- gemini, openai, claude
  feature VARCHAR(100) NOT NULL, -- smart_composer, sharelink_processor, cv_parser, email_templates
  user_id UUID REFERENCES auth.users(id),
  tokens_used INTEGER DEFAULT 0,
  cost_usd DECIMAL(10,6) DEFAULT 0,
  request_duration_ms INTEGER,
  success BOOLEAN DEFAULT true,
  error_message TEXT,
  metadata JSONB, -- Additional context like model used, temperature, etc.
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for ai_usage_log
CREATE INDEX IF NOT EXISTS idx_ai_usage_provider ON public.ai_usage_log(provider);
CREATE INDEX IF NOT EXISTS idx_ai_usage_feature ON public.ai_usage_log(feature);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user ON public.ai_usage_log(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_created_at ON public.ai_usage_log(created_at DESC);

-- Row Level Security for ai_usage_log
ALTER TABLE public.ai_usage_log ENABLE ROW LEVEL SECURITY;

-- Policies for ai_usage_log
CREATE POLICY "Users can view their own AI usage" ON public.ai_usage_log
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can log AI usage" ON public.ai_usage_log
  FOR INSERT WITH CHECK (true);

CREATE POLICY "System admins can view all AI usage" ON public.ai_usage_log
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur 
      JOIN public.roles r ON ur.role_id = r.id 
      WHERE ur.user_id = auth.uid() 
      AND r.name = 'SystemAdmin'
    )
  );

-- Grant permissions
GRANT SELECT, INSERT ON public.ai_usage_log TO authenticated;
GRANT ALL ON public.ai_usage_log TO service_role;

-- Helper function to get active AI provider configuration
CREATE OR REPLACE FUNCTION public.get_active_ai_provider_config()
RETURNS TABLE (
  provider TEXT,
  api_key TEXT,
  endpoint TEXT,
  model TEXT,
  temperature NUMERIC,
  max_tokens INTEGER,
  timeout_ms INTEGER,
  enabled BOOLEAN
) 
SECURITY DEFINER
AS $$
DECLARE
  active_provider TEXT;
BEGIN
  -- Get active provider
  SELECT value INTO active_provider 
  FROM public.app_config 
  WHERE key = 'ai.active_provider' AND is_active = true;
  
  -- Return configuration for active provider
  RETURN QUERY
  SELECT 
    active_provider::TEXT,
    COALESCE(
      (SELECT encrypted_value FROM public.app_config WHERE key = 'ai.' || active_provider || '.api_key'),
      ''
    )::TEXT as api_key,
    (SELECT value FROM public.app_config WHERE key = 'ai.' || active_provider || '.endpoint')::TEXT,
    (SELECT value FROM public.app_config WHERE key = 'ai.' || active_provider || '.model')::TEXT,
    (SELECT value::NUMERIC FROM public.app_config WHERE key = 'ai.' || active_provider || '.temperature'),
    (SELECT value::INTEGER FROM public.app_config WHERE key = 'ai.' || active_provider || '.max_tokens'),
    (SELECT value::INTEGER FROM public.app_config WHERE key = 'ai.' || active_provider || '.timeout_ms'),
    (SELECT value::BOOLEAN FROM public.app_config WHERE key = 'ai.' || active_provider || '.enabled')
  WHERE active_provider IS NOT NULL;
END;
$$ LANGUAGE plpgsql;

-- Helper function to switch AI provider
CREATE OR REPLACE FUNCTION public.switch_ai_provider(new_provider TEXT)
RETURNS BOOLEAN
SECURITY DEFINER  
AS $$
DECLARE
  provider_enabled BOOLEAN;
BEGIN
  -- Check if the provider is enabled
  SELECT value::BOOLEAN INTO provider_enabled
  FROM public.app_config 
  WHERE key = 'ai.' || new_provider || '.enabled' AND is_active = true;
  
  IF NOT FOUND OR NOT provider_enabled THEN
    RAISE EXCEPTION 'AI provider % is not available or not enabled', new_provider;
  END IF;
  
  -- Switch active provider
  UPDATE public.app_config 
  SET value = new_provider, updated_at = now()
  WHERE key = 'ai.active_provider';
  
  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Helper function to log AI usage
CREATE OR REPLACE FUNCTION public.log_ai_usage(
  p_provider TEXT,
  p_feature TEXT, 
  p_tokens_used INTEGER DEFAULT 0,
  p_cost_usd DECIMAL DEFAULT 0,
  p_duration_ms INTEGER DEFAULT 0,
  p_success BOOLEAN DEFAULT true,
  p_error_message TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT NULL
)
RETURNS UUID
SECURITY DEFINER
AS $$
DECLARE
  log_id UUID;
BEGIN
  INSERT INTO public.ai_usage_log (
    provider, feature, user_id, tokens_used, cost_usd, 
    request_duration_ms, success, error_message, metadata
  ) VALUES (
    p_provider, p_feature, auth.uid(), p_tokens_used, p_cost_usd,
    p_duration_ms, p_success, p_error_message, p_metadata
  ) RETURNING id INTO log_id;
  
  RETURN log_id;
END;
$$ LANGUAGE plpgsql;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION public.get_active_ai_provider_config() TO authenticated;
GRANT EXECUTE ON FUNCTION public.switch_ai_provider(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_ai_usage(TEXT, TEXT, INTEGER, DECIMAL, INTEGER, BOOLEAN, TEXT, JSONB) TO authenticated;

-- Add comments
COMMENT ON TABLE public.ai_usage_log IS 'Tracks AI provider usage, costs, and performance metrics';
COMMENT ON FUNCTION public.get_active_ai_provider_config() IS 'Returns configuration for the currently active AI provider';
COMMENT ON FUNCTION public.switch_ai_provider(TEXT) IS 'Switches the active AI provider (gemini, openai, claude)';
COMMENT ON FUNCTION public.log_ai_usage(TEXT, TEXT, INTEGER, DECIMAL, INTEGER, BOOLEAN, TEXT, JSONB) IS 'Logs AI usage for cost tracking and analytics';