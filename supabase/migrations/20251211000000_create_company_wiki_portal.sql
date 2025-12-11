-- ================================================================
-- MIGRATION: Create Company Wiki Portal System
-- ================================================================
-- Purpose: Public wiki/portal for company policies & announcements
-- Features:
--   1. Public access to company documents (no login required)
--   2. Rich text content with PDF attachments
--   3. Category-based organization
--   4. Version control for policy updates
--   5. User acknowledgment tracking
-- Date: 2025-12-11
-- NO CONFLICT: Uses company_wiki_posts (NOT notifications table)
-- ================================================================

-- =============================================================================
-- 1. CREATE MAIN WIKI POSTS TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.company_wiki_posts (
  -- Primary key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Content
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL, -- URL-friendly: /wiki/chinh-sach-nghi-phep
  summary TEXT, -- Brief description for list view
  content JSONB NOT NULL, -- Rich text content (can be simple or Tiptap JSON)
  content_html TEXT, -- Rendered HTML for display
  
  -- Categories (HR policies, company rules, announcements, guides)
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  -- Categories: policy, regulation, announcement, guide, benefit, handbook, faq
  tags TEXT[] DEFAULT '{}', -- ['hr', 'leave-policy', 'vacation']
  
  -- Attachments
  pdf_url TEXT, -- Main PDF document
  pdf_storage_path TEXT, -- Supabase Storage path
  attachment_urls TEXT[] DEFAULT '{}', -- Additional files (images, docs)
  attachment_paths TEXT[] DEFAULT '{}', -- Storage paths
  
  -- Display Options
  cover_image_url TEXT, -- Thumbnail for list view
  icon_emoji TEXT DEFAULT '📄', -- Visual indicator (📋 📜 📢 🎯)
  
  -- Publishing
  is_public BOOLEAN DEFAULT false, -- Show on public wiki
  is_featured BOOLEAN DEFAULT false, -- Pin to top
  is_important BOOLEAN DEFAULT false, -- Red flag badge
  published_at TIMESTAMPTZ,
  effective_date DATE, -- Policy effective date
  expiry_date DATE, -- Policy expiration (if any)
  
  -- Security & Protection
  allow_download BOOLEAN DEFAULT true, -- PDF download permission
  watermark_enabled BOOLEAN DEFAULT false, -- Add watermark
  require_acknowledge BOOLEAN DEFAULT false, -- User must click "I understand"
  view_count_public INTEGER DEFAULT 0, -- Public views (wiki)
  view_count_internal INTEGER DEFAULT 0, -- Logged-in user views
  
  -- Versioning
  version INTEGER DEFAULT 1,
  previous_version_id UUID REFERENCES public.company_wiki_posts(id),
  revision_notes TEXT,
  
  -- Audit
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_category CHECK (
    category IN ('policy', 'regulation', 'announcement', 'guide', 'benefit', 'handbook', 'faq', 'general')
  )
);

-- Comments
COMMENT ON TABLE public.company_wiki_posts IS 'Company wiki/portal for policies, announcements, and documents';
COMMENT ON COLUMN public.company_wiki_posts.slug IS 'URL-friendly identifier for /wiki/[slug]';
COMMENT ON COLUMN public.company_wiki_posts.content IS 'Rich text content as JSONB (supports Tiptap or simple HTML)';
COMMENT ON COLUMN public.company_wiki_posts.is_public IS 'Public access without login (for /wiki portal)';
COMMENT ON COLUMN public.company_wiki_posts.require_acknowledge IS 'User must confirm they have read this policy';


-- =============================================================================
-- 2. CREATE USER ACKNOWLEDGMENTS TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.wiki_post_acknowledgments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.company_wiki_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  acknowledged_at TIMESTAMPTZ DEFAULT NOW(),
  ip_address TEXT,
  user_agent TEXT,
  
  UNIQUE(post_id, user_id)
);

COMMENT ON TABLE public.wiki_post_acknowledgments IS 'Track user acknowledgment of important policies';


-- =============================================================================
-- 3. CREATE VIEW HISTORY TABLE (Optional)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.wiki_post_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.company_wiki_posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  viewed_at TIMESTAMPTZ DEFAULT NOW(),
  session_id TEXT,
  referrer TEXT,
  is_authenticated BOOLEAN DEFAULT false
);

COMMENT ON TABLE public.wiki_post_views IS 'Track wiki post views for analytics';


-- =============================================================================
-- 4. CREATE INDEXES
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_wiki_posts_public 
  ON public.company_wiki_posts(is_public, published_at DESC)
  WHERE is_public = true;

CREATE INDEX IF NOT EXISTS idx_wiki_posts_category 
  ON public.company_wiki_posts(category, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_wiki_posts_slug 
  ON public.company_wiki_posts(slug);

CREATE INDEX IF NOT EXISTS idx_wiki_posts_featured 
  ON public.company_wiki_posts(is_featured, published_at DESC)
  WHERE is_featured = true;

CREATE INDEX IF NOT EXISTS idx_wiki_posts_tags 
  ON public.company_wiki_posts USING GIN(tags);

CREATE INDEX IF NOT EXISTS idx_wiki_acknowledgments_user 
  ON public.wiki_post_acknowledgments(user_id);

CREATE INDEX IF NOT EXISTS idx_wiki_acknowledgments_post 
  ON public.wiki_post_acknowledgments(post_id);

CREATE INDEX IF NOT EXISTS idx_wiki_views_post 
  ON public.wiki_post_views(post_id, viewed_at DESC);


-- =============================================================================
-- 5. ENABLE RLS
-- =============================================================================

ALTER TABLE public.company_wiki_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wiki_post_acknowledgments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wiki_post_views ENABLE ROW LEVEL SECURITY;


-- =============================================================================
-- 6. CREATE RLS POLICIES
-- =============================================================================

-- ========== COMPANY_WIKI_POSTS POLICIES ==========

-- PUBLIC READ for wiki (NO LOGIN REQUIRED) ✅
DROP POLICY IF EXISTS "wiki_public_read" ON public.company_wiki_posts;
CREATE POLICY "wiki_public_read" ON public.company_wiki_posts
FOR SELECT TO anon, authenticated
USING (
  is_public = true 
  AND published_at IS NOT NULL
  AND published_at <= NOW()
  AND (expiry_date IS NULL OR expiry_date > CURRENT_DATE)
);

-- ADMIN FULL ACCESS (create, read, update, delete)
DROP POLICY IF EXISTS "wiki_admin_full_access" ON public.company_wiki_posts;
CREATE POLICY "wiki_admin_full_access" ON public.company_wiki_posts
FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role IN ('admin', 'hr_admin', 'super_admin')
    AND is_active = true
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role IN ('admin', 'hr_admin', 'super_admin')
    AND is_active = true
  )
);

-- ========== ACKNOWLEDGMENTS POLICIES ==========

-- Users can read all acknowledgments (for checking if they acknowledged)
DROP POLICY IF EXISTS "wiki_ack_read_own" ON public.wiki_post_acknowledgments;
CREATE POLICY "wiki_ack_read_own" ON public.wiki_post_acknowledgments
FOR SELECT TO authenticated
USING (user_id = auth.uid());

-- Users can create their own acknowledgments
DROP POLICY IF EXISTS "wiki_ack_insert_own" ON public.wiki_post_acknowledgments;
CREATE POLICY "wiki_ack_insert_own" ON public.wiki_post_acknowledgments
FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

-- Admin can see all acknowledgments
DROP POLICY IF EXISTS "wiki_ack_admin_read" ON public.wiki_post_acknowledgments;
CREATE POLICY "wiki_ack_admin_read" ON public.wiki_post_acknowledgments
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role IN ('admin', 'hr_admin', 'super_admin')
    AND is_active = true
  )
);

-- ========== VIEWS POLICIES ==========

-- Anyone can insert views (public or authenticated)
DROP POLICY IF EXISTS "wiki_views_insert" ON public.wiki_post_views;
CREATE POLICY "wiki_views_insert" ON public.wiki_post_views
FOR INSERT TO anon, authenticated
WITH CHECK (true);

-- Users can read their own views
DROP POLICY IF EXISTS "wiki_views_read_own" ON public.wiki_post_views;
CREATE POLICY "wiki_views_read_own" ON public.wiki_post_views
FOR SELECT TO authenticated
USING (user_id = auth.uid());

-- Admin can read all views
DROP POLICY IF EXISTS "wiki_views_admin_read" ON public.wiki_post_views;
CREATE POLICY "wiki_views_admin_read" ON public.wiki_post_views
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role IN ('admin', 'hr_admin', 'super_admin')
    AND is_active = true
  )
);


-- =============================================================================
-- 7. CREATE HELPER FUNCTIONS
-- =============================================================================

-- Function to increment view count
CREATE OR REPLACE FUNCTION public.increment_wiki_view_count(
  p_post_id UUID,
  p_is_authenticated BOOLEAN DEFAULT false
)
RETURNS VOID AS $$
BEGIN
  IF p_is_authenticated THEN
    UPDATE public.company_wiki_posts
    SET view_count_internal = view_count_internal + 1
    WHERE id = p_post_id;
  ELSE
    UPDATE public.company_wiki_posts
    SET view_count_public = view_count_public + 1
    WHERE id = p_post_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION public.increment_wiki_view_count IS 
  'Increment view counter for wiki posts (public vs authenticated)';


-- Function to generate URL-friendly slug
CREATE OR REPLACE FUNCTION public.generate_wiki_slug(p_title TEXT)
RETURNS TEXT AS $$
DECLARE
  slug TEXT;
  counter INTEGER := 0;
  final_slug TEXT;
BEGIN
  -- Convert to lowercase and normalize
  slug := lower(trim(p_title));
  
  -- Replace Vietnamese characters
  slug := translate(slug, 
    'áàảãạăắằẳẵặâấầẩẫậéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵđ',
    'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd'
  );
  
  -- Replace spaces and special chars with hyphens
  slug := regexp_replace(slug, '[^a-z0-9]+', '-', 'g');
  
  -- Remove leading/trailing hyphens
  slug := trim(both '-' from slug);
  
  -- Limit length
  slug := substring(slug from 1 for 100);
  
  -- Check uniqueness and add counter if needed
  final_slug := slug;
  WHILE EXISTS (SELECT 1 FROM public.company_wiki_posts WHERE company_wiki_posts.slug = final_slug) LOOP
    counter := counter + 1;
    final_slug := slug || '-' || counter::TEXT;
  END LOOP;
  
  RETURN final_slug;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION public.generate_wiki_slug IS 
  'Generate unique URL-friendly slug from Vietnamese title';


-- Auto-generate slug trigger
CREATE OR REPLACE FUNCTION public.auto_generate_wiki_slug()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' THEN
    NEW.slug := public.generate_wiki_slug(NEW.title);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_auto_generate_wiki_slug ON public.company_wiki_posts;
CREATE TRIGGER trigger_auto_generate_wiki_slug
BEFORE INSERT ON public.company_wiki_posts
FOR EACH ROW
EXECUTE FUNCTION public.auto_generate_wiki_slug();


-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION public.update_wiki_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_wiki_updated_at ON public.company_wiki_posts;
CREATE TRIGGER trigger_update_wiki_updated_at
BEFORE UPDATE ON public.company_wiki_posts
FOR EACH ROW
EXECUTE FUNCTION public.update_wiki_updated_at();


-- =============================================================================
-- 8. INSERT SAMPLE DATA (Optional - for testing)
-- =============================================================================

-- Sample categories and their descriptions
INSERT INTO public.company_wiki_posts (
  title,
  slug,
  summary,
  content,
  content_html,
  category,
  tags,
  icon_emoji,
  is_public,
  is_featured,
  published_at,
  effective_date,
  created_at,
  updated_at
) VALUES
(
  'Chào mừng đến Wiki Công ty',
  'chao-mung',
  'Trang chủ của hệ thống quản lý tài liệu và chính sách công ty Kiên Thành Tín',
  '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Chào mừng bạn đến với Wiki Công ty Kiên Thành Tín!"}]},{"type":"paragraph","content":[{"type":"text","text":"Đây là nơi lưu trữ tất cả các chính sách, quy định, và tài liệu quan trọng của công ty."}]}]}'::JSONB,
  '<div><p>Chào mừng bạn đến với Wiki Công ty Kiên Thành Tín!</p><p>Đây là nơi lưu trữ tất cả các chính sách, quy định, và tài liệu quan trọng của công ty.</p><ul><li>📋 Chính sách nhân sự</li><li>📜 Quy định nội bộ</li><li>📢 Thông báo quan trọng</li><li>🎯 Hướng dẫn sử dụng</li></ul></div>',
  'announcement',
  ARRAY['welcome', 'introduction'],
  '👋',
  true,
  true,
  NOW(),
  CURRENT_DATE,
  NOW(),
  NOW()
),
(
  'Quy định về giờ làm việc',
  'quy-dinh-gio-lam-viec',
  'Quy định về thời gian làm việc, giờ giấc, và chấm công tại công ty',
  '{"type":"doc","content":[{"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Giờ làm việc chính thức"}]},{"type":"paragraph","content":[{"type":"text","text":"Thời gian làm việc: 8:00 - 17:00 từ Thứ 2 đến Thứ 6"}]},{"type":"paragraph","content":[{"type":"text","text":"Nghỉ trưa: 12:00 - 13:00"}]}]}'::JSONB,
  '<div><h2>Giờ làm việc chính thức</h2><p>Thời gian làm việc: 8:00 - 17:00 từ Thứ 2 đến Thứ 6</p><p>Nghỉ trưa: 12:00 - 13:00</p></div>',
  'policy',
  ARRAY['hr', 'working-hours', 'policy'],
  '⏰',
  true,
  false,
  NOW(),
  CURRENT_DATE,
  NOW(),
  NOW()
),
(
  'Chính sách nghỉ phép năm',
  'chinh-sach-nghi-phep',
  'Hướng dẫn về quyền lợi nghỉ phép năm của nhân viên',
  '{"type":"doc","content":[{"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Quyền nghỉ phép"}]},{"type":"paragraph","content":[{"type":"text","text":"Nhân viên được hưởng 12 ngày phép/năm"}]},{"type":"paragraph","content":[{"type":"text","text":"Thâm niên trên 5 năm: thêm 1 ngày/năm"}]}]}'::JSONB,
  '<div><h2>Quyền nghỉ phép</h2><p>Nhân viên được hưởng 12 ngày phép/năm</p><p>Thâm niên trên 5 năm: thêm 1 ngày/năm</p></div>',
  'policy',
  ARRAY['hr', 'leave', 'annual-leave'],
  '🏖️',
  true,
  true,
  NOW(),
  CURRENT_DATE,
  NOW(),
  NOW()
) ON CONFLICT (slug) DO NOTHING;


-- =============================================================================
-- 9. GRANT PERMISSIONS
-- =============================================================================

-- Grant usage on functions to authenticated and anon users
GRANT EXECUTE ON FUNCTION public.increment_wiki_view_count TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.generate_wiki_slug TO authenticated;

-- Grant access to sequences (if any)
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated, anon;


-- =============================================================================
-- 10. WIKI NOTIFICATIONS SYSTEM
-- =============================================================================
-- Purpose: In-app notifications + email notifications for new wiki posts
-- Isolated from interview notification system

CREATE TABLE IF NOT EXISTS public.wiki_notifications (
  -- Primary key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Target user (NULL = all users / broadcast)
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Related wiki post
  post_id UUID REFERENCES public.company_wiki_posts(id) ON DELETE CASCADE,
  
  -- Notification content
  title TEXT NOT NULL,
  message TEXT,
  notification_type VARCHAR(50) DEFAULT 'new_post',
  -- Types: new_post, updated_post, important_announcement
  
  -- Status
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  
  -- Email notification
  email_sent BOOLEAN DEFAULT false,
  email_sent_at TIMESTAMPTZ,
  email_error TEXT,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_wiki_notifications_user_id ON public.wiki_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_wiki_notifications_post_id ON public.wiki_notifications(post_id);
CREATE INDEX IF NOT EXISTS idx_wiki_notifications_is_read ON public.wiki_notifications(user_id, is_read) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_wiki_notifications_created_at ON public.wiki_notifications(created_at DESC);

-- RLS Policies
ALTER TABLE public.wiki_notifications ENABLE ROW LEVEL SECURITY;

-- Users can read their own notifications
CREATE POLICY "wiki_notifications_read_own"
  ON public.wiki_notifications
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can update their own notifications (mark as read)
CREATE POLICY "wiki_notifications_update_own"
  ON public.wiki_notifications
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Only admins can create notifications
CREATE POLICY "wiki_notifications_admin_insert"
  ON public.wiki_notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE id = auth.uid()
      AND (raw_user_meta_data->>'is_admin')::boolean = true
    )
  );

-- Only admins can delete notifications
CREATE POLICY "wiki_notifications_admin_delete"
  ON public.wiki_notifications
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE id = auth.uid()
      AND (raw_user_meta_data->>'is_admin')::boolean = true
    )
  );

-- =============================================================================
-- 11. NOTIFICATION HELPER FUNCTIONS
-- =============================================================================

-- Function: Create notifications for all active users when new wiki post published
CREATE OR REPLACE FUNCTION public.fn_create_wiki_notification_for_all_users()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_record RECORD;
  v_notification_count INT := 0;
BEGIN
  -- Only create notifications when post becomes public
  IF NEW.is_public = true AND (OLD.is_public IS NULL OR OLD.is_public = false) THEN
    
    -- Insert notification for each active user
    FOR v_user_record IN 
      SELECT id FROM auth.users 
      WHERE deleted_at IS NULL
    LOOP
      INSERT INTO public.wiki_notifications (
        user_id,
        post_id,
        title,
        message,
        notification_type
      ) VALUES (
        v_user_record.id,
        NEW.id,
        NEW.title,
        COALESCE(NEW.summary, 'Có tài liệu mới trong Wiki công ty'),
        CASE 
          WHEN NEW.is_important THEN 'important_announcement'
          ELSE 'new_post'
        END
      );
      
      v_notification_count := v_notification_count + 1;
    END LOOP;
    
    RAISE NOTICE 'Created % wiki notifications for post: %', v_notification_count, NEW.title;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger: Auto-create notifications on wiki post publish
DROP TRIGGER IF EXISTS trigger_create_wiki_notification ON public.company_wiki_posts;
CREATE TRIGGER trigger_create_wiki_notification
  AFTER INSERT OR UPDATE OF is_public
  ON public.company_wiki_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_create_wiki_notification_for_all_users();

-- Function: Mark notification as read
CREATE OR REPLACE FUNCTION public.fn_mark_wiki_notification_read(p_notification_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.wiki_notifications
  SET 
    is_read = true,
    read_at = NOW(),
    updated_at = NOW()
  WHERE 
    id = p_notification_id
    AND user_id = auth.uid();
  
  RETURN FOUND;
END;
$$;

-- Function: Mark all notifications as read for user
CREATE OR REPLACE FUNCTION public.fn_mark_all_wiki_notifications_read()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_updated_count INT;
BEGIN
  UPDATE public.wiki_notifications
  SET 
    is_read = true,
    read_at = NOW(),
    updated_at = NOW()
  WHERE 
    user_id = auth.uid()
    AND is_read = false;
  
  GET DIAGNOSTICS v_updated_count = ROW_COUNT;
  RETURN v_updated_count;
END;
$$;

-- Function: Get unread notification count for user
CREATE OR REPLACE FUNCTION public.fn_get_unread_wiki_notification_count()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count INT;
BEGIN
  SELECT COUNT(*)
  INTO v_count
  FROM public.wiki_notifications
  WHERE 
    user_id = auth.uid()
    AND is_read = false;
  
  RETURN v_count;
END;
$$;

-- =============================================================================
-- 12. COMPLETION LOG
-- =============================================================================

DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ Company Wiki Portal Migration Complete';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Tables created:';
  RAISE NOTICE '  - company_wiki_posts (main wiki content)';
  RAISE NOTICE '  - wiki_post_acknowledgments (user confirmations)';
  RAISE NOTICE '  - wiki_post_views (analytics)';
  RAISE NOTICE '  - wiki_notifications (in-app + email notifications)';
  RAISE NOTICE '';
  RAISE NOTICE 'RLS Policies:';
  RAISE NOTICE '  ✅ Public read access (no login required)';
  RAISE NOTICE '  ✅ Admin full access';
  RAISE NOTICE '  ✅ User acknowledgments';
  RAISE NOTICE '  ✅ Personal notifications read/update';
  RAISE NOTICE '';
  RAISE NOTICE 'Helper Functions:';
  RAISE NOTICE '  ✅ increment_wiki_view_count()';
  RAISE NOTICE '  ✅ generate_wiki_slug()';
  RAISE NOTICE '  ✅ fn_create_wiki_notification_for_all_users()';
  RAISE NOTICE '  ✅ fn_mark_wiki_notification_read()';
  RAISE NOTICE '  ✅ fn_mark_all_wiki_notifications_read()';
  RAISE NOTICE '  ✅ fn_get_unread_wiki_notification_count()';
  RAISE NOTICE '';
  RAISE NOTICE 'Triggers:';
  RAISE NOTICE '  ✅ Auto-create notifications on publish';
  RAISE NOTICE '  ✅ Auto-update timestamps';
  RAISE NOTICE '';
  RAISE NOTICE 'Sample Data:';
  RAISE NOTICE '  ✅ 3 demo wiki posts inserted';
  RAISE NOTICE '';
  RAISE NOTICE 'Next Steps:';
  RAISE NOTICE '  1. Create Supabase Storage bucket: "company-documents"';
  RAISE NOTICE '  2. Deploy WikiPortalService';
  RAISE NOTICE '  3. Build UI components (WikiList, WikiDetail, NotificationBell)';
  RAISE NOTICE '  4. Add /wiki routes to App.tsx';
  RAISE NOTICE '  5. Configure email notifications';
  RAISE NOTICE '========================================';
END $$;
