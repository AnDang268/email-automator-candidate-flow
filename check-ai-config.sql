-- Check AI configuration in app_config table
SELECT 
  key, 
  value,
  encrypted_value,
  is_encrypted,
  category,
  description
FROM app_config 
WHERE key LIKE 'ai%' 
ORDER BY key;