-- Migration: Track Wiki Notification Reads
-- Purpose: Separate tracking for notification bell reads (different from post views)
-- Date: 2025-12-13

-- Create notification_reads table
CREATE TABLE IF NOT EXISTS public.wiki_notification_reads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.company_wiki_posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Anonymous tracking
  device_fingerprint TEXT,
  ip_address INET,
  
  read_at TIMESTAMPTZ DEFAULT NOW()
);

-- Unique indexes with partial conditions (cannot use WHERE in CONSTRAINT)
CREATE UNIQUE INDEX IF NOT EXISTS unique_notification_read_auth 
  ON public.wiki_notification_reads(post_id, user_id) 
  WHERE user_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS unique_notification_read_anon 
  ON public.wiki_notification_reads(post_id, device_fingerprint) 
  WHERE user_id IS NULL AND device_fingerprint IS NOT NULL;

-- Regular indexes
CREATE INDEX IF NOT EXISTS idx_wiki_notif_reads_post ON public.wiki_notification_reads(post_id);
CREATE INDEX IF NOT EXISTS idx_wiki_notif_reads_user ON public.wiki_notification_reads(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_wiki_notif_reads_fingerprint ON public.wiki_notification_reads(device_fingerprint) WHERE device_fingerprint IS NOT NULL;

-- RLS
ALTER TABLE public.wiki_notification_reads ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "wiki_notif_reads_select_own" ON public.wiki_notification_reads;
DROP POLICY IF EXISTS "wiki_notif_reads_insert" ON public.wiki_notification_reads;

-- Authenticated users can read their own
CREATE POLICY "wiki_notif_reads_select_own" ON public.wiki_notification_reads
  FOR SELECT
  USING (auth.uid() = user_id OR user_id IS NULL);

-- Anyone can insert (authenticated or anonymous)
CREATE POLICY "wiki_notif_reads_insert" ON public.wiki_notification_reads
  FOR INSERT
  WITH CHECK (
    (auth.uid() IS NOT NULL AND auth.uid() = user_id) OR
    (auth.uid() IS NULL AND user_id IS NULL)
  );

-- Drop existing functions if they exist (to avoid return type conflict)
DROP FUNCTION IF EXISTS mark_notification_read(UUID, TEXT);
DROP FUNCTION IF EXISTS get_unread_notification_ids(TEXT);

-- Function to mark notification as read
CREATE OR REPLACE FUNCTION mark_notification_read(
  p_post_id UUID,
  p_device_fingerprint TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
BEGIN
  -- Get current user ID (NULL if anonymous)
  v_user_id := auth.uid();
  
  -- Insert or ignore if already exists
  -- Use different conflict targets based on authenticated vs anonymous
  IF v_user_id IS NOT NULL THEN
    -- Authenticated user: conflict on (post_id, user_id)
    INSERT INTO public.wiki_notification_reads (post_id, user_id, device_fingerprint, ip_address)
    VALUES (p_post_id, v_user_id, NULL, inet_client_addr())
    ON CONFLICT (post_id, user_id) DO NOTHING;
  ELSE
    -- Anonymous user: conflict on (post_id, device_fingerprint)
    INSERT INTO public.wiki_notification_reads (post_id, user_id, device_fingerprint, ip_address)
    VALUES (p_post_id, NULL, p_device_fingerprint, inet_client_addr())
    ON CONFLICT (post_id, device_fingerprint) DO NOTHING;
  END IF;
END;
$$;

-- Function to get unread post IDs
CREATE OR REPLACE FUNCTION get_unread_notification_ids(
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
    -- Authenticated user: get ALL public posts not in notification_reads
    RETURN QUERY
    SELECT p.id
    FROM public.company_wiki_posts p
    WHERE p.is_public = true
      AND p.id NOT IN (
        SELECT nr.post_id 
        FROM public.wiki_notification_reads nr 
        WHERE nr.user_id = v_user_id
      )
    ORDER BY p.published_at DESC;
  ELSE
    -- Anonymous user: get ALL public posts not in notification_reads by fingerprint
    RETURN QUERY
    SELECT p.id
    FROM public.company_wiki_posts p
    WHERE p.is_public = true
      AND (
        p_device_fingerprint IS NULL OR
        p.id NOT IN (
          SELECT nr.post_id 
          FROM public.wiki_notification_reads nr 
          WHERE nr.device_fingerprint = p_device_fingerprint
        )
      )
    ORDER BY p.published_at DESC;
  END IF;
END;
$$;

COMMENT ON TABLE public.wiki_notification_reads IS 'Track which notifications user has dismissed/read';
COMMENT ON FUNCTION mark_notification_read IS 'Mark a notification as read (authenticated or anonymous)';
COMMENT ON FUNCTION get_unread_notification_ids IS 'Get list of unread post IDs for notification bell';
