-- Comprehensive RLS fix for Wiki Analytics
-- Fix both acknowledgments and view details access for admin

-- ============================================
-- PART 1: Fix wiki_post_acknowledgments RLS
-- ============================================

-- Drop old conflicting policies
DROP POLICY IF EXISTS "wiki_ack_anon_read" ON public.wiki_post_acknowledgments;
DROP POLICY IF EXISTS "wiki_ack_read_own" ON public.wiki_post_acknowledgments;
DROP POLICY IF EXISTS "wiki_ack_admin_read" ON public.wiki_post_acknowledgments;
DROP POLICY IF EXISTS "wiki_ack_read_comprehensive" ON public.wiki_post_acknowledgments;

-- Create single comprehensive read policy
CREATE POLICY "wiki_ack_read_all" ON public.wiki_post_acknowledgments
  FOR SELECT
  TO authenticated, anon
  USING (
    -- Admin can read all
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'hr_admin', 'super_admin')
      AND is_active = true
    )
    OR
    -- Authenticated users can read their own
    (auth.uid() IS NOT NULL AND auth.uid() = user_id)
    OR
    -- Anonymous users can read anonymous records
    (auth.uid() IS NULL AND user_id IS NULL)
  );

-- ============================================
-- PART 2: Fix wiki_post_views RLS for admin
-- ============================================

-- Drop old policies
DROP POLICY IF EXISTS "wiki_views_read_own" ON public.wiki_post_views;
DROP POLICY IF EXISTS "wiki_views_admin_read" ON public.wiki_post_views;
DROP POLICY IF EXISTS "Users can read their own view history" ON public.wiki_post_views;
DROP POLICY IF EXISTS "Users can view own view history" ON public.wiki_post_views;

-- Create comprehensive read policy
CREATE POLICY "wiki_views_read_all" ON public.wiki_post_views
  FOR SELECT
  TO authenticated, anon
  USING (
    -- Admin can read all
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'hr_admin', 'super_admin')
      AND is_active = true
    )
    OR
    -- Users can read their own
    (auth.uid() IS NOT NULL AND auth.uid() = user_id)
    OR
    -- Anonymous can read anonymous
    (auth.uid() IS NULL AND user_id IS NULL)
  );

-- ============================================
-- PART 3: Grant permissions on views
-- ============================================

-- Grant select on all analytics views
GRANT SELECT ON public.wiki_post_analytics TO authenticated;
GRANT SELECT ON public.wiki_post_view_details TO authenticated;

-- Add comments
COMMENT ON POLICY "wiki_ack_read_all" ON public.wiki_post_acknowledgments IS
  'Allow admins to see all acknowledgments, users see their own';

COMMENT ON POLICY "wiki_views_read_all" ON public.wiki_post_views IS
  'Allow admins to see all views, users see their own';
