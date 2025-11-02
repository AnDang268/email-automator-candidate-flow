-- CHECK AI PROVIDERS DATA
-- Run this in Supabase SQL Editor to verify data integrity

-- Check all providers with detailed info
SELECT 
  id,
  provider_type,
  name,
  model,
  CASE 
    WHEN api_key IS NULL THEN 'NULL'
    WHEN api_key = '' THEN 'EMPTY STRING'
    WHEN LENGTH(api_key) < 10 THEN 'TOO SHORT: ' || api_key
    ELSE 'OK (length: ' || LENGTH(api_key) || ')'
  END as api_key_status,
  endpoint,
  temperature,
  max_tokens,
  enabled,
  is_active,
  priority,
  created_at,
  updated_at
FROM ai_providers
ORDER BY priority, id;

-- Count providers by status
SELECT 
  'Total' as category,
  COUNT(*) as count
FROM ai_providers
UNION ALL
SELECT 
  'Enabled' as category,
  COUNT(*) as count
FROM ai_providers WHERE enabled = true
UNION ALL
SELECT 
  'Active' as category,
  COUNT(*) as count
FROM ai_providers WHERE is_active = true
UNION ALL
SELECT 
  'Has API Key' as category,
  COUNT(*) as count
FROM ai_providers WHERE api_key IS NOT NULL AND api_key != ''
UNION ALL
SELECT 
  'Missing API Key' as category,
  COUNT(*) as count
FROM ai_providers WHERE api_key IS NULL OR api_key = '';

-- Check if any provider has API key issues
SELECT 
  id,
  name,
  'Missing or empty API key' as issue
FROM ai_providers
WHERE enabled = true 
  AND (api_key IS NULL OR api_key = '')
ORDER BY id;
