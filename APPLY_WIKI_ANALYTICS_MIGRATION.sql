-- Manual Migration Application Script
-- Run this in Supabase SQL Editor to apply wiki tracking enhancements
-- URL: https://supabase.com/dashboard/project/YOUR_PROJECT/sql/new

-- Step 1: Add tracking columns to wiki_post_views
ALTER TABLE public.wiki_post_views 
  ADD COLUMN IF NOT EXISTS ip_address INET,
  ADD COLUMN IF NOT EXISTS user_agent TEXT,
  ADD COLUMN IF NOT EXISTS device_type TEXT CHECK (device_type IN ('mobile', 'tablet', 'desktop', 'unknown')),
  ADD COLUMN IF NOT EXISTS browser TEXT,
  ADD COLUMN IF NOT EXISTS os TEXT,
  ADD COLUMN IF NOT EXISTS country TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT;

-- Step 2: Add indexes for analytics queries
CREATE INDEX IF NOT EXISTS idx_wiki_post_views_ip_address ON public.wiki_post_views(ip_address);
CREATE INDEX IF NOT EXISTS idx_wiki_post_views_device_type ON public.wiki_post_views(device_type);
CREATE INDEX IF NOT EXISTS idx_wiki_post_views_viewed_at ON public.wiki_post_views(viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_wiki_post_views_country ON public.wiki_post_views(country);

-- Step 3: Create analytics view for admin dashboard
CREATE OR REPLACE VIEW public.wiki_post_analytics AS
SELECT 
  p.id AS post_id,
  p.title,
  p.category,
  p.is_public,
  p.is_important,
  p.requires_acknowledgment,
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
    WHEN p.requires_acknowledgment THEN 
      ROUND(
        (COUNT(DISTINCT ack.user_id)::DECIMAL / NULLIF(COUNT(DISTINCT v.user_id), 0)) * 100, 
        2
      )
    ELSE NULL 
  END AS acknowledgment_rate
FROM public.company_wiki_posts p
LEFT JOIN public.wiki_post_views v ON v.post_id = p.id
LEFT JOIN public.wiki_post_acknowledgments ack ON ack.post_id = p.id
GROUP BY p.id, p.title, p.category, p.is_public, p.is_important, p.requires_acknowledgment;

-- Step 4: Create detailed view log for admin (with user info)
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

-- Step 5: Grant permissions for analytics views
GRANT SELECT ON public.wiki_post_analytics TO authenticated;
GRANT SELECT ON public.wiki_post_view_details TO authenticated;

-- Verification queries
SELECT 'Migration completed successfully!' AS status;
SELECT COUNT(*) AS total_posts FROM public.company_wiki_posts;
SELECT COUNT(*) AS total_views FROM public.wiki_post_views;
SELECT COUNT(*) AS analytics_rows FROM public.wiki_post_analytics;
