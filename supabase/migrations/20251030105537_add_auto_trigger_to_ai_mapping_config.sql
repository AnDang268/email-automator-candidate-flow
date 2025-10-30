-- Migration: Add auto_trigger column to ai_mapping_config
-- Purpose: Enable auto/manual mode toggle for AI extraction
-- Date: 2025-10-30

-- Check if table exists first
DO $$ 
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'ai_mapping_config') THEN
        
        -- Add auto_trigger column if not exists
        IF NOT EXISTS (
            SELECT FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'ai_mapping_config' 
            AND column_name = 'auto_trigger'
        ) THEN
            ALTER TABLE ai_mapping_config 
            ADD COLUMN auto_trigger boolean DEFAULT false NOT NULL;
            
            RAISE NOTICE '✅ Added auto_trigger column';
        ELSE
            RAISE NOTICE '⚠️ auto_trigger column already exists';
        END IF;
        
        -- Add min_ocr_confidence if not exists
        IF NOT EXISTS (
            SELECT FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'ai_mapping_config' 
            AND column_name = 'min_ocr_confidence'
        ) THEN
            ALTER TABLE ai_mapping_config 
            ADD COLUMN min_ocr_confidence integer DEFAULT 60 CHECK (min_ocr_confidence >= 0 AND min_ocr_confidence <= 100);
            
            RAISE NOTICE '✅ Added min_ocr_confidence column';
        ELSE
            RAISE NOTICE '⚠️ min_ocr_confidence column already exists';
        END IF;
        
        -- Add max_text_length if not exists
        IF NOT EXISTS (
            SELECT FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'ai_mapping_config' 
            AND column_name = 'max_text_length'
        ) THEN
            ALTER TABLE ai_mapping_config 
            ADD COLUMN max_text_length integer DEFAULT 50000 CHECK (max_text_length > 0);
            
            RAISE NOTICE '✅ Added max_text_length column';
        ELSE
            RAISE NOTICE '⚠️ max_text_length column already exists';
        END IF;
        
    ELSE
        RAISE NOTICE '⚠️ Table ai_mapping_config does not exist';
    END IF;
END $$;

-- Add comment for documentation
COMMENT ON COLUMN ai_mapping_config.auto_trigger IS 'Enable automatic AI extraction trigger (true) or manual mode (false)';
COMMENT ON COLUMN ai_mapping_config.min_ocr_confidence IS 'Minimum OCR confidence percentage (0-100) to trigger AI extraction';
COMMENT ON COLUMN ai_mapping_config.max_text_length IS 'Maximum text length (chars) allowed for AI extraction';

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_ai_mapping_config_auto_trigger 
ON ai_mapping_config(auto_trigger) 
WHERE enabled = true;
