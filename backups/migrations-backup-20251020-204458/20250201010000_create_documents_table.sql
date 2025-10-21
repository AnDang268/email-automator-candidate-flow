-- ============================================================================
-- CREATE DOCUMENTS TABLE FOR FILE TRACKING & DEDUPLICATION
-- ============================================================================
-- This migration creates the documents table to track processed files from Google Drive
-- and prevent duplicate processing of the same file.

-- Create documents table for file tracking
CREATE TABLE IF NOT EXISTS public.documents (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    file_id TEXT UNIQUE NOT NULL,           -- Google Drive file ID (for deduplication)
    file_name TEXT NOT NULL,                -- Original file name
    content TEXT,                           -- Extracted text content from PDF
    metadata JSONB DEFAULT '{}',            -- File metadata (size, mime_type, etc.)
    processing_status TEXT DEFAULT 'pending' CHECK (processing_status IN ('pending', 'extracted', 'completed', 'profile_added', 'failed', 'duplicate')),
    candidate_id UUID REFERENCES public.candidates(id) ON DELETE SET NULL,  -- Link to created candidate
    imported_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_documents_file_id ON public.documents(file_id);
CREATE INDEX IF NOT EXISTS idx_documents_processing_status ON public.documents(processing_status);
CREATE INDEX IF NOT EXISTS idx_documents_candidate_id ON public.documents(candidate_id);
CREATE INDEX IF NOT EXISTS idx_documents_imported_at ON public.documents(imported_at);

-- Enable RLS on documents table
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for documents table
CREATE POLICY "documents_view_policy" 
ON public.documents FOR SELECT 
USING (
  -- Service role has full access
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR admin has full access
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  
  -- HR staff can view all documents
  (auth.jwt() ->> 'role') = 'hr_staff'
);

CREATE POLICY "documents_insert_policy"
ON public.documents FOR INSERT
WITH CHECK (
  -- Service role can insert
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR admin can insert
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

CREATE POLICY "documents_update_policy"
ON public.documents FOR UPDATE
USING (
  -- Service role can update
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR admin can update
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

CREATE POLICY "documents_delete_policy"
ON public.documents FOR DELETE
USING (
  -- Only service role and HR admin can delete
  (auth.jwt() ->> 'role') = 'service_role' OR
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- Create trigger for automatic timestamp updates
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_documents_updated_at
BEFORE UPDATE ON public.documents
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE public.documents IS 'Tracks processed files from Google Drive to prevent duplicate processing';
COMMENT ON COLUMN public.documents.file_id IS 'Google Drive file ID for deduplication purposes';
COMMENT ON COLUMN public.documents.file_name IS 'Original filename from Google Drive';
COMMENT ON COLUMN public.documents.content IS 'Extracted text content from PDF processing';
COMMENT ON COLUMN public.documents.metadata IS 'JSON metadata including file size, mime type, extraction info';
COMMENT ON COLUMN public.documents.processing_status IS 'Current processing status of the document';
COMMENT ON COLUMN public.documents.candidate_id IS 'Reference to candidate created from this document';
COMMENT ON COLUMN public.documents.imported_at IS 'When the document was first imported from Google Drive';
COMMENT ON COLUMN public.documents.processed_at IS 'When the document processing was completed'; 