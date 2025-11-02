-- Quick Fix: Insert AI Providers
-- Just copy and run this in Supabase SQL Editor

INSERT INTO ai_providers (
  id, provider_type, name, description, model,
  temperature, max_tokens, enabled, is_active, priority
) VALUES
('gemini-2.0-flash', 'google', 'Gemini 2.0 Flash',
 'Google Gemini 2.0 Flash - Fastest, FREE, no API key needed',
 'gemini-2.0-flash-exp', 0.7, 8192, true, true, 1),

('gemini-1.5-flash', 'google', 'Gemini 1.5 Flash',
 'Fast and efficient',
 'gemini-1.5-flash', 0.7, 8192, true, false, 2),

('gemini-1.5-pro', 'google', 'Gemini 1.5 Pro',
 'Most capable',
 'gemini-1.5-pro', 0.7, 8192, true, false, 3)

ON CONFLICT (id) DO NOTHING;

-- Verify
SELECT id, name, enabled, is_active FROM ai_providers ORDER BY priority;
