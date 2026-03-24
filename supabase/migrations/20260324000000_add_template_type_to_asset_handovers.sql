-- Migration to add template_type to asset_handovers table
ALTER TABLE asset_handovers ADD COLUMN IF NOT EXISTS template_type TEXT DEFAULT 'KTT';

-- Update existing records to 'KTT' (though default already handles this for future, 
-- explicit update safe for existing ones if they didn't get the default)
UPDATE asset_handovers SET template_type = 'KTT' WHERE template_type IS NULL;
