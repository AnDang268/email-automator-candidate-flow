-- Add auto_publish column to docsign_documents
ALTER TABLE public.docsign_documents 
ADD COLUMN IF NOT EXISTS auto_publish BOOLEAN DEFAULT false;

-- Comment for clarity
COMMENT ON COLUMN public.docsign_documents.auto_publish IS 'Whether to automatically set the linked Wiki post to Public upon completion of signing';
