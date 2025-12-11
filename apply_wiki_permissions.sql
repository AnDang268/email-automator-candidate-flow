-- ============================================================================
-- APPLY WIKI PERMISSIONS TO PRODUCTION
-- ============================================================================
-- Run this script directly in Supabase SQL Editor to enable Wiki Portal
-- ============================================================================

-- Step 1: Verify current permissions
SELECT 
    'Current Wiki Permissions' as check_type,
    COUNT(*) as count
FROM permissions 
WHERE code LIKE 'company_wiki%';

-- Step 2: Check if super_admin has wiki permissions
SELECT 
    'Super Admin Wiki Permissions' as check_type,
    COUNT(*) as count
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND p.code LIKE 'company_wiki%'
AND rp.granted = true;

-- Step 3: Grant Wiki Module Permission to super_admin
DO $$
DECLARE
    super_admin_role_id UUID;
    module_perm_id UUID;
BEGIN
    -- Get super_admin role ID
    SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin';
    
    -- Get or create company_wiki module permission
    INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
    VALUES (
        'company_wiki',
        'Company Wiki Portal',
        'Company wiki and notification portal for administrative announcements',
        'company_wiki',
        0,
        'company_wiki',
        NULL,
        jsonb_build_object(
            'icon', 'BookOpen',
            'ui_order', 950,
            'ui_type', 'MENU',
            'location', 'sidebar'
        ),
        true
    )
    ON CONFLICT (code) DO UPDATE SET
        is_active = true,
        updated_at = NOW()
    RETURNING id INTO module_perm_id;

    -- Grant module permission to super_admin
    INSERT INTO role_permissions (role_id, permission_id, granted)
    VALUES (super_admin_role_id, module_perm_id, true)
    ON CONFLICT (role_id, permission_id) DO UPDATE SET 
        granted = true,
        granted_at = NOW();

    RAISE NOTICE '✅ Module permission company_wiki granted to super_admin';

    -- Add page-level permissions
    -- Public Wiki List
    INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
    VALUES (
        'company_wiki_public',
        'Public Wiki List',
        'View public wiki posts',
        'company_wiki',
        1,
        'company_wiki.public',
        module_perm_id,
        jsonb_build_object('route', '/wiki'),
        true
    )
    ON CONFLICT (code) DO UPDATE SET is_active = true;

    -- Wiki Admin
    INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
    VALUES (
        'company_wiki_admin',
        'Wiki Administration',
        'Manage wiki posts',
        'company_wiki',
        1,
        'company_wiki.admin',
        module_perm_id,
        jsonb_build_object('route', '/wiki/admin'),
        true
    )
    ON CONFLICT (code) DO UPDATE SET is_active = true;

    -- Action permissions for public view
    INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
    VALUES 
        ('company_wiki_public_view', 'View Wiki List', 'View wiki list page', 'company_wiki', 2, 'company_wiki.public.view', (SELECT id FROM permissions WHERE code = 'company_wiki_public'), '{}', true),
        ('company_wiki_public_search', 'Search Wiki', 'Search wiki posts', 'company_wiki', 2, 'company_wiki.public.search', (SELECT id FROM permissions WHERE code = 'company_wiki_public'), '{}', true),
        ('company_wiki_public_filter', 'Filter Wiki', 'Filter wiki by category', 'company_wiki', 2, 'company_wiki.public.filter', (SELECT id FROM permissions WHERE code = 'company_wiki_public'), '{}', true)
    ON CONFLICT (code) DO UPDATE SET is_active = true;

    -- Detail page permissions
    INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
    VALUES 
        ('company_wiki_detail', 'Wiki Detail', 'View wiki detail', 'company_wiki', 1, 'company_wiki.detail', module_perm_id, '{}', true),
        ('company_wiki_detail_view', 'View Detail', 'View wiki detail page', 'company_wiki', 2, 'company_wiki.detail.view', (SELECT id FROM permissions WHERE code = 'company_wiki_detail'), '{}', true),
        ('company_wiki_detail_acknowledge', 'Acknowledge', 'Acknowledge reading', 'company_wiki', 2, 'company_wiki.detail.acknowledge', (SELECT id FROM permissions WHERE code = 'company_wiki_detail'), '{}', true),
        ('company_wiki_detail_download', 'Download PDF', 'Download as PDF', 'company_wiki', 2, 'company_wiki.detail.download', (SELECT id FROM permissions WHERE code = 'company_wiki_detail'), '{}', true),
        ('company_wiki_detail_share', 'Share Post', 'Share wiki post', 'company_wiki', 2, 'company_wiki.detail.share', (SELECT id FROM permissions WHERE code = 'company_wiki_detail'), '{}', true)
    ON CONFLICT (code) DO UPDATE SET is_active = true;

    -- Admin permissions
    INSERT INTO permissions (code, name, description, module, level, path, parent_id, metadata, is_active)
    VALUES 
        ('company_wiki_admin_view', 'View Admin', 'View admin panel', 'company_wiki', 2, 'company_wiki.admin.view', (SELECT id FROM permissions WHERE code = 'company_wiki_admin'), '{}', true),
        ('company_wiki_admin_create', 'Create Post', 'Create wiki post', 'company_wiki', 2, 'company_wiki.admin.create', (SELECT id FROM permissions WHERE code = 'company_wiki_admin'), '{}', true),
        ('company_wiki_admin_edit', 'Edit Post', 'Edit wiki post', 'company_wiki', 2, 'company_wiki.admin.edit', (SELECT id FROM permissions WHERE code = 'company_wiki_admin'), '{}', true),
        ('company_wiki_admin_delete', 'Delete Post', 'Delete wiki post', 'company_wiki', 2, 'company_wiki.admin.delete', (SELECT id FROM permissions WHERE code = 'company_wiki_admin'), '{}', true),
        ('company_wiki_admin_publish', 'Publish Post', 'Publish wiki post', 'company_wiki', 2, 'company_wiki.admin.publish', (SELECT id FROM permissions WHERE code = 'company_wiki_admin'), '{}', true),
        ('company_wiki_admin_upload', 'Upload Files', 'Upload attachments', 'company_wiki', 2, 'company_wiki.admin.upload', (SELECT id FROM permissions WHERE code = 'company_wiki_admin'), '{}', true),
        ('company_wiki_admin_categories', 'Manage Categories', 'Manage categories', 'company_wiki', 2, 'company_wiki.admin.categories', (SELECT id FROM permissions WHERE code = 'company_wiki_admin'), '{}', true)
    ON CONFLICT (code) DO UPDATE SET is_active = true;

    -- Grant ALL wiki permissions to super_admin
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT super_admin_role_id, id, true
    FROM permissions
    WHERE code LIKE 'company_wiki%'
    AND is_active = true
    ON CONFLICT (role_id, permission_id) DO UPDATE SET 
        granted = true,
        granted_at = NOW();

    RAISE NOTICE '✅ All wiki permissions granted to super_admin';
END $$;

-- Step 4: Verify permissions were added
SELECT 
    '✅ VERIFICATION: Wiki Permissions' as status,
    COUNT(*) as total_permissions
FROM permissions 
WHERE code LIKE 'company_wiki%'
AND is_active = true;

SELECT 
    '✅ VERIFICATION: Super Admin Permissions' as status,
    COUNT(*) as granted_permissions
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND p.code LIKE 'company_wiki%'
AND rp.granted = true;

-- Step 5: Show permission details
SELECT 
    p.code,
    p.name,
    p.level,
    rp.granted,
    r.code as role_code
FROM permissions p
LEFT JOIN role_permissions rp ON rp.permission_id = p.id
LEFT JOIN roles r ON r.id = rp.role_id
WHERE p.code LIKE 'company_wiki%'
AND (r.code = 'super_admin' OR r.code IS NULL)
ORDER BY p.level, p.code;
