-- Add docsign_id to company_wiki_posts to link with DocSign documents
ALTER TABLE public.company_wiki_posts 
ADD COLUMN IF NOT EXISTS docsign_id UUID REFERENCES public.docsign_documents(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.company_wiki_posts.docsign_id IS 'Reference to the DocSign document this post originated from';

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_wiki_posts_docsign_id ON public.company_wiki_posts(docsign_id);
