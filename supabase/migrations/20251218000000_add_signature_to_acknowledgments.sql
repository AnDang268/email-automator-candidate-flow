-- Add signature data column to wiki_post_acknowledgments table
-- This allows storing digital signatures (base64 encoded images) when users acknowledge documents

ALTER TABLE public.wiki_post_acknowledgments
  ADD COLUMN signature_data TEXT;

COMMENT ON COLUMN public.wiki_post_acknowledgments.signature_data IS
  'Base64 encoded signature image data when user signs to acknowledge the document';
