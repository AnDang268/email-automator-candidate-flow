-- Fix duplicate foreign key relationship error
-- Drop old foreign keys before creating new ones

-- First, check and drop any existing foreign key constraints
DO $$
BEGIN
    -- Drop fk_wiki_acknowledgment_post if exists
    IF EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'fk_wiki_acknowledgment_post'
        AND conrelid = 'public.wiki_post_acknowledgments'::regclass
    ) THEN
        ALTER TABLE public.wiki_post_acknowledgments
        DROP CONSTRAINT fk_wiki_acknowledgment_post;
    END IF;

    -- Drop fk_wiki_acknowledgment_user if exists
    IF EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'fk_wiki_acknowledgment_user'
        AND conrelid = 'public.wiki_post_acknowledgments'::regclass
    ) THEN
        ALTER TABLE public.wiki_post_acknowledgments
        DROP CONSTRAINT fk_wiki_acknowledgment_user;
    END IF;

    -- Drop any other foreign keys on post_id
    FOR r IN (
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.wiki_post_acknowledgments'::regclass
        AND contype = 'f'
        AND conkey::text LIKE '%post_id%'
        AND conname != 'fk_wiki_acknowledgment_post'
    ) LOOP
        EXECUTE format('ALTER TABLE public.wiki_post_acknowledgments DROP CONSTRAINT %I', r.conname);
    END LOOP;

    -- Drop any other foreign keys on user_id
    FOR r IN (
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.wiki_post_acknowledgments'::regclass
        AND contype = 'f'
        AND conkey::text LIKE '%user_id%'
        AND conname != 'fk_wiki_acknowledgment_user'
    ) LOOP
        EXECUTE format('ALTER TABLE public.wiki_post_acknowledgments DROP CONSTRAINT %I', r.conname);
    END LOOP;
END $$;

-- Now add clean foreign keys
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

-- Add comments
COMMENT ON CONSTRAINT fk_wiki_acknowledgment_post ON public.wiki_post_acknowledgments IS
  'Foreign key to company_wiki_posts - enables nested queries in PostgREST';

COMMENT ON CONSTRAINT fk_wiki_acknowledgment_user ON public.wiki_post_acknowledgments IS
  'Foreign key to profiles - nullable for anonymous acknowledgments';
