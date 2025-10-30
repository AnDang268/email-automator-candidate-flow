-- Check AI mapping config
SELECT name, enabled FROM ai_mapping_config WHERE enabled = true;

-- Check prompts
SELECT key, LEFT(value, 100) as value_preview 
FROM app_config 
WHERE key LIKE 'ai.prompts%' 
ORDER BY key;
