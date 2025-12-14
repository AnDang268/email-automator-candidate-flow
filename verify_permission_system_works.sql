-- ============================================================================
-- VERIFY PERMISSION SYSTEM ACTUALLY WORKS (Not Just UI Display)
-- ============================================================================
-- Run this in Supabase Dashboard to confirm permissions are enforced

-- ============================================
-- PART 1: Check RPC Returns Complete Structure
-- ============================================

-- === 1. RPC Output: All 8 Modules ===
SELECT 
    '1. RPC Output: All 8 Modules' as test_section,
    jsonb_object_keys(get_permission_structure()) as module
ORDER BY module;

-- === 2. vote_show.admin Structure (Should have 4 tabs) ===
SELECT 
    '2. vote_show.admin Structure' as test_section,
    jsonb_pretty(
        get_permission_structure()->'vote_show'->'pages'->'admin'
    ) as structure;

-- === 3. company_wiki Structure (Should have 4 pages) ===
SELECT 
    '3. company_wiki Structure' as test_section,
    jsonb_pretty(
        get_permission_structure()->'company_wiki'->'pages'
    ) as structure;

-- ============================================
-- PART 2: Check Database Enforcement Layer
-- ============================================

-- === 4. role_permissions Table Structure ===
SELECT 
    '4. role_permissions Table Structure' as test_section,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'role_permissions'
ORDER BY ordinal_position;

-- === 5. Permission Assignments per Role ===
SELECT 
    '5. Permission Assignments per Role' as test_section,
    r.name as role_name,
    COUNT(DISTINCT rp.permission_id) as assigned_permissions
FROM roles r
LEFT JOIN role_permissions rp ON rp.role_id = r.id
GROUP BY r.id, r.name
ORDER BY assigned_permissions DESC;

-- === 6. Sample Wiki Permission Assignments ===
SELECT 
    '6. Sample Wiki Permission Assignments' as test_section,
    r.name as role_name,
    p.path as permission_path,
    p.name as permission_name
FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
JOIN permissions p ON p.id = rp.permission_id
WHERE p.path LIKE 'company_wiki%'
  AND r.is_active = true
  AND p.is_active = true
ORDER BY r.name, p.path
LIMIT 20;

-- ============================================
-- PART 3: Check RLS Policies Enforce Permissions
-- ============================================

-- === 7. RLS Policies Using Permissions ===
SELECT 
    '7. RLS Policies Using Permissions' as test_section,
    schemaname,
    tablename,
    policyname,
    cmd as operation,
    qual as condition
FROM pg_policies
WHERE qual LIKE '%permission%' OR qual LIKE '%role%'
ORDER BY tablename, policyname
LIMIT 15;

-- ============================================
-- PART 4: Check Functions Validate Permissions
-- ============================================

-- === 8. Functions Using Permission Checks ===
SELECT 
    '8. Functions Using Permission Checks' as test_section,
    proname as function_name,
    CASE 
        WHEN prosrc ILIKE '%has_permission%' THEN 'has_permission()'
        WHEN prosrc ILIKE '%can_view%' THEN 'can_view/edit/delete'
        WHEN prosrc ILIKE '%role_permissions%' THEN 'role_permissions table'
        ELSE 'other permission check'
    END as check_type
FROM pg_proc
WHERE (prosrc ILIKE '%permissions%' OR prosrc ILIKE '%has_permission%')
  AND proname NOT LIKE 'pg_%'
ORDER BY proname
LIMIT 10;

-- ============================================
-- PART 5: Verify Granular Structure in Database
-- ============================================

-- === 9. Active Granular Permissions (3+ levels) ===
SELECT 
    '9. Active Granular Permissions' as test_section,
    SPLIT_PART(path, '.', 1) as module,
    COUNT(*) as permission_count,
    array_agg(DISTINCT SPLIT_PART(path, '.', 2)) FILTER (WHERE SPLIT_PART(path, '.', 2) != '') as pages
FROM permissions
WHERE is_active = true
  AND array_length(string_to_array(path, '.'), 1) >= 3
GROUP BY SPLIT_PART(path, '.', 1)
ORDER BY permission_count DESC;

-- ============================================
-- SUMMARY CHECK
-- ============================================

-- === 10. System Health Summary ===
SELECT 
    '10. System Health Summary' as test_section,
    metric,
    value
FROM (
    SELECT 
        'Total Active Permissions' as metric,
        COUNT(*)::text as value,
        1 as sort_order
    FROM permissions WHERE is_active = true
    UNION ALL
    SELECT 
        'Granular Permissions (3+ levels)',
        COUNT(*)::text,
        2
    FROM permissions 
    WHERE is_active = true 
      AND array_length(string_to_array(path, '.'), 1) >= 3
    UNION ALL
    SELECT 
        'Modules with Granular Permissions',
        COUNT(DISTINCT SPLIT_PART(path, '.', 1))::text,
        3
    FROM permissions 
    WHERE is_active = true 
      AND array_length(string_to_array(path, '.'), 1) >= 3
    UNION ALL
    SELECT 
        'Active Roles',
        COUNT(*)::text,
        4
    FROM roles WHERE is_active = true
    UNION ALL
    SELECT 
        'Total Role-Permission Assignments',
        COUNT(*)::text,
        5
    FROM role_permissions
    UNION ALL
    SELECT 
        'RLS Policies Enforcing Permissions',
        COUNT(*)::text,
        6
    FROM pg_policies
    WHERE qual LIKE '%permission%' OR qual LIKE '%role%'
) summary
ORDER BY sort_order;

-- ============================================
-- EXPECTED RESULTS
-- ============================================
/*
PART 1: RPC should return 8 modules
- candidates, company_wiki, contracts, email_automation, email_templates, evaluation, reports, vote_show

PART 2: vote_show.admin should show:
{
  "tabs": {
    "acts": { "label": "Sắp xếp", "actions": ["add","delete","edit","reorder","view"] },
    "judges": { "label": "Mời", "actions": ["add","delete","edit","invite","view"] },
    "settings": { "label": "Sửa", "actions": ["edit","view"] },
    "categories": { "label": "Sửa", "actions": ["add","delete","edit","view"] }
  }
}

PART 3: company_wiki.pages should show:
{
  "admin": { "label": "Create Wiki Post", "actions": [...] },
  "detail": { "label": "Acknowledge Post", "actions": [...] },
  "public": { "label": "Filter by Category", "actions": [...] },
  "notifications": { "label": "Delete Notifications", "actions": [...] }
}

PART 4: role_permissions should have: id, role_id, permission_id, created_at

PART 5: Should show role assignments (at least 1 role with permissions)

PART 6: Should show wiki permissions assigned to roles

PART 7: Should find RLS policies using role_permissions table

PART 8: Should find functions checking permissions

PART 9: Should show 8 modules with 55 granular permissions

PART 10: Summary should confirm:
- ~120+ total active permissions
- 55 granular (3+ level) permissions
- 8 modules with granular structure
- Active roles and assignments exist
*/
