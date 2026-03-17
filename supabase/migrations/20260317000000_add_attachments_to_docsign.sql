-- Add attachment columns and config to docsign_documents
ALTER TABLE public.docsign_documents 
ADD COLUMN IF NOT EXISTS attachment_urls TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS attachment_paths TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS signing_config JSONB DEFAULT '{}';

-- Update RLS policies if needed (already broad for admins)
COMMENT ON COLUMN public.docsign_documents.attachment_urls IS 'JSON-like array of public URLs for attached documents';
COMMENT ON COLUMN public.docsign_documents.attachment_paths IS 'Storage paths for attached documents';
COMMENT ON COLUMN public.docsign_documents.signing_config IS 'Configuration for signing behavior (e.g. scroll requirement, initials mode)';
