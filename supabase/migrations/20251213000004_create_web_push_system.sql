-- ========================================
-- WEB PUSH NOTIFICATIONS SYSTEM
-- ========================================
-- Store push notification subscriptions for Wiki updates

-- Step 1: Create push_subscriptions table
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Push subscription details
  endpoint TEXT NOT NULL UNIQUE,
  keys JSONB NOT NULL, -- {p256dh, auth}
  
  -- Device info
  device_type VARCHAR(20) DEFAULT 'desktop' CHECK (device_type IN ('mobile', 'desktop')),
  user_agent TEXT,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_used_at TIMESTAMPTZ
);

-- Step 2: Create indexes
CREATE INDEX IF NOT EXISTS idx_push_subs_user ON public.push_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_push_subs_endpoint ON public.push_subscriptions(endpoint);
CREATE INDEX IF NOT EXISTS idx_push_subs_device ON public.push_subscriptions(device_type);

-- Step 3: Enable RLS
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Step 4: RLS Policies
DROP POLICY IF EXISTS "Users can view own subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can insert own subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can update own subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can delete own subscriptions" ON public.push_subscriptions;

CREATE POLICY "Users can view own subscriptions"
  ON public.push_subscriptions
  FOR SELECT
  USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can insert own subscriptions"
  ON public.push_subscriptions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can update own subscriptions"
  ON public.push_subscriptions
  FOR UPDATE
  USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can delete own subscriptions"
  ON public.push_subscriptions
  FOR DELETE
  USING (auth.uid() = user_id OR user_id IS NULL);

-- Step 5: Function to send push notification when wiki post created
CREATE OR REPLACE FUNCTION public.fn_send_wiki_push_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_push_payload JSONB;
  v_subscription RECORD;
BEGIN
  -- Only send push for important or announcement posts
  IF NEW.is_public = true 
     AND (OLD.is_public IS NULL OR OLD.is_public = false)
     AND (NEW.is_important = true OR NEW.category = 'announcement') THEN
    
    -- Prepare push payload
    v_push_payload := jsonb_build_object(
      'title', '📢 ' || CASE 
        WHEN NEW.is_important THEN 'QUAN TRỌNG: ' 
        ELSE '' 
      END || NEW.title,
      'body', COALESCE(NEW.summary, 'Có tài liệu mới trong Wiki công ty'),
      'icon', '/logo.png',
      'badge', '/badge.png',
      'url', '/wiki/' || COALESCE(NEW.slug, NEW.id::text),
      'postId', NEW.id,
      'category', NEW.category,
      'is_important', NEW.is_important,
      'tag', 'wiki-' || NEW.id::text
    );
    
    -- Insert push notification jobs for all active subscriptions
    -- This will be processed by external push service (e.g., n8n webhook)
    INSERT INTO public.push_notification_queue (
      subscription_id,
      payload,
      related_entity_type,
      related_entity_id,
      status
    )
    SELECT 
      ps.id,
      v_push_payload,
      'wiki_post',
      NEW.id,
      'pending'
    FROM public.push_subscriptions ps
    WHERE ps.created_at > NOW() - INTERVAL '90 days'; -- Active subscriptions only
    
    RAISE NOTICE '✅ Push notification queued for wiki post: %', NEW.title;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Step 6: Create push notification queue table
CREATE TABLE IF NOT EXISTS public.push_notification_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID REFERENCES public.push_subscriptions(id) ON DELETE CASCADE,
  
  payload JSONB NOT NULL,
  related_entity_type VARCHAR(50),
  related_entity_id UUID,
  
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  error_message TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  sent_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_push_queue_status ON public.push_notification_queue(status);
CREATE INDEX IF NOT EXISTS idx_push_queue_created ON public.push_notification_queue(created_at);

-- Step 7: Create trigger
DROP TRIGGER IF EXISTS trigger_wiki_push_notification ON public.company_wiki_posts;
CREATE TRIGGER trigger_wiki_push_notification
  AFTER INSERT OR UPDATE OF is_public, is_important
  ON public.company_wiki_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_send_wiki_push_notification();

-- Step 8: Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO anon;
GRANT SELECT ON public.push_notification_queue TO authenticated;

-- ✅ Migration completed!
-- Verify:
-- SELECT * FROM public.push_subscriptions LIMIT 10;
-- SELECT * FROM public.push_notification_queue WHERE status = 'pending' LIMIT 10;
