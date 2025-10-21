-- ============================================================================
-- ENHANCE EXISTING DOCUMENTS TABLE FOR ENHANCED WORKFLOW
-- ============================================================================
-- This migration adds missing fields to the existing documents table
-- to support the enhanced Google Drive workflow with file deduplication.

-- Add missing columns to existing documents table
ALTER TABLE public.documents 
ADD COLUMN IF NOT EXISTS file_name TEXT,
ADD COLUMN IF NOT EXISTS processing_status TEXT DEFAULT 'pending' 
  CHECK (processing_status IN ('pending', 'extracted', 'completed', 'profile_added', 'failed', 'duplicate')),
ADD COLUMN IF NOT EXISTS candidate_id UUID REFERENCES public.candidates(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS processed_at TIMESTAMP WITH TIME ZONE;

-- Update existing records to have sensible defaults
UPDATE public.documents 
SET file_name = COALESCE(metadata->>'file_name', 'unknown.pdf')
WHERE file_name IS NULL;

UPDATE public.documents 
SET processing_status = 'extracted'
WHERE processing_status IS NULL AND content IS NOT NULL;

-- Create additional indexes for enhanced workflow performance
CREATE INDEX IF NOT EXISTS idx_documents_processing_status ON public.documents(processing_status);
CREATE INDEX IF NOT EXISTS idx_documents_candidate_id ON public.documents(candidate_id);
CREATE INDEX IF NOT EXISTS idx_documents_processed_at ON public.documents(processed_at);
CREATE INDEX IF NOT EXISTS idx_documents_file_name ON public.documents(file_name);

-- Add helpful comments for new fields
COMMENT ON COLUMN public.documents.file_name IS 'Original filename from Google Drive upload';
COMMENT ON COLUMN public.documents.processing_status IS 'Current processing status: pending, extracted, completed, profile_added, failed, duplicate';
COMMENT ON COLUMN public.documents.candidate_id IS 'Reference to candidate created from this document';
COMMENT ON COLUMN public.documents.processed_at IS 'Timestamp when document processing was completed';

-- Create function to update processed_at automatically
CREATE OR REPLACE FUNCTION public.update_document_processed_at()
RETURNS TRIGGER AS $$
BEGIN
    -- Auto-set processed_at when status changes to completed or profile_added
    IF (NEW.processing_status IN ('completed', 'profile_added') AND OLD.processing_status != NEW.processing_status) THEN
        NEW.processed_at = now();
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic processed_at updates
DROP TRIGGER IF EXISTS trigger_update_document_processed_at ON public.documents;
CREATE TRIGGER trigger_update_document_processed_at
    BEFORE UPDATE ON public.documents
    FOR EACH ROW
    EXECUTE FUNCTION public.update_document_processed_at();

-- Update RLS policies for new fields (maintaining existing access patterns)
-- The existing RLS policies should continue to work with the new fields

-- Verify the enhanced table structure
DO $$
BEGIN
    -- Log the enhancement completion
    RAISE NOTICE 'Documents table enhanced successfully with fields: file_name, processing_status, candidate_id, processed_at';
    RAISE NOTICE 'New indexes created for improved query performance';
    RAISE NOTICE 'Automatic trigger added for processed_at timestamp management';
END $$; 