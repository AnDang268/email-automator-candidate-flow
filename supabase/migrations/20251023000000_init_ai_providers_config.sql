-- =============================================================================
-- Migration: Initialize AI Provider Configuration
-- =============================================================================
-- Date: 2025-10-23
-- Purpose: Initialize AI provider configurations in app_config table
--          Provides safe config-driven AI system with automatic fallback
-- =============================================================================

-- Initialize basic AI provider configuration
INSERT INTO public.app_config (key, value, description, created_at, updated_at)
VALUES 
-- Core AI Settings
('ai.active_provider', 'gemini', 'Currently active AI provider (gemini/openai/claude)', NOW(), NOW()),

-- Gemini Configuration (Primary)
('ai.providers.gemini.enabled', 'true', 'Enable/disable Gemini AI provider', NOW(), NOW()),
('ai.providers.gemini.api_key', '', 'Gemini API key - set in production environment', NOW(), NOW()),
('ai.providers.gemini.model', 'gemini-1.5-flash', 'Default Gemini model to use', NOW(), NOW()),

-- OpenAI Configuration (Optional)
('ai.providers.openai.enabled', 'false', 'Enable/disable OpenAI provider', NOW(), NOW()),
('ai.providers.openai.api_key', '', 'OpenAI API key - set if needed', NOW(), NOW()),
('ai.providers.openai.model', 'gpt-3.5-turbo', 'Default OpenAI model to use', NOW(), NOW()),

-- Claude Configuration (Optional) 
('ai.providers.claude.enabled', 'false', 'Enable/disable Claude provider', NOW(), NOW()),
('ai.providers.claude.api_key', '', 'Claude API key - set if needed', NOW(), NOW()),
('ai.providers.claude.model', 'claude-3-sonnet-20240229', 'Default Claude model to use', NOW(), NOW())

-- Handle conflicts if configs already exist
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  updated_at = NOW();

-- =============================================================================
-- Verification Query
-- =============================================================================
-- Run this after migration to verify:
-- SELECT key, value, description FROM app_config WHERE key LIKE 'ai%' ORDER BY key;

-- =============================================================================
-- Usage Instructions
-- =============================================================================
-- 1. Default setup uses only Gemini (enabled=true, others disabled)
-- 2. Set API key via environment or update app_config:
--    UPDATE app_config SET value = 'your_api_key' WHERE key = 'ai.providers.gemini.api_key';
-- 3. Enable additional providers as needed:
--    UPDATE app_config SET value = 'true' WHERE key = 'ai.providers.openai.enabled';
-- 4. Switch active provider:
--    UPDATE app_config SET value = 'openai' WHERE key = 'ai.active_provider';
-- =============================================================================