-- Add foreign key constraints for wiki_post_acknowledgments table
-- This enables Supabase PostgREST to perform nested queries

-- Add foreign key to company_wiki_posts
ALTER TABLE public.wiki_post_acknowledgments
  ADD CONSTRAINT fk_wiki_acknowledgment_post
  FOREIGN KEY (post_id)
  REFERENCES public.company_wiki_posts(id)
  ON DELETE CASCADE;

-- Add foreign key to user_profiles (nullable for anonymous users)
ALTER TABLE public.wiki_post_acknowledgments
  ADD CONSTRAINT fk_wiki_acknowledgment_user
  FOREIGN KEY (user_id)
  REFERENCES public.user_profiles(id)
  ON DELETE SET NULL;

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_wiki_ack_post_id
  ON public.wiki_post_acknowledgments(post_id);

CREATE INDEX IF NOT EXISTS idx_wiki_ack_user_id
  ON public.wiki_post_acknowledgments(user_id)
  WHERE user_id IS NOT NULL;

COMMENT ON CONSTRAINT fk_wiki_acknowledgment_post ON public.wiki_post_acknowledgments IS
  'Foreign key to company_wiki_posts - enables nested queries in PostgREST';

COMMENT ON CONSTRAINT fk_wiki_acknowledgment_user ON public.wiki_post_acknowledgments IS
  'Foreign key to user_profiles - nullable for anonymous acknowledgments';
