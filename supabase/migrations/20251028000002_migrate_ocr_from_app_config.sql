-- Migration: Migrate OCR data from app_config to new OCR tables
-- Purpose: Transfer existing OCR configuration to new dedicated tables
-- Date: 2025-10-28

-- First, create function to migrate OCR data from app_config
CREATE OR REPLACE FUNCTION migrate_ocr_from_app_config()
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    ocr_config jsonb;
    provider jsonb;
    provider_config_id uuid;
    existing_tesseract_id uuid;
    existing_ocr_space_id uuid;
    existing_google_vision_id uuid;
BEGIN
    -- Get OCR config from app_config
    SELECT config_value INTO ocr_config 
    FROM app_config 
    WHERE config_key = 'ocr';
    
    IF ocr_config IS NULL THEN
        RAISE NOTICE 'No OCR config found in app_config, skipping migration';
        RETURN;
    END IF;
    
    RAISE NOTICE 'Found OCR config in app_config, starting migration...';
    
    -- Get existing provider config IDs if they exist
    SELECT id INTO existing_tesseract_id FROM ocr_provider_configs WHERE provider_id = 'tesseract';
    SELECT id INTO existing_ocr_space_id FROM ocr_provider_configs WHERE provider_id = 'ocr_space';
    SELECT id INTO existing_google_vision_id FROM ocr_provider_configs WHERE provider_id = 'google_vision';
    
    -- Process each provider from app_config
    FOR provider IN SELECT * FROM jsonb_array_elements(ocr_config->'providers')
    LOOP
        RAISE NOTICE 'Processing provider: %', provider->>'id';
        
        -- Update existing provider configs with app_config data
        IF (provider->>'id') = 'tesseract' AND existing_tesseract_id IS NOT NULL THEN
            UPDATE ocr_provider_configs SET
                enabled = (provider->>'enabled')::boolean,
                is_default = (provider->>'is_default')::boolean,
                priority = (provider->>'priority')::integer,
                total_requests = COALESCE((provider->>'total_requests')::integer, 0),
                successful_requests = COALESCE((provider->>'successful_requests')::integer, 0),
                failed_requests = COALESCE((provider->>'failed_requests')::integer, 0),
                avg_processing_time_ms = COALESCE((provider->>'avg_processing_time')::integer, 0),
                updated_at = now()
            WHERE id = existing_tesseract_id;
            
            -- Create instance config for tesseract
            INSERT INTO ocr_instance_configs (
                provider_config_id,
                instance_name,
                instance_description,
                config_data,
                credentials,
                enabled,
                is_default,
                priority,
                total_requests,
                successful_requests,
                failed_requests,
                use_ai_analysis,
                ai_provider,
                ai_model
            ) VALUES (
                existing_tesseract_id,
                'Tesseract (Migrated)',
                'Migrated from app_config - ' || COALESCE(provider->>'description', ''),
                provider->'config',
                '{}'::jsonb,
                (provider->>'enabled')::boolean,
                (provider->>'is_default')::boolean,
                (provider->>'priority')::integer,
                COALESCE((provider->>'total_requests')::integer, 0),
                COALESCE((provider->>'successful_requests')::integer, 0),
                COALESCE((provider->>'failed_requests')::integer, 0),
                true,
                'gemini',
                'gemini-1.5-flash'
            ) ON CONFLICT DO NOTHING;
            
        ELSIF (provider->>'id') = 'ocr_space' AND existing_ocr_space_id IS NOT NULL THEN
            UPDATE ocr_provider_configs SET
                enabled = (provider->>'enabled')::boolean,
                is_default = (provider->>'is_default')::boolean,
                priority = (provider->>'priority')::integer,
                total_requests = COALESCE((provider->>'total_requests')::integer, 0),
                successful_requests = COALESCE((provider->>'successful_requests')::integer, 0),
                failed_requests = COALESCE((provider->>'failed_requests')::integer, 0),
                avg_processing_time_ms = COALESCE((provider->>'avg_processing_time')::integer, 0),
                updated_at = now()
            WHERE id = existing_ocr_space_id;
            
            -- Create instance config for ocr_space
            INSERT INTO ocr_instance_configs (
                provider_config_id,
                instance_name,
                instance_description,
                config_data,
                credentials,
                enabled,
                is_default,
                priority,
                total_requests,
                successful_requests,
                failed_requests,
                use_ai_analysis,
                ai_provider,
                ai_model
            ) VALUES (
                existing_ocr_space_id,
                'OCR.space (Migrated)',
                'Migrated from app_config - ' || COALESCE(provider->>'description', ''),
                (provider->'config') - 'apiKey',  -- Remove API key from config
                jsonb_build_object('api_key', provider->'config'->>'apiKey'),  -- Put API key in credentials
                (provider->>'enabled')::boolean,
                (provider->>'is_default')::boolean,
                (provider->>'priority')::integer,
                COALESCE((provider->>'total_requests')::integer, 0),
                COALESCE((provider->>'successful_requests')::integer, 0),
                COALESCE((provider->>'failed_requests')::integer, 0),
                true,
                'gemini',
                'gemini-1.5-flash'
            ) ON CONFLICT DO NOTHING;
            
        ELSIF (provider->>'id') = 'google_vision' AND existing_google_vision_id IS NOT NULL THEN
            UPDATE ocr_provider_configs SET
                enabled = (provider->>'enabled')::boolean,
                is_default = (provider->>'is_default')::boolean,
                priority = (provider->>'priority')::integer,
                total_requests = COALESCE((provider->>'total_requests')::integer, 0),
                successful_requests = COALESCE((provider->>'successful_requests')::integer, 0),
                failed_requests = COALESCE((provider->>'failed_requests')::integer, 0),
                avg_processing_time_ms = COALESCE((provider->>'avg_processing_time')::integer, 0),
                updated_at = now()
            WHERE id = existing_google_vision_id;
            
            -- Create instance config for google_vision
            INSERT INTO ocr_instance_configs (
                provider_config_id,
                instance_name,
                instance_description,
                config_data,
                credentials,
                enabled,
                is_default,
                priority,
                total_requests,
                successful_requests,
                failed_requests,
                use_ai_analysis,
                ai_provider,
                ai_model
            ) VALUES (
                existing_google_vision_id,
                'Google Vision (Migrated)',
                'Migrated from app_config - ' || COALESCE(provider->>'description', ''),
                (provider->'config') - 'apiKey',  -- Remove API key from config
                jsonb_build_object('api_key', provider->'config'->>'apiKey'),  -- Put API key in credentials
                (provider->>'enabled')::boolean,
                (provider->>'is_default')::boolean,
                (provider->>'priority')::integer,
                COALESCE((provider->>'total_requests')::integer, 0),
                COALESCE((provider->>'successful_requests')::integer, 0),
                COALESCE((provider->>'failed_requests')::integer, 0),
                true,
                'gemini',
                'gemini-1.5-flash'
            ) ON CONFLICT DO NOTHING;
        END IF;
    END LOOP;
    
    -- Backup the original OCR config before deletion
    INSERT INTO app_config (config_key, config_value, description, created_at, updated_at)
    VALUES (
        'ocr_backup_' || to_char(now(), 'YYYY_MM_DD_HH24_MI_SS'),
        ocr_config,
        'Backup of OCR config before migration to dedicated tables',
        now(),
        now()
    ) ON CONFLICT DO NOTHING;
    
    -- Comment out the original OCR config (don't delete yet, just disable)
    UPDATE app_config SET
        config_key = 'ocr_legacy_disabled',
        description = 'MIGRATED TO DEDICATED OCR TABLES - Legacy config disabled on ' || now()::text,
        updated_at = now()
    WHERE config_key = 'ocr';
    
    RAISE NOTICE 'OCR migration completed successfully!';
END;
$$;

-- Execute the migration
SELECT migrate_ocr_from_app_config();

-- Drop the migration function (cleanup)
DROP FUNCTION migrate_ocr_from_app_config();