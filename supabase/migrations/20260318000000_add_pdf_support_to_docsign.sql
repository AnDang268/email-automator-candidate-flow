-- Add PDF support to DocSign documents
ALTER TABLE public.docsign_documents 
ADD COLUMN IF NOT EXISTS is_pdf_doc BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS pdf_url TEXT,
ADD COLUMN IF NOT EXISTS is_raw_html BOOLEAN DEFAULT false;

COMMENT ON COLUMN public.docsign_documents.is_pdf_doc IS 'Whether the main content is a PDF file instead of HTML';
COMMENT ON COLUMN public.docsign_documents.pdf_url IS 'URL of the original PDF content file';
COMMENT ON COLUMN public.docsign_documents.is_raw_html IS 'Whether the content is a raw HTML import (e.g. Google Sheets). If true, skip KTT template header/title/recipients when rendering.';
