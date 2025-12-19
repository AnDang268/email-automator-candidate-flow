-- Simple approach: Drop ALL constraints on wiki_post_acknowledgments then recreate
-- This ensures no duplicates remain

-- Step 1: Drop ALL foreign key constraints
ALTER TABLE public.wiki_post_acknowledgments
  DROP CONSTRAINT IF EXISTS wiki_post_acknowledgments_post_id_fkey CASCADE;

ALTER TABLE public.wiki_post_acknowledgments
  DROP CONSTRAINT IF EXISTS wiki_post_acknowledgments_user_id_fkey CASCADE;

ALTER TABLE public.wiki_post_acknowledgments
  DROP CONSTRAINT IF EXISTS fk_wiki_acknowledgment_post CASCADE;

ALTER TABLE public.wiki_post_acknowledgments
  DROP CONSTRAINT IF EXISTS fk_wiki_acknowledgment_user CASCADE;

-- Drop any other possible foreign key names
ALTER TABLE public.wiki_post_acknowledgments
  DROP CONSTRAINT IF EXISTS wiki_ack_post_fk CASCADE;

ALTER TABLE public.wiki_post_acknowledgments
  DROP CONSTRAINT IF EXISTS wiki_ack_user_fk CASCADE;

-- Step 2: Recreate ONLY the two we need
ALTER TABLE public.wiki_post_acknowledgments
  ADD CONSTRAINT fk_wiki_acknowledgment_post
  FOREIGN KEY (post_id)
  REFERENCES public.company_wiki_posts(id)
  ON DELETE CASCADE;

ALTER TABLE public.wiki_post_acknowledgments
  ADD CONSTRAINT fk_wiki_acknowledgment_user
  FOREIGN KEY (user_id)
  REFERENCES public.profiles(id)
  ON DELETE SET NULL;

-- Step 3: Create indexes
CREATE INDEX IF NOT EXISTS idx_wiki_ack_post_id
  ON public.wiki_post_acknowledgments(post_id);

CREATE INDEX IF NOT EXISTS idx_wiki_ack_user_id
  ON public.wiki_post_acknowledgments(user_id)
  WHERE user_id IS NOT NULL;
