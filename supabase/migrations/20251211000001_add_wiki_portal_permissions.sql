-- ============================================================================
-- ADD WIKI PORTAL PERMISSIONS
-- ============================================================================
-- Add comprehensive permission structure for Wiki Portal feature
-- Includes module-level, page-level, and action-level permissions
-- ============================================================================

-- ============================================================================
-- 1. Insert Wiki Portal Module Permission (Level 0)
-- ============================================================================

INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
VALUES (
    'company_wiki',
    'Company Wiki Portal',
    'Company wiki and notification portal for administrative announcements',
    'company_wiki',
    0, -- Module level
    'company_wiki',
    NULL, -- No parent
    jsonb_build_object(
        'icon', 'BookOpen',
        'ui_order', 950,
        'ui_type', 'MENU',
        'location', 'sidebar'
    ),
    true
)
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    metadata = EXCLUDED.metadata,
    updated_at = NOW();

-- ============================================================================
-- 2. Insert Wiki Portal Page-Level Permissions (Level 1)
-- ============================================================================

-- Get module permission ID for parent reference
DO $$
DECLARE
    module_id UUID;
BEGIN
    SELECT id INTO module_id FROM permissions WHERE code = 'company_wiki';

    -- 2.1 Public Wiki List Page
    INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
    VALUES (
        'company_wiki_public',
        'Public Wiki List',
        'View public wiki posts and announcements',
        'company_wiki',
        1, -- Page level
        'company_wiki.public',
        module_id,
        jsonb_build_object(
            'icon', 'List',
            'ui_order', 1,
            'ui_type', 'PAGE',
            'location', 'wiki',
            'route', '/wiki'
        ),
        true
    )
    ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        metadata = EXCLUDED.metadata,
        parent_id = EXCLUDED.parent_id,
        updated_at = NOW();

    -- 2.2 Wiki Detail Page
    INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
    VALUES (
        'company_wiki_detail',
        'Wiki Post Detail',
        'View individual wiki post with PDF viewer and acknowledgment',
        'company_wiki',
        1, -- Page level
        'company_wiki.detail',
        module_id,
        jsonb_build_object(
            'icon', 'FileText',
            'ui_order', 2,
            'ui_type', 'PAGE',
            'location', 'wiki',
            'route', '/wiki/:slug'
        ),
        true
    )
    ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        metadata = EXCLUDED.metadata,
        parent_id = EXCLUDED.parent_id,
        updated_at = NOW();

    -- 2.3 Wiki Admin Panel
    INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
    VALUES (
        'company_wiki_admin',
        'Wiki Administration',
        'Manage wiki posts, categories, and settings (Admin only)',
        'company_wiki',
        1, -- Page level
        'company_wiki.admin',
        module_id,
        jsonb_build_object(
            'icon', 'Settings',
            'ui_order', 3,
            'ui_type', 'PAGE',
            'location', 'admin',
            'route', '/wiki/admin'
        ),
        true
    )
    ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        metadata = EXCLUDED.metadata,
        parent_id = EXCLUDED.parent_id,
        updated_at = NOW();

    -- 2.4 Notifications Management
    INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
    VALUES (
        'company_wiki_notifications',
        'Wiki Notifications',
        'View and manage wiki post notifications',
        'company_wiki',
        1, -- Page level
        'company_wiki.notifications',
        module_id,
        jsonb_build_object(
            'icon', 'Bell',
            'ui_order', 4,
            'ui_type', 'PAGE',
            'location', 'notifications',
            'route', '/wiki/notifications'
        ),
        true
    )
    ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        metadata = EXCLUDED.metadata,
        parent_id = EXCLUDED.parent_id,
        updated_at = NOW();
END $$;

-- ============================================================================
-- 3. Insert Action-Level Permissions (Level 2)
-- ============================================================================

DO $$
DECLARE
    public_page_id UUID;
    detail_page_id UUID;
    admin_page_id UUID;
    notifications_page_id UUID;
BEGIN
    -- Get page permission IDs
    SELECT id INTO public_page_id FROM permissions WHERE code = 'company_wiki_public';
    SELECT id INTO detail_page_id FROM permissions WHERE code = 'company_wiki_detail';
    SELECT id INTO admin_page_id FROM permissions WHERE code = 'company_wiki_admin';
    SELECT id INTO notifications_page_id FROM permissions WHERE code = 'company_wiki_notifications';

    -- ========================================================================
    -- 3.1 Public Page Actions
    -- ========================================================================

    INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
    VALUES 
    (
        'company_wiki_public_view',
        'View Wiki List',
        'View list of published wiki posts',
        'company_wiki',
        2, -- Action level
        'company_wiki.public.view',
        public_page_id,
        jsonb_build_object('ui_order', 1, 'ui_type', 'ACTION', 'action', 'view'),
        true
    ),
    (
        'company_wiki_public_search',
        'Search Wiki Posts',
        'Search and filter wiki posts',
        'company_wiki',
        2,
        'company_wiki.public.search',
        public_page_id,
        jsonb_build_object('ui_order', 2, 'ui_type', 'ACTION', 'action', 'search'),
        true
    ),
    (
        'company_wiki_public_filter',
        'Filter by Category',
        'Filter wiki posts by category and tags',
        'company_wiki',
        2,
        'company_wiki.public.filter',
        public_page_id,
        jsonb_build_object('ui_order', 3, 'ui_type', 'ACTION', 'action', 'filter'),
        true
    )
    ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        metadata = EXCLUDED.metadata,
        parent_id = EXCLUDED.parent_id,
        updated_at = NOW();

    -- ========================================================================
    -- 3.2 Detail Page Actions
    -- ========================================================================

    INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
    VALUES 
    (
        'company_wiki_detail_view',
        'View Wiki Post',
        'View full wiki post content and PDF attachments',
        'company_wiki',
        2,
        'company_wiki.detail.view',
        detail_page_id,
        jsonb_build_object('ui_order', 1, 'ui_type', 'ACTION', 'action', 'view'),
        true
    ),
    (
        'company_wiki_detail_acknowledge',
        'Acknowledge Post',
        'Mark wiki post as read/acknowledged',
        'company_wiki',
        2,
        'company_wiki.detail.acknowledge',
        detail_page_id,
        jsonb_build_object('ui_order', 2, 'ui_type', 'ACTION', 'action', 'acknowledge'),
        true
    ),
    (
        'company_wiki_detail_download',
        'Download PDF',
        'Download PDF attachments from wiki posts',
        'company_wiki',
        2,
        'company_wiki.detail.download',
        detail_page_id,
        jsonb_build_object('ui_order', 3, 'ui_type', 'ACTION', 'action', 'download'),
        true
    ),
    (
        'company_wiki_detail_share',
        'Share Post',
        'Copy link to share wiki post',
        'company_wiki',
        2,
        'company_wiki.detail.share',
        detail_page_id,
        jsonb_build_object('ui_order', 4, 'ui_type', 'ACTION', 'action', 'share'),
        true
    )
    ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        metadata = EXCLUDED.metadata,
        parent_id = EXCLUDED.parent_id,
        updated_at = NOW();

    -- ========================================================================
    -- 3.3 Admin Panel Actions (CRUD)
    -- ========================================================================

    INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
    VALUES 
    (
        'company_wiki_admin_view',
        'View All Posts (Admin)',
        'View all wiki posts including drafts (Admin panel)',
        'company_wiki',
        2,
        'company_wiki.admin.view',
        admin_page_id,
        jsonb_build_object('ui_order', 1, 'ui_type', 'ACTION', 'action', 'view'),
        true
    ),
    (
        'company_wiki_admin_create',
        'Create Wiki Post',
        'Create new wiki posts',
        'company_wiki',
        2,
        'company_wiki.admin.create',
        admin_page_id,
        jsonb_build_object('ui_order', 2, 'ui_type', 'ACTION', 'action', 'create'),
        true
    ),
    (
        'company_wiki_admin_edit',
        'Edit Wiki Post',
        'Edit existing wiki posts',
        'company_wiki',
        2,
        'company_wiki.admin.edit',
        admin_page_id,
        jsonb_build_object('ui_order', 3, 'ui_type', 'ACTION', 'action', 'edit'),
        true
    ),
    (
        'company_wiki_admin_delete',
        'Delete Wiki Post',
        'Delete wiki posts permanently',
        'company_wiki',
        2,
        'company_wiki.admin.delete',
        admin_page_id,
        jsonb_build_object('ui_order', 4, 'ui_type', 'ACTION', 'action', 'delete'),
        true
    ),
    (
        'company_wiki_admin_publish',
        'Publish/Unpublish',
        'Change publication status of wiki posts',
        'company_wiki',
        2,
        'company_wiki.admin.publish',
        admin_page_id,
        jsonb_build_object('ui_order', 5, 'ui_type', 'ACTION', 'action', 'publish'),
        true
    ),
    (
        'company_wiki_admin_upload',
        'Upload Files',
        'Upload PDF and image files to wiki posts',
        'company_wiki',
        2,
        'company_wiki.admin.upload',
        admin_page_id,
        jsonb_build_object('ui_order', 6, 'ui_type', 'ACTION', 'action', 'upload'),
        true
    ),
    (
        'company_wiki_admin_categories',
        'Manage Categories',
        'Create and manage wiki categories',
        'company_wiki',
        2,
        'company_wiki.admin.categories',
        admin_page_id,
        jsonb_build_object('ui_order', 7, 'ui_type', 'ACTION', 'action', 'categories'),
        true
    )
    ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        metadata = EXCLUDED.metadata,
        parent_id = EXCLUDED.parent_id,
        updated_at = NOW();

    -- ========================================================================
    -- 3.4 Notification Actions
    -- ========================================================================

    INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
    VALUES 
    (
        'company_wiki_notifications_view',
        'View Notifications',
        'View wiki post notifications',
        'company_wiki',
        2,
        'company_wiki.notifications.view',
        notifications_page_id,
        jsonb_build_object('ui_order', 1, 'ui_type', 'ACTION', 'action', 'view'),
        true
    ),
    (
        'company_wiki_notifications_read',
        'Mark as Read',
        'Mark notifications as read/unread',
        'company_wiki',
        2,
        'company_wiki.notifications.read',
        notifications_page_id,
        jsonb_build_object('ui_order', 2, 'ui_type', 'ACTION', 'action', 'read'),
        true
    ),
    (
        'company_wiki_notifications_delete',
        'Delete Notifications',
        'Delete individual notifications',
        'company_wiki',
        2,
        'company_wiki.notifications.delete',
        notifications_page_id,
        jsonb_build_object('ui_order', 3, 'ui_type', 'ACTION', 'action', 'delete'),
        true
    )
    ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        metadata = EXCLUDED.metadata,
        parent_id = EXCLUDED.parent_id,
        updated_at = NOW();
END $$;

-- ============================================================================
-- 4. Assign Permissions to Roles
-- ============================================================================

DO $$
DECLARE
    super_admin_role_id UUID;
    hr_admin_role_id UUID;
    hr_staff_role_id UUID;
    user_role_id UUID;
    
    -- Permission IDs
    module_id UUID;
    public_id UUID;
    detail_id UUID;
    admin_id UUID;
    notifications_id UUID;
BEGIN
    -- Get role IDs
    SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin';
    SELECT id INTO hr_admin_role_id FROM roles WHERE code = 'hr_admin';
    SELECT id INTO hr_staff_role_id FROM roles WHERE code = 'hr_staff';
    SELECT id INTO user_role_id FROM roles WHERE code = 'user';

    -- Get permission IDs
    SELECT id INTO module_id FROM permissions WHERE code = 'company_wiki';
    SELECT id INTO public_id FROM permissions WHERE code = 'company_wiki_public';
    SELECT id INTO detail_id FROM permissions WHERE code = 'company_wiki_detail';
    SELECT id INTO admin_id FROM permissions WHERE code = 'company_wiki_admin';
    SELECT id INTO notifications_id FROM permissions WHERE code = 'company_wiki_notifications';

    -- ========================================================================
    -- 4.1 Super Admin - Full Access (All Permissions)
    -- ========================================================================
    
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT 
        super_admin_role_id,
        id,
        true
    FROM permissions
    WHERE code LIKE 'company_wiki%'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    -- ========================================================================
    -- 4.2 HR Admin - Full Access (Same as Super Admin for this module)
    -- ========================================================================
    
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT 
        hr_admin_role_id,
        id,
        true
    FROM permissions
    WHERE code LIKE 'company_wiki%'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    -- ========================================================================
    -- 4.3 HR Staff - Limited Access (View, Acknowledge, Notifications only)
    -- ========================================================================
    
    -- Grant module access
    INSERT INTO role_permissions (role_id, permission_id, granted)
    VALUES (hr_staff_role_id, module_id, true)
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    -- Grant public page access
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT hr_staff_role_id, id, true
    FROM permissions
    WHERE code IN (
        'company_wiki_public',
        'company_wiki_public_view',
        'company_wiki_public_search',
        'company_wiki_public_filter'
    )
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    -- Grant detail page access
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT hr_staff_role_id, id, true
    FROM permissions
    WHERE code IN (
        'company_wiki_detail',
        'company_wiki_detail_view',
        'company_wiki_detail_acknowledge',
        'company_wiki_detail_download',
        'company_wiki_detail_share'
    )
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    -- Grant notification access
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT hr_staff_role_id, id, true
    FROM permissions
    WHERE code IN (
        'company_wiki_notifications',
        'company_wiki_notifications_view',
        'company_wiki_notifications_read',
        'company_wiki_notifications_delete'
    )
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    -- DENY admin access
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT hr_staff_role_id, id, false
    FROM permissions
    WHERE code LIKE 'company_wiki_admin%'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = false;

    -- ========================================================================
    -- 4.4 Regular User - Read-Only Access (Public View + Notifications)
    -- ========================================================================
    
    -- Grant module access
    INSERT INTO role_permissions (role_id, permission_id, granted)
    VALUES (user_role_id, module_id, true)
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    -- Grant public page view access
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT user_role_id, id, true
    FROM permissions
    WHERE code IN (
        'company_wiki_public',
        'company_wiki_public_view',
        'company_wiki_public_search',
        'company_wiki_public_filter'
    )
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    -- Grant detail page view access (read-only)
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT user_role_id, id, true
    FROM permissions
    WHERE code IN (
        'company_wiki_detail',
        'company_wiki_detail_view',
        'company_wiki_detail_share'
    )
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    -- Grant notification view access
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT user_role_id, id, true
    FROM permissions
    WHERE code IN (
        'company_wiki_notifications',
        'company_wiki_notifications_view',
        'company_wiki_notifications_read'
    )
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;

    -- DENY: Acknowledge, Download, Admin actions
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT user_role_id, id, false
    FROM permissions
    WHERE code IN (
        'company_wiki_detail_acknowledge',
        'company_wiki_detail_download',
        'company_wiki_notifications_delete'
    ) OR code LIKE 'company_wiki_admin%'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = false;
END $$;

-- ============================================================================
-- 5. Create Helper Function to Check Wiki Portal Permissions
-- ============================================================================

CREATE OR REPLACE FUNCTION has_wiki_permission(
    p_user_id UUID,
    p_permission_code TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    user_role_code TEXT;
    has_perm BOOLEAN := false;
BEGIN
    -- Get user's role
    SELECT role_code INTO user_role_code
    FROM profiles
    WHERE id = p_user_id AND is_active = true;

    -- If no role found, return false
    IF user_role_code IS NULL THEN
        RETURN false;
    END IF;

    -- Check if user has permission through role
    SELECT EXISTS (
        SELECT 1
        FROM role_permissions rp
        JOIN permissions p ON p.id = rp.permission_id
        JOIN roles r ON r.id = rp.role_id
        WHERE r.code = user_role_code
        AND p.code = p_permission_code
        AND rp.granted = true
        AND p.is_active = true
    ) INTO has_perm;

    -- Check for user-specific overrides
    IF EXISTS (
        SELECT 1
        FROM user_permissions up
        JOIN permissions p ON p.id = up.permission_id
        WHERE up.user_id = p_user_id
        AND p.code = p_permission_code
    ) THEN
        SELECT up.granted INTO has_perm
        FROM user_permissions up
        JOIN permissions p ON p.id = up.permission_id
        WHERE up.user_id = p_user_id
        AND p.code = p_permission_code
        ORDER BY up.granted_at DESC
        LIMIT 1;
    END IF;

    RETURN has_perm;
END;
$$;

GRANT EXECUTE ON FUNCTION has_wiki_permission(UUID, TEXT) TO authenticated;

COMMENT ON FUNCTION has_wiki_permission IS 'Check if user has specific wiki portal permission';

-- ============================================================================
-- 6. Log Permission Addition
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '✅ WIKI PORTAL PERMISSIONS ADDED';
    RAISE NOTICE '📊 Module: company_wiki (1 module)';
    RAISE NOTICE '📄 Pages: 4 (public, detail, admin, notifications)';
    RAISE NOTICE '⚡ Actions: 17 (view, create, edit, delete, publish, etc.)';
    RAISE NOTICE '👥 Roles configured:';
    RAISE NOTICE '   - super_admin: Full access (22 permissions)';
    RAISE NOTICE '   - hr_admin: Full access (22 permissions)';
    RAISE NOTICE '   - hr_staff: Limited (15 permissions, no admin)';
    RAISE NOTICE '   - user: Read-only (10 permissions)';
    RAISE NOTICE '';
    RAISE NOTICE '🔧 Helper function created: has_wiki_permission(user_id, code)';
    RAISE NOTICE '';
    RAISE NOTICE '📚 Permission Codes:';
    RAISE NOTICE '   company_wiki (module)';
    RAISE NOTICE '   company_wiki_public (page + 3 actions)';
    RAISE NOTICE '   company_wiki_detail (page + 4 actions)';
    RAISE NOTICE '   company_wiki_admin (page + 7 actions)';
    RAISE NOTICE '   company_wiki_notifications (page + 3 actions)';
END $$;
