-- =====================================================
-- VERIFICATION QUERIES - Run these to verify cleanup results
-- =====================================================

-- 1. Check if migrations/system_debug permissions are completely deleted
SELECT
    '❌ ERROR: Migrations/System_Debug still exists!' as status,
    code,
    name,
    is_active
FROM permissions
WHERE code ILIKE '%migrations%' OR code ILIKE '%system_debug%'
UNION ALL
SELECT
    '✅ SUCCESS: No migrations/system_debug found' as status,
    NULL as code,
    NULL as name,
    NULL as is_active
WHERE NOT EXISTS (
    SELECT 1 FROM permissions
    WHERE code ILIKE '%migrations%' OR code ILIKE '%system_debug%'
);

-- 2. Check for duplicate permissions (old format)
SELECT
    '❌ ERROR: Duplicate permissions still exist!' as status,
    code,
    name,
    is_active
FROM permissions
WHERE code IN (
    'employees.delete', 'employees.edit', 'employees.view',
    'master_data.edit', 'master_data.view'
)
UNION ALL
SELECT
    '✅ SUCCESS: No duplicate permissions' as status,
    NULL, NULL, NULL
WHERE NOT EXISTS (
    SELECT 1 FROM permissions
    WHERE code IN (
        'employees.delete', 'employees.edit', 'employees.view',
        'master_data.edit', 'master_data.view'
    )
);

-- 3. Check for old HR-level permissions
SELECT
    '❌ ERROR: Old HR permissions still exist!' as status,
    code,
    name,
    is_active
FROM permissions
WHERE code IN (
    'hr_view_users', 'hr_delete_candidates', 'hr_admin',
    'hr_view_candidates', 'hr_manage_candidates', 'hr_manage_users',
    'hr_view_applications', 'hr_edit_candidates', 'hr_add_candidates',
    'hr_view_all', 'hr_access', 'hr_manage_applications'
)
UNION ALL
SELECT
    '✅ SUCCESS: No old HR permissions' as status,
    NULL, NULL, NULL
WHERE NOT EXISTS (
    SELECT 1 FROM permissions
    WHERE code IN (
        'hr_view_users', 'hr_delete_candidates', 'hr_admin',
        'hr_view_candidates', 'hr_manage_candidates', 'hr_manage_users',
        'hr_view_applications', 'hr_edit_candidates', 'hr_add_candidates',
        'hr_view_all', 'hr_access', 'hr_manage_applications'
    )
);

-- 4. Check for old system-level permissions
SELECT
    '❌ ERROR: Old system permissions still exist!' as status,
    code,
    name,
    is_active
FROM permissions
WHERE code IN (
    'system_admin', 'user_management', 'assets_view_all',
    'assets_view_own', 'vote_show_access', 'vote_show_judge',
    'vote_show_manage', 'vote_show_admin', 'vote_show_view'
)
UNION ALL
SELECT
    '✅ SUCCESS: No old system permissions' as status,
    NULL, NULL, NULL
WHERE NOT EXISTS (
    SELECT 1 FROM permissions
    WHERE code IN (
        'system_admin', 'user_management', 'assets_view_all',
        'assets_view_own', 'vote_show_access', 'vote_show_judge',
        'vote_show_manage', 'vote_show_admin', 'vote_show_view'
    )
);

-- 5. Check for inactive utility permissions
SELECT
    '❌ ERROR: Inactive utility permissions still exist!' as status,
    code,
    is_active
FROM permissions
WHERE is_active = false
AND (
    code ILIKE '%_backup' OR
    code ILIKE '%_export' OR
    code ILIKE '%_settings' OR
    code ILIKE '%_import'
)
UNION ALL
SELECT
    '✅ SUCCESS: No inactive utility permissions' as status,
    NULL,
    NULL
WHERE NOT EXISTS (
    SELECT 1 FROM permissions
    WHERE is_active = false
    AND (
        code ILIKE '%_backup' OR
        code ILIKE '%_export' OR
        code ILIKE '%_settings' OR
        code ILIKE '%_import'
    )
);

-- 6. Summary: Total permissions by module
SELECT
    '📊 SUMMARY: Permissions by Module' as info,
    module,
    COUNT(*) as total_permissions,
    COUNT(*) FILTER (WHERE is_active = true) as active_permissions,
    COUNT(*) FILTER (WHERE level = 0) as module_count
FROM permissions
WHERE level = 0 AND is_active = true
GROUP BY module
ORDER BY module;

-- 7. Vote Show configuration
SELECT
    '🔍 VOTE SHOW CONFIG' as info,
    code,
    name,
    is_active,
    metadata->'menu_url' as menu_url,
    metadata->'menu_group' as menu_group,
    metadata->'ui_label' as ui_label
FROM permissions
WHERE code = 'vote_show' AND level = 0;

-- 8. Active modules with sidebar menu
SELECT
    '📋 ACTIVE MODULES IN SIDEBAR' as info,
    code,
    metadata->>'ui_label' as label,
    metadata->>'menu_url' as url,
    metadata->>'menu_group' as "group",
    metadata->>'ui_order' as "order"
FROM permissions
WHERE level = 0
AND is_active = true
AND metadata->>'menu_url' IS NOT NULL
ORDER BY
    metadata->>'menu_group',
    (metadata->>'ui_order')::integer;
