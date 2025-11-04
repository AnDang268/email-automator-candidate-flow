-- Create RPC function for updating AI mapping statistics
-- This function is called by dynamicFieldMapper.ts after each mapping operation

-- ⚠️ DROP existing function first (may have different signature)
DROP FUNCTION IF EXISTS update_ai_mapping_stats(UUID, BOOLEAN, NUMERIC, INTEGER);
DROP FUNCTION IF EXISTS update_ai_mapping_stats; -- Drop all overloads

CREATE OR REPLACE FUNCTION update_ai_mapping_stats(
  config_id UUID,
  success BOOLEAN,
  confidence NUMERIC,
  processing_time INTEGER
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update statistics in ai_mapping_config table
  UPDATE ai_mapping_config
  SET
    total_mappings = total_mappings + 1,
    successful_mappings = successful_mappings + CASE WHEN success THEN 1 ELSE 0 END,
    failed_mappings = failed_mappings + CASE WHEN NOT success THEN 1 ELSE 0 END,
    avg_confidence = (
      (avg_confidence * total_mappings + confidence) / (total_mappings + 1)
    ),
    avg_processing_time = (
      (avg_processing_time * total_mappings + processing_time) / (total_mappings + 1)
    ),
    last_used_at = NOW(),
    updated_at = NOW()
  WHERE id = config_id;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION update_ai_mapping_stats(UUID, BOOLEAN, NUMERIC, INTEGER) TO authenticated;

-- Add comment
COMMENT ON FUNCTION update_ai_mapping_stats IS 'Updates AI mapping statistics after each mapping operation. Called by dynamicFieldMapper.ts';
