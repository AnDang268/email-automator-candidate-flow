-- =====================================================
-- APPLY WIKI VIEW TRACKING MIGRATION TO PRODUCTION
-- =====================================================
-- Copy toàn bộ nội dung này và paste vào Supabase SQL Editor
-- Chạy để tạo user_wiki_views table và function

-- Step 1: Create wiki view tracking table
CREATE TABLE IF NOT EXISTS public.user_wiki_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES public.company_wiki_posts(id) ON DELETE CASCADE,
  first_viewed_at TIMESTAMPTZ DEFAULT NOW(),
  last_viewed_at TIMESTAMPTZ DEFAULT NOW(),
  view_count INTEGER DEFAULT 1,
  
  UNIQUE(user_id, post_id)
);

-- Step 2: Create indexes
CREATE INDEX IF NOT EXISTS idx_user_wiki_views_user_post 
  ON public.user_wiki_views(user_id, post_id);

CREATE INDEX IF NOT EXISTS idx_user_wiki_views_post 
  ON public.user_wiki_views(post_id);

-- Step 3: Enable RLS
ALTER TABLE public.user_wiki_views ENABLE ROW LEVEL SECURITY;

-- Step 4: Create RLS policies
DROP POLICY IF EXISTS "user_wiki_views_select" ON public.user_wiki_views;
CREATE POLICY "user_wiki_views_select" ON public.user_wiki_views
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_wiki_views_insert" ON public.user_wiki_views;
CREATE POLICY "user_wiki_views_insert" ON public.user_wiki_views
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_wiki_views_update" ON public.user_wiki_views;
CREATE POLICY "user_wiki_views_update" ON public.user_wiki_views
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_wiki_views_delete" ON public.user_wiki_views;
CREATE POLICY "user_wiki_views_delete" ON public.user_wiki_views
  FOR DELETE
  USING (auth.uid() = user_id);

-- Step 5: Create function to mark post as viewed
CREATE OR REPLACE FUNCTION mark_wiki_post_viewed(
  p_post_id UUID
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO user_wiki_views (user_id, post_id, view_count)
  VALUES (auth.uid(), p_post_id, 1)
  ON CONFLICT (user_id, post_id) 
  DO UPDATE SET 
    last_viewed_at = NOW(),
    view_count = user_wiki_views.view_count + 1;
END;
$$;

-- Step 6: Verify table created
SELECT 
  'user_wiki_views table created successfully!' AS status,
  COUNT(*) AS current_records
FROM public.user_wiki_views;

-- Step 7: Verify function created
SELECT 
  routine_name,
  'Function created successfully!' AS status
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'mark_wiki_post_viewed';
