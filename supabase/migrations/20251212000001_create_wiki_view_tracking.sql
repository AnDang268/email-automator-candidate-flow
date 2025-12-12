-- Create wiki view tracking table
-- Track which users have viewed which posts (for "New" badge)

CREATE TABLE IF NOT EXISTS public.user_wiki_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES public.company_wiki_posts(id) ON DELETE CASCADE,
  first_viewed_at TIMESTAMPTZ DEFAULT NOW(),
  last_viewed_at TIMESTAMPTZ DEFAULT NOW(),
  view_count INTEGER DEFAULT 1,
  
  UNIQUE(user_id, post_id)
);

-- Index for fast queries
CREATE INDEX IF NOT EXISTS idx_user_wiki_views_user_post 
  ON public.user_wiki_views(user_id, post_id);

CREATE INDEX IF NOT EXISTS idx_user_wiki_views_post 
  ON public.user_wiki_views(post_id);

-- RLS Policies
ALTER TABLE public.user_wiki_views ENABLE ROW LEVEL SECURITY;

-- Users can view their own viewing history
DROP POLICY IF EXISTS "user_wiki_views_select" ON public.user_wiki_views;
CREATE POLICY "user_wiki_views_select" ON public.user_wiki_views
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own views
DROP POLICY IF EXISTS "user_wiki_views_insert" ON public.user_wiki_views;
CREATE POLICY "user_wiki_views_insert" ON public.user_wiki_views
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own views
DROP POLICY IF EXISTS "user_wiki_views_update" ON public.user_wiki_views;
CREATE POLICY "user_wiki_views_update" ON public.user_wiki_views
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Function to mark post as viewed (upsert)
CREATE OR REPLACE FUNCTION mark_wiki_post_viewed(
  p_post_id UUID
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.user_wiki_views (user_id, post_id, first_viewed_at, last_viewed_at, view_count)
  VALUES (auth.uid(), p_post_id, NOW(), NOW(), 1)
  ON CONFLICT (user_id, post_id) 
  DO UPDATE SET 
    last_viewed_at = NOW(),
    view_count = user_wiki_views.view_count + 1;
END;
$$;

COMMENT ON TABLE public.user_wiki_views IS 'Tracks which users have viewed which wiki posts for "New" badge';
COMMENT ON FUNCTION mark_wiki_post_viewed IS 'Mark a wiki post as viewed by current user (upsert)';
