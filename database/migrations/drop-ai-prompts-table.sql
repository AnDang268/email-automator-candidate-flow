-- OPTIONAL: Drop existing table if you need to recreate it
-- Run this ONLY if you get "table already exists" error
-- WARNING: This will delete all existing prompts!

DROP TABLE IF EXISTS ai_extraction_prompts CASCADE;

-- Now you can run create-ai-prompts-config.sql
