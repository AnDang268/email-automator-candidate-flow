-- =============================================================================
-- Add Raw Documents Storage for AI Field Mapping
-- This allows storing original PDF text and re-mapping fields later
-- =============================================================================

-- Create candidate_raw_documents table
CREATE TABLE IF NOT EXISTS public.candidate_raw_documents (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    candidate_id UUID REFERENCES public.candidates(id) ON DELETE CASCADE NOT NULL,
    
    -- Raw extracted text (full PDF content)
    raw_text TEXT NOT NULL,
    
    -- Original PDF file reference
    raw_pdf_url TEXT,
    
    -- Extraction metadata
    extraction_metadata JSONB DEFAULT '{}'::jsonb,
    -- Example structure:
    -- {
    --   "method": "PDF.js Library",
    --   "confidence": 1.0,
    --   "extraction_date": "2025-01-15T10:30:00Z",
    --   "vietnamese_chars": 4145,
    --   "total_chars": 24751,
    --   "pages": 9
    -- }
    
    -- Mapped field data with confidence scores
    mapped_fields JSONB DEFAULT '{}'::jsonb,
    -- Example structure:
    -- {
    --   "full_name": {"value": "Châu Văn Lên", "confidence": 0.95, "source": "ai"},
    --   "email": {"value": "chauvanlen@gmail.com", "confidence": 0.90, "source": "regex"},
    --   "phone": {"value": "0912345678", "confidence": 0.85, "source": "ai"},
    --   ...
    -- }
    
    -- Mapping metadata
    mapping_method VARCHAR(20) DEFAULT 'regex' CHECK (mapping_method IN ('ai', 'regex', 'hybrid', 'manual')),
    mapping_timestamp TIMESTAMPTZ,
    ai_provider_used VARCHAR(50),
    
    -- Audit trail
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_raw_documents_candidate_id 
    ON public.candidate_raw_documents(candidate_id);

CREATE INDEX IF NOT EXISTS idx_raw_documents_mapping_method 
    ON public.candidate_raw_documents(mapping_method);

CREATE INDEX IF NOT EXISTS idx_raw_documents_created_at 
    ON public.candidate_raw_documents(created_at DESC);

-- Full-text search index on raw_text (for searching within CV content)
CREATE INDEX IF NOT EXISTS idx_raw_documents_raw_text_search 
    ON public.candidate_raw_documents USING gin(to_tsvector('english', raw_text));

-- Enable RLS
ALTER TABLE public.candidate_raw_documents ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view raw documents"
    ON public.candidate_raw_documents
    FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "Users can insert raw documents"
    ON public.candidate_raw_documents
    FOR INSERT
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can update raw documents"
    ON public.candidate_raw_documents
    FOR UPDATE
    USING (auth.role() = 'authenticated');

CREATE POLICY "Users can delete raw documents"
    ON public.candidate_raw_documents
    FOR DELETE
    USING (auth.role() = 'authenticated');

-- Create function to automatically update updated_at
CREATE OR REPLACE FUNCTION public.update_raw_documents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
CREATE TRIGGER set_raw_documents_updated_at
    BEFORE UPDATE ON public.candidate_raw_documents
    FOR EACH ROW
    EXECUTE FUNCTION public.update_raw_documents_updated_at();

-- =============================================================================
-- Helper Functions for Raw Documents
-- =============================================================================

-- Function to get raw document for a candidate
CREATE OR REPLACE FUNCTION public.get_candidate_raw_document(p_candidate_id UUID)
RETURNS TABLE (
    id UUID,
    candidate_id UUID,
    raw_text TEXT,
    raw_pdf_url TEXT,
    extraction_metadata JSONB,
    mapped_fields JSONB,
    mapping_method VARCHAR,
    mapping_timestamp TIMESTAMPTZ,
    created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        rd.id,
        rd.candidate_id,
        rd.raw_text,
        rd.raw_pdf_url,
        rd.extraction_metadata,
        rd.mapped_fields,
        rd.mapping_method,
        rd.mapping_timestamp,
        rd.created_at
    FROM public.candidate_raw_documents rd
    WHERE rd.candidate_id = p_candidate_id
    ORDER BY rd.created_at DESC
    LIMIT 1;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_candidate_raw_document(UUID) TO authenticated;

-- Function to search candidates by CV content
CREATE OR REPLACE FUNCTION public.search_candidates_by_cv_content(
    p_search_text TEXT,
    p_limit INT DEFAULT 20
)
RETURNS TABLE (
    candidate_id UUID,
    candidate_name TEXT,
    candidate_email TEXT,
    match_rank REAL,
    text_snippet TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        c.id as candidate_id,
        c.full_name as candidate_name,
        c.email as candidate_email,
        ts_rank(to_tsvector('english', rd.raw_text), plainto_tsquery('english', p_search_text)) as match_rank,
        substring(rd.raw_text, 1, 200) as text_snippet
    FROM public.candidates c
    INNER JOIN public.candidate_raw_documents rd ON c.id = rd.candidate_id
    WHERE to_tsvector('english', rd.raw_text) @@ plainto_tsquery('english', p_search_text)
    ORDER BY match_rank DESC
    LIMIT p_limit;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.search_candidates_by_cv_content(TEXT, INT) TO authenticated;

-- =============================================================================
-- Add Comments
-- =============================================================================

COMMENT ON TABLE public.candidate_raw_documents IS 
'Stores raw extracted text from CVs for AI re-mapping and full-text search';

COMMENT ON COLUMN public.candidate_raw_documents.raw_text IS 
'Full text extracted from PDF, preserved for AI field mapping';

COMMENT ON COLUMN public.candidate_raw_documents.extraction_metadata IS 
'Metadata about the extraction process (method, confidence, stats)';

COMMENT ON COLUMN public.candidate_raw_documents.mapped_fields IS 
'AI/Regex mapped fields with confidence scores for each field';

COMMENT ON COLUMN public.candidate_raw_documents.mapping_method IS 
'Method used for field mapping: ai (AI provider), regex (pattern matching), hybrid (both), manual (user edited)';

COMMENT ON FUNCTION public.get_candidate_raw_document(UUID) IS 
'Retrieves the latest raw document for a given candidate';

COMMENT ON FUNCTION public.search_candidates_by_cv_content(TEXT, INT) IS 
'Full-text search across all candidate CVs by content';
