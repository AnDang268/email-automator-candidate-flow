-- Migration: Allow Anonymous Wiki Post Acknowledgment
-- Purpose: Let anonymous users acknowledge posts using IP + device fingerprint
-- Date: 2025-12-13

-- Step 1: Make user_id nullable (allow anonymous acknowledgments)
ALTER TABLE public.wiki_post_acknowledgments 
  ALTER COLUMN user_id DROP NOT NULL;

-- Step 2: Add device fingerprint column for anonymous tracking
ALTER TABLE public.wiki_post_acknowledgments 
  ADD COLUMN IF NOT EXISTS device_fingerprint TEXT,
  ADD COLUMN IF NOT EXISTS browser TEXT,
  ADD COLUMN IF NOT EXISTS os TEXT,
  ADD COLUMN IF NOT EXISTS device_type TEXT CHECK (device_type IN ('mobile', 'tablet', 'desktop', 'unknown'));

-- Step 3: Drop old unique constraint (post_id, user_id)
ALTER TABLE public.wiki_post_acknowledgments 
  DROP CONSTRAINT IF EXISTS wiki_post_acknowledgments_post_id_user_id_key;

-- Step 4: Create new unique constraints
-- For authenticated users: unique per (post_id, user_id)
CREATE UNIQUE INDEX IF NOT EXISTS idx_wiki_ack_auth_unique 
  ON public.wiki_post_acknowledgments(post_id, user_id)
  WHERE user_id IS NOT NULL;

-- For anonymous users: unique per (post_id, ip_address, device_fingerprint)
CREATE UNIQUE INDEX IF NOT EXISTS idx_wiki_ack_anon_unique 
  ON public.wiki_post_acknowledgments(post_id, ip_address, device_fingerprint)
  WHERE user_id IS NULL AND ip_address IS NOT NULL AND device_fingerprint IS NOT NULL;

-- Step 5: Update RLS policies for anonymous acknowledgment
DROP POLICY IF EXISTS "wiki_ack_insert_own" ON public.wiki_post_acknowledgments;
CREATE POLICY "wiki_ack_insert_own" ON public.wiki_post_acknowledgments
  FOR INSERT
  WITH CHECK (
    -- Authenticated users can only insert their own
    (auth.uid() IS NOT NULL AND auth.uid() = user_id) OR
    -- Anonymous users can insert (user_id IS NULL)
    (auth.uid() IS NULL AND user_id IS NULL)
  );

-- Step 6: Allow anonymous read of own acknowledgments
DROP POLICY IF EXISTS "wiki_ack_anon_read" ON public.wiki_post_acknowledgments;
CREATE POLICY "wiki_ack_anon_read" ON public.wiki_post_acknowledgments
  FOR SELECT
  USING (
    -- Authenticated users can read their own
    auth.uid() = user_id OR
    -- Admin can read all (existing policy covers this)
    -- Anonymous read handled by application layer (IP check)
    user_id IS NULL
  );

-- Step 7: Create function to check anonymous acknowledgment
CREATE OR REPLACE FUNCTION check_anonymous_acknowledgment(
  p_post_id UUID,
  p_ip_address TEXT,
  p_device_fingerprint TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.wiki_post_acknowledgments
    WHERE post_id = p_post_id
      AND ip_address = p_ip_address
      AND device_fingerprint = p_device_fingerprint
      AND user_id IS NULL
  );
END;
$$;

COMMENT ON FUNCTION check_anonymous_acknowledgment IS 'Check if anonymous user (by IP + fingerprint) has acknowledged a post';

-- Step 8: Add indexes for anonymous queries
CREATE INDEX IF NOT EXISTS idx_wiki_ack_ip_fingerprint 
  ON public.wiki_post_acknowledgments(ip_address, device_fingerprint)
  WHERE user_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_wiki_ack_post_ip 
  ON public.wiki_post_acknowledgments(post_id, ip_address)
  WHERE user_id IS NULL;

COMMENT ON COLUMN public.wiki_post_acknowledgments.device_fingerprint IS 'Browser fingerprint for anonymous user tracking';
COMMENT ON COLUMN public.wiki_post_acknowledgments.user_id IS 'User ID (NULL for anonymous acknowledgments)';
