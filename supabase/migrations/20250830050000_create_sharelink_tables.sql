-- ShareLink Document Processing Tables
-- Migration for ShareLink and GPT Crawler functionality

-- ShareLink processing history table
CREATE TABLE IF NOT EXISTS public.sharelink_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    source_url TEXT NOT NULL,
    source_platform TEXT NOT NULL,
    title TEXT,
    content_summary TEXT,
    word_count INTEGER DEFAULT 0,
    generated_formats TEXT[], -- ['markdown', 'pdf', 'docx']
    file_urls JSONB, -- {markdown: 'url', pdf: 'url', docx: 'url'}
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Content extraction cache table
CREATE TABLE IF NOT EXISTS public.sharelink_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url_hash TEXT UNIQUE NOT NULL,
    source_url TEXT NOT NULL,
    extracted_content JSONB,
    extraction_method TEXT,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Batch processing jobs table
CREATE TABLE IF NOT EXISTS public.sharelink_batch_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    job_title TEXT NOT NULL,
    urls TEXT[] NOT NULL,
    total_urls INTEGER NOT NULL,
    processed_urls INTEGER DEFAULT 0,
    successful_urls INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
    knowledge_file_url TEXT,
    error_details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);

-- Knowledge files table (for Custom GPT exports)
CREATE TABLE IF NOT EXISTS public.knowledge_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    file_url TEXT NOT NULL,
    file_size BIGINT,
    total_pages INTEGER DEFAULT 0,
    total_words INTEGER DEFAULT 0,
    source_type TEXT DEFAULT 'sharelinks', -- 'sharelinks', 'documents', 'mixed'
    export_format TEXT DEFAULT 'custom_gpt', -- 'custom_gpt', 'openai_assistant'
    batch_job_id UUID REFERENCES sharelink_batch_jobs(id) ON DELETE SET NULL,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_sharelink_documents_user_id ON sharelink_documents(user_id);
CREATE INDEX IF NOT EXISTS idx_sharelink_documents_platform ON sharelink_documents(source_platform);
CREATE INDEX IF NOT EXISTS idx_sharelink_documents_created_at ON sharelink_documents(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sharelink_cache_hash ON sharelink_cache(url_hash);
CREATE INDEX IF NOT EXISTS idx_sharelink_cache_expires ON sharelink_cache(expires_at);
CREATE INDEX IF NOT EXISTS idx_sharelink_cache_created_at ON sharelink_cache(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sharelink_batch_jobs_user_id ON sharelink_batch_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_sharelink_batch_jobs_status ON sharelink_batch_jobs(status);
CREATE INDEX IF NOT EXISTS idx_sharelink_batch_jobs_created_at ON sharelink_batch_jobs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_knowledge_files_user_id ON knowledge_files(user_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_files_export_format ON knowledge_files(export_format);
CREATE INDEX IF NOT EXISTS idx_knowledge_files_created_at ON knowledge_files(created_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE sharelink_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE sharelink_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE sharelink_batch_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_files ENABLE ROW LEVEL SECURITY;

-- RLS Policies for sharelink_documents
CREATE POLICY "Users can view their own sharelink documents"
    ON sharelink_documents FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own sharelink documents"
    ON sharelink_documents FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sharelink documents"
    ON sharelink_documents FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sharelink documents"
    ON sharelink_documents FOR DELETE
    USING (auth.uid() = user_id);

-- RLS Policies for sharelink_cache (read-only for users)
CREATE POLICY "Users can view sharelink cache"
    ON sharelink_cache FOR SELECT
    USING (true); -- Cache is shared but expires

-- RLS Policies for sharelink_batch_jobs
CREATE POLICY "Users can view their own batch jobs"
    ON sharelink_batch_jobs FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own batch jobs"
    ON sharelink_batch_jobs FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own batch jobs"
    ON sharelink_batch_jobs FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own batch jobs"
    ON sharelink_batch_jobs FOR DELETE
    USING (auth.uid() = user_id);

-- RLS Policies for knowledge_files
CREATE POLICY "Users can view their own knowledge files"
    ON knowledge_files FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own knowledge files"
    ON knowledge_files FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own knowledge files"
    ON knowledge_files FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own knowledge files"
    ON knowledge_files FOR DELETE
    USING (auth.uid() = user_id);

-- Create trigger for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers
CREATE TRIGGER update_sharelink_documents_updated_at
    BEFORE UPDATE ON sharelink_documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sharelink_batch_jobs_updated_at
    BEFORE UPDATE ON sharelink_batch_jobs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_knowledge_files_updated_at
    BEFORE UPDATE ON knowledge_files
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Comments for documentation
COMMENT ON TABLE sharelink_documents IS 'Stores individual sharelink processing results';
COMMENT ON TABLE sharelink_cache IS 'Caches extracted content to avoid re-processing same URLs';
COMMENT ON TABLE sharelink_batch_jobs IS 'Tracks batch processing jobs for multiple sharelinks';
COMMENT ON TABLE knowledge_files IS 'Stores generated knowledge files for Custom GPT upload';

COMMENT ON COLUMN sharelink_documents.source_platform IS 'Platform type: chatgpt, google_docs, notion, etc.';
COMMENT ON COLUMN sharelink_documents.generated_formats IS 'Array of generated document formats';
COMMENT ON COLUMN sharelink_documents.file_urls IS 'JSON object with download URLs for each format';

COMMENT ON COLUMN sharelink_cache.url_hash IS 'SHA256 hash of the source URL for caching';
COMMENT ON COLUMN sharelink_cache.extraction_method IS 'Method used for extraction: nextdata, fallback, etc.';

COMMENT ON COLUMN sharelink_batch_jobs.status IS 'Job status: pending, processing, completed, failed';
COMMENT ON COLUMN knowledge_files.export_format IS 'Target format: custom_gpt, openai_assistant';

