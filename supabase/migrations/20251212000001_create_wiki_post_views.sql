-- Create table to track which posts users have viewed
-- Purpose: Show "New" badge for unread posts

CREATE TABLE IF NOT EXISTS public.wiki_post_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.company_wiki_posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- For anonymous users, use session/device identifier
  session_id TEXT,
  
  -- Prevent duplicate views
  CONSTRAINT unique_user_post_view UNIQUE NULLS NOT DISTINCT (post_id, user_id, session_id),
  
  -- Either user_id or session_id must be present
  CONSTRAINT check_viewer CHECK (user_id IS NOT NULL OR session_id IS NOT NULL)
);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_wiki_post_views_post_id ON public.wiki_post_views(post_id);
CREATE INDEX IF NOT EXISTS idx_wiki_post_views_user_id ON public.wiki_post_views(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_wiki_post_views_session_id ON public.wiki_post_views(session_id) WHERE session_id IS NOT NULL;

-- RLS Policies
ALTER TABLE public.wiki_post_views ENABLE ROW LEVEL SECURITY;

-- Anyone can insert their own view record
DROP POLICY IF EXISTS "Users can track their own views" ON public.wiki_post_views;
CREATE POLICY "Users can track their own views" ON public.wiki_post_views
  FOR INSERT
  WITH CHECK (
    (auth.uid() = user_id) OR 
    (auth.uid() IS NULL AND session_id IS NOT NULL)
  );

-- Users can read their own view history
DROP POLICY IF EXISTS "Users can read their own view history" ON public.wiki_post_views;
CREATE POLICY "Users can read their own view history" ON public.wiki_post_views
  FOR SELECT
  USING (
    (auth.uid() = user_id) OR 
    (auth.uid() IS NULL AND session_id IS NOT NULL)
  );

-- Users can delete their own view history
DROP POLICY IF EXISTS "Users can delete their own view history" ON public.wiki_post_views;
CREATE POLICY "Users can delete their own view history" ON public.wiki_post_views
  FOR DELETE
  USING (
    (auth.uid() = user_id) OR 
    (auth.uid() IS NULL AND session_id IS NOT NULL)
  );

-- Comments
COMMENT ON TABLE public.wiki_post_views IS 'Track which Wiki posts users have viewed to show "New" badges';
COMMENT ON COLUMN public.wiki_post_views.session_id IS 'Browser session ID for anonymous users (from localStorage)';
