-- ================================================================
-- WIKI ANALYTICS MIGRATION - HOTFIX
-- ================================================================
-- Purpose: Fix column name mismatch in analytics views
-- Issue: Migration used "requires_acknowledgment" but database has "require_acknowledge"
-- Date: 2025-12-13
-- ================================================================

-- Drop existing views to recreate with correct column names
DROP VIEW IF EXISTS public.wiki_post_view_details;
DROP VIEW IF EXISTS public.wiki_post_analytics;

-- Step 1: Add tracking columns to wiki_post_views (if not exist)
DO $$ 
BEGIN
  -- Add IP tracking
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='wiki_post_views' AND column_name='ip_address') THEN
    ALTER TABLE public.wiki_post_views ADD COLUMN ip_address INET;
  END IF;

  -- Add user agent
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='wiki_post_views' AND column_name='user_agent') THEN
    ALTER TABLE public.wiki_post_views ADD COLUMN user_agent TEXT;
  END IF;

  -- Add device type
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='wiki_post_views' AND column_name='device_type') THEN
    ALTER TABLE public.wiki_post_views ADD COLUMN device_type TEXT 
      CHECK (device_type IN ('mobile', 'tablet', 'desktop', 'unknown'));
  END IF;

  -- Add browser
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='wiki_post_views' AND column_name='browser') THEN
    ALTER TABLE public.wiki_post_views ADD COLUMN browser TEXT;
  END IF;

  -- Add OS
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='wiki_post_views' AND column_name='os') THEN
    ALTER TABLE public.wiki_post_views ADD COLUMN os TEXT;
  END IF;

  -- Add country
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='wiki_post_views' AND column_name='country') THEN
    ALTER TABLE public.wiki_post_views ADD COLUMN country TEXT;
  END IF;

  -- Add city
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='wiki_post_views' AND column_name='city') THEN
    ALTER TABLE public.wiki_post_views ADD COLUMN city TEXT;
  END IF;
END $$;

-- Step 2: Create indexes for analytics queries
CREATE INDEX IF NOT EXISTS idx_wiki_post_views_ip_address ON public.wiki_post_views(ip_address);
CREATE INDEX IF NOT EXISTS idx_wiki_post_views_device_type ON public.wiki_post_views(device_type);
CREATE INDEX IF NOT EXISTS idx_wiki_post_views_viewed_at ON public.wiki_post_views(viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_wiki_post_views_country ON public.wiki_post_views(country);

-- Step 3: Recreate analytics view with CORRECT column name (require_acknowledge)
CREATE OR REPLACE VIEW public.wiki_post_analytics AS
SELECT 
  p.id AS post_id,
  p.title,
  p.category,
  p.is_public,
  p.is_important,
  p.require_acknowledge,
  COUNT(DISTINCT v.id) AS total_views,
  COUNT(DISTINCT v.user_id) AS unique_users,
  COUNT(DISTINCT v.ip_address) AS unique_ips,
  COUNT(DISTINCT CASE WHEN v.user_id IS NOT NULL THEN v.user_id END) AS authenticated_views,
  COUNT(DISTINCT CASE WHEN v.user_id IS NULL THEN v.session_id END) AS anonymous_views,
  COUNT(DISTINCT CASE WHEN v.device_type = 'mobile' THEN v.id END) AS mobile_views,
  COUNT(DISTINCT CASE WHEN v.device_type = 'desktop' THEN v.id END) AS desktop_views,
  COUNT(DISTINCT CASE WHEN v.device_type = 'tablet' THEN v.id END) AS tablet_views,
  MAX(v.viewed_at) AS last_viewed_at,
  -- Acknowledgment stats
  COUNT(DISTINCT ack.user_id) AS acknowledgment_count,
  CASE 
    WHEN p.require_acknowledge THEN 
      ROUND(
        (COUNT(DISTINCT ack.user_id)::DECIMAL / NULLIF(COUNT(DISTINCT v.user_id), 0)) * 100, 
        2
      )
    ELSE NULL 
  END AS acknowledgment_rate
FROM public.company_wiki_posts p
LEFT JOIN public.wiki_post_views v ON v.post_id = p.id
LEFT JOIN public.wiki_post_acknowledgments ack ON ack.post_id = p.id
GROUP BY p.id, p.title, p.category, p.is_public, p.is_important, p.require_acknowledge;

-- Step 4: Recreate detailed view log for admin (with user info)
CREATE OR REPLACE VIEW public.wiki_post_view_details AS
SELECT 
  v.id AS view_id,
  v.post_id,
  p.title AS post_title,
  v.user_id,
  u.email AS user_email,
  u.raw_user_meta_data->>'full_name' AS user_name,
  v.viewed_at,
  v.ip_address,
  v.user_agent,
  v.device_type,
  v.browser,
  v.os,
  v.country,
  v.city,
  v.session_id,
  CASE WHEN v.user_id IS NOT NULL THEN 'Authenticated' ELSE 'Anonymous' END AS viewer_type
FROM public.wiki_post_views v
INNER JOIN public.company_wiki_posts p ON p.id = v.post_id
LEFT JOIN auth.users u ON u.id = v.user_id
ORDER BY v.viewed_at DESC;

-- Step 5: Grant permissions
GRANT SELECT ON public.wiki_post_analytics TO authenticated;
GRANT SELECT ON public.wiki_post_view_details TO authenticated;

-- Step 6: Add comments
COMMENT ON VIEW public.wiki_post_analytics IS 'Aggregated analytics for wiki posts - admin only';
COMMENT ON VIEW public.wiki_post_view_details IS 'Detailed view logs with user info - admin only';
COMMENT ON COLUMN public.wiki_post_views.ip_address IS 'Viewer IP address for analytics';
COMMENT ON COLUMN public.wiki_post_views.device_type IS 'Device category: mobile, tablet, desktop, unknown';
COMMENT ON COLUMN public.wiki_post_views.user_agent IS 'Full user agent string for detailed device detection';

-- ================================================================
-- VERIFICATION QUERY
-- ================================================================
-- Run this to verify the migration worked:
-- SELECT * FROM wiki_post_analytics LIMIT 5;
-- SELECT * FROM wiki_post_view_details LIMIT 10;
