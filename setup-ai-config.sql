/**
 * AI Configuration Setup Script
 * Run this to set up AI configuration in the database
 */

-- Insert AI configuration if not exists
INSERT INTO app_config (key, value, category, data_type, is_public, is_encrypted, description)
VALUES 
  ('ai.gemini.enabled', 'true', 'ai', 'boolean', false, false, 'Enable Gemini AI provider')
ON CONFLICT (key) DO UPDATE SET 
  value = EXCLUDED.value,
  category = EXCLUDED.category,
  data_type = EXCLUDED.data_type,
  description = EXCLUDED.description;

-- Insert API key placeholder (user needs to update this)
INSERT INTO app_config (key, value, category, data_type, is_public, is_encrypted, description)
VALUES 
  ('ai.gemini.api_key', 'YOUR_ACTUAL_API_KEY_HERE', 'ai', 'string', false, true, 'Gemini API Key')
ON CONFLICT (key) DO UPDATE SET 
  category = EXCLUDED.category,
  data_type = EXCLUDED.data_type,
  is_encrypted = EXCLUDED.is_encrypted,
  description = EXCLUDED.description;

-- Insert other Gemini settings
INSERT INTO app_config (key, value, category, data_type, is_public, is_encrypted, description)
VALUES 
  ('ai.gemini.model', 'gemini-1.5-flash-latest', 'ai', 'string', false, false, 'Gemini model name'),
  ('ai.gemini.temperature', '0.7', 'ai', 'number', false, false, 'Gemini temperature setting'),
  ('ai.gemini.max_tokens', '2048', 'ai', 'number', false, false, 'Gemini max tokens'),
  ('ai.gemini.timeout', '30000', 'ai', 'number', false, false, 'Gemini timeout in ms')
ON CONFLICT (key) DO UPDATE SET 
  value = EXCLUDED.value,
  category = EXCLUDED.category,
  data_type = EXCLUDED.data_type,
  description = EXCLUDED.description;

-- Insert active provider setting
INSERT INTO app_config (key, value, category, data_type, is_public, is_encrypted, description)
VALUES 
  ('ai.active_provider', 'gemini', 'ai', 'string', false, false, 'Currently active AI provider')
ON CONFLICT (key) DO UPDATE SET 
  value = EXCLUDED.value,
  category = EXCLUDED.category,
  data_type = EXCLUDED.data_type,
  description = EXCLUDED.description;

-- Insert default AI extraction prompts if none exist
INSERT INTO ai_extraction_prompts (field_name, field_type, prompt_text, validation_rules, is_active, priority, created_by)
SELECT 
  'fullName', 
  'string', 
  'Extract the full name of the candidate from this CV. Return only the name without any additional text. If multiple names are found, return the main candidate name.',
  '{"required": true, "minLength": 2, "maxLength": 100}',
  true,
  1,
  'system'
WHERE NOT EXISTS (SELECT 1 FROM ai_extraction_prompts WHERE field_name = 'fullName');

INSERT INTO ai_extraction_prompts (field_name, field_type, prompt_text, validation_rules, is_active, priority, created_by)
SELECT 
  'email', 
  'string', 
  'Extract the email address from this CV. Return only the email address in a valid format. If no email is found, return null.',
  '{"required": false, "pattern": "^[\\w\\.-]+@[\\w\\.-]+\\.\\w+$"}',
  true,
  2,
  'system'
WHERE NOT EXISTS (SELECT 1 FROM ai_extraction_prompts WHERE field_name = 'email');

INSERT INTO ai_extraction_prompts (field_name, field_type, prompt_text, validation_rules, is_active, priority, created_by)
SELECT 
  'phone', 
  'string', 
  'Extract the phone number from this CV. Return only digits, spaces, and common phone formatting characters. If no phone is found, return null.',
  '{"required": false, "pattern": "^[\\d\\s\\(\\)\\+\\-]{10,}$"}',
  true,
  3,
  'system'
WHERE NOT EXISTS (SELECT 1 FROM ai_extraction_prompts WHERE field_name = 'phone');

INSERT INTO ai_extraction_prompts (field_name, field_type, prompt_text, validation_rules, is_active, priority, created_by)
SELECT 
  'experience', 
  'string', 
  'Extract work experience information from this CV. Include job titles, company names, and duration. Format as a summary.',
  '{"required": false, "maxLength": 1000}',
  true,
  4,
  'system'
WHERE NOT EXISTS (SELECT 1 FROM ai_extraction_prompts WHERE field_name = 'experience');

INSERT INTO ai_extraction_prompts (field_name, field_type, prompt_text, validation_rules, is_active, priority, created_by)
SELECT 
  'education', 
  'string', 
  'Extract education information from this CV. Include degrees, universities, and graduation years.',
  '{"required": false, "maxLength": 500}',
  true,
  5,
  'system'
WHERE NOT EXISTS (SELECT 1 FROM ai_extraction_prompts WHERE field_name = 'education');