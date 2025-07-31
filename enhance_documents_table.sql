-- ============================================================================
-- ENHANCE DOCUMENTS TABLE FOR BATCH PROCESSING
-- ============================================================================
-- Run this script to add fields supporting better batch processing and tracking

-- Add new columns if they don't exist
ALTER TABLE documents 
ADD COLUMN IF NOT EXISTS processing_type VARCHAR(20) DEFAULT 'single',
ADD COLUMN IF NOT EXISTS batch_id UUID,
ADD COLUMN IF NOT EXISTS processed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN IF NOT EXISTS candidate_id UUID REFERENCES candidates(id),
ADD COLUMN IF NOT EXISTS processing_status VARCHAR(50) DEFAULT 'completed';

-- Add indexes for better batch processing performance
CREATE INDEX IF NOT EXISTS idx_documents_file_id ON documents(file_id);
CREATE INDEX IF NOT EXISTS idx_documents_processing_type ON documents(processing_type);
CREATE INDEX IF NOT EXISTS idx_documents_batch_id ON documents(batch_id);
CREATE INDEX IF NOT EXISTS idx_documents_processed_at ON documents(processed_at);
CREATE INDEX IF NOT EXISTS idx_documents_candidate_id ON documents(candidate_id);

-- Add comments for documentation
COMMENT ON COLUMN documents.processing_type IS 'Type of processing: single, batch';
COMMENT ON COLUMN documents.batch_id IS 'UUID for grouping files processed in same batch';
COMMENT ON COLUMN documents.processed_at IS 'When the document was successfully processed';
COMMENT ON COLUMN documents.candidate_id IS 'Link to candidate record created from this document';
COMMENT ON COLUMN documents.processing_status IS 'Status: extracted, ai_processed, completed, failed';

-- Create function to get batch processing statistics
CREATE OR REPLACE FUNCTION get_batch_stats()
RETURNS TABLE (
    total_documents BIGINT,
    single_processed BIGINT,
    batch_processed BIGINT,
    today_processed BIGINT,
    pending_files BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*) as total_documents,
        COUNT(*) FILTER (WHERE processing_type = 'single') as single_processed,
        COUNT(*) FILTER (WHERE processing_type = 'batch') as batch_processed,
        COUNT(*) FILTER (WHERE DATE(processed_at) = CURRENT_DATE) as today_processed,
        0::BIGINT as pending_files
    FROM documents;
END;
$$ LANGUAGE plpgsql;

-- Create function to get files not yet processed (for deduplication)
CREATE OR REPLACE FUNCTION get_unprocessed_files(folder_file_ids TEXT[])
RETURNS TEXT[] AS $$
DECLARE
    processed_ids TEXT[];
    unprocessed_ids TEXT[];
BEGIN
    -- Get all file_ids already in documents table
    SELECT array_agg(file_id) INTO processed_ids
    FROM documents 
    WHERE file_id = ANY(folder_file_ids);
    
    -- Return files not yet processed
    SELECT array_agg(id) INTO unprocessed_ids
    FROM unnest(folder_file_ids) as id
    WHERE id != ALL(COALESCE(processed_ids, ARRAY[]::TEXT[]));
    
    RETURN COALESCE(unprocessed_ids, ARRAY[]::TEXT[]);
END;
$$ LANGUAGE plpgsql;

-- Create view for batch processing monitoring
CREATE OR REPLACE VIEW batch_processing_summary AS
SELECT 
    DATE(processed_at) as processing_date,
    processing_type,
    batch_id,
    COUNT(*) as files_count,
    MIN(processed_at) as batch_start,
    MAX(processed_at) as batch_end,
    COUNT(candidate_id) as candidates_created
FROM documents
WHERE processed_at >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY DATE(processed_at), processing_type, batch_id
ORDER BY processing_date DESC, batch_start DESC;

-- Grant permissions (adjust as needed for your setup)
-- GRANT SELECT ON batch_processing_summary TO your_app_user;
-- GRANT EXECUTE ON FUNCTION get_batch_stats() TO your_app_user;
-- GRANT EXECUTE ON FUNCTION get_unprocessed_files(TEXT[]) TO your_app_user;

-- Example queries for monitoring:

-- Get today's processing statistics
-- SELECT * FROM get_batch_stats();

-- Get recent batch processing summary  
-- SELECT * FROM batch_processing_summary LIMIT 10;

-- Check for duplicate file_ids (should return 0)
-- SELECT file_id, COUNT(*) 
-- FROM documents 
-- WHERE file_id IS NOT NULL 
-- GROUP BY file_id 
-- HAVING COUNT(*) > 1;

-- Get files processed in last hour
-- SELECT file_name, processing_type, processed_at, candidate_id
-- FROM documents 
-- WHERE processed_at >= NOW() - INTERVAL '1 hour'
-- ORDER BY processed_at DESC; 