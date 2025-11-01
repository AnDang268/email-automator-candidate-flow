SELECT key, value, is_encrypted, encrypted_value 
FROM app_config 
WHERE key LIKE 'ai.providers.%' 
ORDER BY key;
