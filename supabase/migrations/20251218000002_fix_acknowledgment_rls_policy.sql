-- Fix RLS policy for admin to read all acknowledgments
-- The wiki_ack_anon_read policy is conflicting with admin access

-- Drop the conflicting policy
DROP POLICY IF EXISTS "wiki_ack_anon_read" ON public.wiki_post_acknowledgments;

-- Recreate comprehensive read policy that handles all cases
DROP POLICY IF EXISTS "wiki_ack_read_comprehensive" ON public.wiki_post_acknowledgments;
CREATE POLICY "wiki_ack_read_comprehensive" ON public.wiki_post_acknowledgments
  FOR SELECT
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
    -- Anonymous users can read anonymous acknowledgments (for checking if already acknowledged)
    (auth.uid() IS NULL AND user_id IS NULL)
  );

COMMENT ON POLICY "wiki_ack_read_comprehensive" ON public.wiki_post_acknowledgments IS
  'Comprehensive read policy: admins see all, users see their own, anonymous see anonymous records';
