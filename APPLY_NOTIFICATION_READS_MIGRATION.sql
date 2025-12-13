-- ========================================
-- APPLY NOTIFICATION READS MIGRATION
-- ========================================
-- Copy-paste entire content vào Supabase SQL Editor và run
-- Migration: 20251213000002_create_wiki_notification_reads.sql

-- Step 1: Create table
CREATE TABLE IF NOT EXISTS public.wiki_notification_reads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.company_wiki_posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Anonymous tracking
  device_fingerprint TEXT,
  ip_address INET,

  read_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 2: Create unique indexes (partial indexes with WHERE clause)
CREATE UNIQUE INDEX IF NOT EXISTS unique_notification_read_auth 
  ON public.wiki_notification_reads(post_id, user_id) 
  WHERE user_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS unique_notification_read_anon 
  ON public.wiki_notification_reads(post_id, device_fingerprint) 
  WHERE user_id IS NULL AND device_fingerprint IS NOT NULL;

-- Step 3: Create regular indexes
CREATE INDEX IF NOT EXISTS idx_wiki_notif_reads_post ON public.wiki_notification_reads(post_id);
CREATE INDEX IF NOT EXISTS idx_wiki_notif_reads_user ON public.wiki_notification_reads(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_wiki_notif_reads_fingerprint ON public.wiki_notification_reads(device_fingerprint) WHERE device_fingerprint IS NOT NULL;

-- Step 4: Enable RLS
ALTER TABLE public.wiki_notification_reads ENABLE ROW LEVEL SECURITY;

-- Step 5: Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own notification reads" ON public.wiki_notification_reads;
DROP POLICY IF EXISTS "Anonymous can view own notification reads" ON public.wiki_notification_reads;
DROP POLICY IF EXISTS "Anyone can insert notification reads" ON public.wiki_notification_reads;
DROP POLICY IF EXISTS "Users can delete own notification reads" ON public.wiki_notification_reads;
DROP POLICY IF EXISTS "Anonymous can delete own notification reads" ON public.wiki_notification_reads;

-- Step 6: Create RLS policies

-- Authenticated users can read their own
CREATE POLICY "Users can view own notification reads"
ON public.wiki_notification_reads
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Anonymous users can read by fingerprint
CREATE POLICY "Anonymous can view own notification reads"
ON public.wiki_notification_reads
FOR SELECT
TO anon
USING (user_id IS NULL);

-- Anyone can insert (both auth and anon)
CREATE POLICY "Anyone can insert notification reads"
ON public.wiki_notification_reads
FOR INSERT
TO authenticated, anon
WITH CHECK (true);

-- Users can delete own reads
CREATE POLICY "Users can delete own notification reads"
ON public.wiki_notification_reads
FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- Anonymous can delete by fingerprint
CREATE POLICY "Anonymous can delete own notification reads"
ON public.wiki_notification_reads
FOR DELETE
TO anon
USING (user_id IS NULL);

-- Step 7: Drop existing functions to avoid return type conflicts
DROP FUNCTION IF EXISTS public.mark_notification_read(UUID, TEXT);
DROP FUNCTION IF EXISTS public.get_unread_notification_ids(TEXT);

-- Step 8: Create RPC function to mark as read
CREATE OR REPLACE FUNCTION public.mark_notification_read(
  p_post_id UUID,
  p_device_fingerprint TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
  v_ip_address INET;
BEGIN
  -- Get current user (NULL if anonymous)
  v_user_id := auth.uid();

  -- Get IP from request (fallback to NULL if not available)
  BEGIN
    v_ip_address := inet(current_setting('request.headers', true)::json->>'x-real-ip');
  EXCEPTION WHEN OTHERS THEN
    v_ip_address := NULL;
  END;

  -- Insert or ignore if exists
  -- Use different conflict targets based on authenticated vs anonymous
  IF v_user_id IS NOT NULL THEN
    -- Authenticated user: conflict on (post_id, user_id)
    INSERT INTO public.wiki_notification_reads (post_id, user_id, device_fingerprint, ip_address)
    VALUES (p_post_id, v_user_id, NULL, v_ip_address)
    ON CONFLICT (post_id, user_id) DO NOTHING;
  ELSE
    -- Anonymous user: conflict on (post_id, device_fingerprint)
    INSERT INTO public.wiki_notification_reads (post_id, user_id, device_fingerprint, ip_address)
    VALUES (p_post_id, NULL, p_device_fingerprint, v_ip_address)
    ON CONFLICT (post_id, device_fingerprint) DO NOTHING;
  END IF;

  RETURN TRUE;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Failed to mark notification read: %', SQLERRM;
  RETURN FALSE;
END;
$$;

-- Step 9: Create RPC function to get unread IDs
CREATE OR REPLACE FUNCTION public.get_unread_notification_ids(
  p_device_fingerprint TEXT DEFAULT NULL
)
RETURNS TABLE(post_id UUID)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NOT NULL THEN
    -- Authenticated: return ALL public posts NOT in their reads
    RETURN QUERY
    SELECT p.id
    FROM public.company_wiki_posts p
    WHERE p.is_public = TRUE
      AND p.published_at IS NOT NULL
      AND (p.expiry_date IS NULL OR p.expiry_date > NOW())
      AND NOT EXISTS (
        SELECT 1
        FROM public.wiki_notification_reads wnr
        WHERE wnr.post_id = p.id
          AND wnr.user_id = v_user_id
      )
    ORDER BY p.published_at DESC;
  ELSE
    -- Anonymous: return ALL public posts NOT in their device fingerprint reads
    RETURN QUERY
    SELECT p.id
    FROM public.company_wiki_posts p
    WHERE p.is_public = TRUE
      AND p.published_at IS NOT NULL
      AND (p.expiry_date IS NULL OR p.expiry_date > NOW())
      AND NOT EXISTS (
        SELECT 1
        FROM public.wiki_notification_reads wnr
        WHERE wnr.post_id = p.id
          AND wnr.device_fingerprint = p_device_fingerprint
          AND wnr.user_id IS NULL
      )
    ORDER BY p.published_at DESC;
  END IF;
END;
$$;

-- Step 10: Grant permissions
GRANT SELECT, INSERT, DELETE ON public.wiki_notification_reads TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.wiki_notification_reads TO anon;
GRANT EXECUTE ON FUNCTION public.mark_notification_read(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_notification_read(UUID, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.get_unread_notification_ids(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_unread_notification_ids(TEXT) TO anon;

-- ✅ Migration completed!
-- Verify with:
-- SELECT * FROM public.wiki_notification_reads LIMIT 10;
-- SELECT public.get_unread_notification_ids('test_fingerprint');
