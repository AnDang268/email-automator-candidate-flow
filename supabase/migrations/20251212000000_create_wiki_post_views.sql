-- Create wiki_post_views table to track which posts user has viewed
-- Purpose: Show "New" badge for unviewed posts

CREATE TABLE IF NOT EXISTS public.wiki_post_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Foreign keys
  post_id UUID NOT NULL REFERENCES public.company_wiki_posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- View tracking
  viewed_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Unique constraint: One view record per user per post
  CONSTRAINT unique_user_post_view UNIQUE (post_id, user_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_wiki_views_user_id 
  ON public.wiki_post_views(user_id);

CREATE INDEX IF NOT EXISTS idx_wiki_views_post_id 
  ON public.wiki_post_views(post_id);

CREATE INDEX IF NOT EXISTS idx_wiki_views_viewed_at 
  ON public.wiki_post_views(viewed_at DESC);

-- Enable RLS
ALTER TABLE public.wiki_post_views ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Users can view their own view history
DROP POLICY IF EXISTS "Users can view own view history" ON public.wiki_post_views;
CREATE POLICY "Users can view own view history" 
  ON public.wiki_post_views FOR SELECT
  USING (auth.uid() = user_id);

-- Users can mark posts as viewed
DROP POLICY IF EXISTS "Users can mark posts as viewed" ON public.wiki_post_views;
CREATE POLICY "Users can mark posts as viewed" 
  ON public.wiki_post_views FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own view history
DROP POLICY IF EXISTS "Users can delete own view history" ON public.wiki_post_views;
CREATE POLICY "Users can delete own view history" 
  ON public.wiki_post_views FOR DELETE
  USING (auth.uid() = user_id);

-- Comments
COMMENT ON TABLE public.wiki_post_views IS 'Tracks which Wiki posts each user has viewed';
COMMENT ON COLUMN public.wiki_post_views.post_id IS 'Reference to wiki post';
COMMENT ON COLUMN public.wiki_post_views.user_id IS 'User who viewed the post (NULL = anonymous)';
COMMENT ON COLUMN public.wiki_post_views.viewed_at IS 'Timestamp when post was viewed';
