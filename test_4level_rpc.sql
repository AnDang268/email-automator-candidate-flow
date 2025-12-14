-- Test RPC with 4-level support

-- Test 1: Check vote_show.admin structure (should have tabs now)
SELECT 
    jsonb_pretty(get_permission_structure()->'vote_show'->'pages'->'admin') as vote_show_admin;

-- Test 2: Full structure summary
SELECT 
    module,
    page_count,
    has_tabs,
    tab_count
FROM (
    SELECT 
        key as module,
        (value->'pages')::jsonb as pages,
        jsonb_object_keys(value->'pages') as page
    FROM jsonb_each(get_permission_structure())
) modules
CROSS JOIN LATERAL (
    SELECT 
        COUNT(DISTINCT jsonb_object_keys(modules.pages)) as page_count,
        BOOL_OR((modules.pages->modules.page)::jsonb ? 'tabs') as has_tabs,
        CASE 
            WHEN (modules.pages->modules.page)::jsonb ? 'tabs' 
            THEN jsonb_object_keys((modules.pages->modules.page->'tabs')::jsonb)
            ELSE NULL
        END as tab
) page_info
GROUP BY module, page_count, has_tabs, tab_count;

-- Test 3: Count total permissions
SELECT 
    COUNT(*) as total_modules,
    SUM((SELECT COUNT(*) FROM jsonb_object_keys(value->'pages'))) as total_pages
FROM jsonb_each(get_permission_structure());
