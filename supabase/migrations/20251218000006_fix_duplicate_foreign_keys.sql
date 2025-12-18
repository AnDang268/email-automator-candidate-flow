-- Fix duplicate foreign key relationship error
-- Drop ALL foreign keys on wiki_post_acknowledgments and recreate clean ones

-- Drop all foreign key constraints on wiki_post_acknowledgments table
DO $$
DECLARE
    constraint_name TEXT;
BEGIN
    -- Loop through all foreign key constraints and drop them
    FOR constraint_name IN (
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.wiki_post_acknowledgments'::regclass
        AND contype = 'f'
    ) LOOP
        EXECUTE format('ALTER TABLE public.wiki_post_acknowledgments DROP CONSTRAINT IF EXISTS %I CASCADE', constraint_name);
    END LOOP;
END $$;

-- Recreate the two foreign keys we need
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

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_wiki_ack_post_id
  ON public.wiki_post_acknowledgments(post_id);

CREATE INDEX IF NOT EXISTS idx_wiki_ack_user_id
  ON public.wiki_post_acknowledgments(user_id)
  WHERE user_id IS NOT NULL;

-- Add comments
COMMENT ON CONSTRAINT fk_wiki_acknowledgment_post ON public.wiki_post_acknowledgments IS
  'Foreign key to company_wiki_posts - enables nested queries in PostgREST';

COMMENT ON CONSTRAINT fk_wiki_acknowledgment_user ON public.wiki_post_acknowledgments IS
  'Foreign key to profiles - nullable for anonymous acknowledgments';

