-- ========================================
-- WIKI NOTIFICATION READS TABLE
-- Copy-paste TOÀN BỘ vào Supabase SQL Editor
-- ========================================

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

-- Step 2: Create unique indexes
CREATE UNIQUE INDEX IF NOT EXISTS unique_notification_read_auth 
  ON public.wiki_notification_reads(post_id, user_id) 
  WHERE user_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS unique_notification_read_anon 
  ON public.wiki_notification_reads(post_id, device_fingerprint) 
  WHERE user_id IS NULL AND device_fingerprint IS NOT NULL;

-- Step 3: Create performance indexes
CREATE INDEX IF NOT EXISTS idx_wiki_notif_reads_post ON public.wiki_notification_reads(post_id);
CREATE INDEX IF NOT EXISTS idx_wiki_notif_reads_user ON public.wiki_notification_reads(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_wiki_notif_reads_fingerprint ON public.wiki_notification_reads(device_fingerprint) WHERE device_fingerprint IS NOT NULL;

-- Step 4: Enable RLS
ALTER TABLE public.wiki_notification_reads ENABLE ROW LEVEL SECURITY;

-- Step 5: Drop old policies (if exist)
DROP POLICY IF EXISTS "wiki_notif_reads_select_own" ON public.wiki_notification_reads;
DROP POLICY IF EXISTS "wiki_notif_reads_insert" ON public.wiki_notification_reads;
DROP POLICY IF EXISTS "wiki_notif_reads_delete_own" ON public.wiki_notification_reads;

-- Step 6: Create RLS policies
CREATE POLICY "wiki_notif_reads_select_own" 
  ON public.wiki_notification_reads
  FOR SELECT
  USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "wiki_notif_reads_insert" 
  ON public.wiki_notification_reads
  FOR INSERT
  WITH CHECK (
    (auth.uid() IS NOT NULL AND auth.uid() = user_id) OR
    (auth.uid() IS NULL AND user_id IS NULL)
  );

CREATE POLICY "wiki_notif_reads_delete_own"
  ON public.wiki_notification_reads
  FOR DELETE
  USING (auth.uid() = user_id OR (auth.uid() IS NULL AND user_id IS NULL));

-- Step 7: Grant permissions
GRANT SELECT, INSERT, DELETE ON public.wiki_notification_reads TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.wiki_notification_reads TO anon;

-- ✅ DONE! Verify:
SELECT table_name FROM information_schema.tables WHERE table_name = 'wiki_notification_reads';
