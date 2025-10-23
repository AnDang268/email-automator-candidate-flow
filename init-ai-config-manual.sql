-- ==========================================
-- 🤖 AI Provider Configuration Setup
-- ==========================================
-- Copy and paste this SQL into Supabase SQL Editor
-- This will initialize AI provider configs safely

-- Initialize AI configurations
INSERT INTO public.app_config (key, value, description, created_at, updated_at)
VALUES 
-- Core AI Settings
('ai.active_provider', 'gemini', 'Currently active AI provider', NOW(), NOW()),

-- Gemini Configuration (Primary - Only one enabled by default)
('ai.providers.gemini.enabled', 'true', 'Enable Gemini AI provider', NOW(), NOW()),
('ai.providers.gemini.api_key', '', 'Gemini API key (set in env)', NOW(), NOW()),
('ai.providers.gemini.model', 'gemini-1.5-flash', 'Default Gemini model', NOW(), NOW())

-- Handle conflicts gracefully
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- Verify the insertion
SELECT 
  key, 
  value, 
  description,
  created_at
FROM app_config 
WHERE key LIKE 'ai%' 
ORDER BY key;