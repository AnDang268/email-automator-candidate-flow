-- Recreate wiki analytics views without RLS security_barrier
-- This ensures the views are accessible to all authenticated users
-- Access control is handled at application layer

-- Drop existing views
DROP VIEW IF EXISTS public.wiki_post_view_details CASCADE;
DROP VIEW IF EXISTS public.wiki_post_analytics CASCADE;

-- Recreate wiki_post_analytics without security barrier
CREATE VIEW public.wiki_post_analytics AS
SELECT
  p.id AS post_id,
  p.title,
  p.slug,
  p.category,
  p.is_public,
  p.is_important,
  p.require_acknowledge,
  COUNT(DISTINCT v.id) AS total_views,
  COUNT(DISTINCT v.user_id) FILTER (WHERE v.user_id IS NOT NULL) AS unique_users,
  COUNT(DISTINCT v.id) FILTER (WHERE v.user_id IS NOT NULL) AS authenticated_views,
  COUNT(DISTINCT v.id) FILTER (WHERE v.user_id IS NULL) AS anonymous_views,
  COUNT(DISTINCT v.id) FILTER (WHERE v.device_type = 'mobile') AS mobile_views,
  COUNT(DISTINCT v.id) FILTER (WHERE v.device_type = 'desktop') AS desktop_views,
  COUNT(DISTINCT v.id) FILTER (WHERE v.device_type = 'tablet') AS tablet_views,
  MAX(v.viewed_at) AS last_viewed_at,
  COUNT(DISTINCT ack.id) AS acknowledgment_count,
  CASE
    WHEN COUNT(DISTINCT v.user_id) FILTER (WHERE v.user_id IS NOT NULL) > 0
    THEN ROUND((COUNT(DISTINCT ack.id)::numeric / COUNT(DISTINCT v.user_id) FILTER (WHERE v.user_id IS NOT NULL)::numeric) * 100, 2)
    ELSE NULL
  END AS acknowledgment_rate
FROM public.company_wiki_posts p
LEFT JOIN public.wiki_post_views v ON v.post_id = p.id
LEFT JOIN public.wiki_post_acknowledgments ack ON ack.post_id = p.id
GROUP BY p.id, p.title, p.slug, p.category, p.is_public, p.is_important, p.require_acknowledge;

-- Recreate wiki_post_view_details without security barrier
CREATE VIEW public.wiki_post_view_details AS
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

-- Grant SELECT permissions to all roles
GRANT SELECT ON public.wiki_post_analytics TO authenticated, anon;
GRANT SELECT ON public.wiki_post_view_details TO authenticated, anon;

-- Add comments
COMMENT ON VIEW public.wiki_post_analytics IS
  'Aggregated analytics for wiki posts - access control at application layer';
COMMENT ON VIEW public.wiki_post_view_details IS
  'Detailed view logs with user info - access control at application layer';
