-- ============================================================================
-- KIỂM TRA MODULE "NGƯỜI DÙNG" (USERS) - TẠI SAO THIẾU PAGES?
-- ============================================================================

-- Query 1: Tất cả permissions của module "users"
SELECT 
    '1. Users Module Permissions' as test,
    path,
    level,
    array_length(string_to_array(path, '.'), 1) as depth,
    name,
    is_active,
    CASE 
        WHEN level = 0 THEN 'Module'
        WHEN level = 1 THEN 'Page or Basic Action'
        WHEN level = 2 THEN 'Action/Tab'
        WHEN level = 3 THEN 'Action in Tab'
    END as type
FROM permissions
WHERE path LIKE 'users%'
  AND is_active = true
ORDER BY path;

-- Query 2: Kiểm tra users có structure 3-level hay chỉ 2-level?
SELECT 
    '2. Users Structure Analysis' as test,
    array_length(string_to_array(path, '.'), 1) as depth,
    level,
    COUNT(*) as count,
    array_agg(DISTINCT path ORDER BY path) as sample_paths
FROM permissions
WHERE path LIKE 'users%'
  AND is_active = true
GROUP BY depth, level
ORDER BY depth, level;

-- Query 3: Check xem users có trong BASIC_MODULES không (via RPC)
SELECT 
    '3. RPC Output - Users Module' as test,
    CASE 
        WHEN get_permission_structure() ? 'users' THEN 'Users ở GRANULAR (có trong RPC)'
        ELSE 'Users KHÔNG ở granular (không trong RPC)'
    END as status,
    jsonb_pretty(get_permission_structure()->'users') as structure;

-- Query 4: So sánh với module khác có granular structure
SELECT 
    '4. Comparison - Company Wiki' as test,
    jsonb_pretty(get_permission_structure()->'company_wiki') as wiki_structure;

-- Query 5: Tất cả modules có trong RPC
SELECT 
    '5. All Granular Modules in RPC' as test,
    jsonb_object_keys(get_permission_structure()) as module_code
ORDER BY module_code;

-- Query 6: Modules KHÔNG có trong RPC (BASIC modules)
SELECT 
    '6. Basic Modules (NOT in RPC)' as test,
    p.path as module_code,
    p.name as module_name,
    COUNT(DISTINCT p2.path) as total_permissions
FROM permissions p
LEFT JOIN permissions p2 ON p2.path LIKE p.path || '%' AND p2.is_active = true
WHERE p.level = 0
  AND p.is_active = true
  AND NOT (get_permission_structure() ? p.path)
GROUP BY p.path, p.name
ORDER BY p.path;

-- Query 7: Kiểm tra users có children 3+ levels không
SELECT 
    '7. Users Has Granular Children?' as test,
    EXISTS (
        SELECT 1 FROM permissions
        WHERE path LIKE 'users.%.%'
          AND is_active = true
          AND array_length(string_to_array(path, '.'), 1) >= 3
    ) as has_granular_structure,
    COUNT(*) FILTER (WHERE array_length(string_to_array(path, '.'), 1) >= 3) as granular_count,
    COUNT(*) FILTER (WHERE array_length(string_to_array(path, '.'), 1) = 2) as basic_count
FROM permissions
WHERE path LIKE 'users%'
  AND is_active = true;

-- ============================================================================
-- EXPECTED RESULTS & DIAGNOSIS
-- ============================================================================
/*
SCENARIO 1: Users chỉ có 2-level basic permissions
- Query 1: Sẽ thấy users, users.view, users.add, users.edit, users.delete
- Query 2: Chỉ có depth=2, level=1 records
- Query 3: status = "Users KHÔNG ở granular"
- Query 7: has_granular_structure = false, granular_count = 0

GIẢI THÍCH: Users module chỉ có basic permissions (view/add/edit/delete)
→ Hiển thị ở phần "Phân quyền cơ bản" 
→ KHÔNG hiển thị ở "Phân quyền chi tiết" (pages/tabs)
→ ĐÂY LÀ ĐÚNG - không phải bug!

SCENARIO 2: Users có pages nhưng không xuất hiện trong RPC
- Query 1: Sẽ thấy users.page_name.action (3+ levels)
- Query 2: Có cả depth=3 hoặc depth=4
- Query 3: status = "Users KHÔNG ở granular" (BUG!)
- Query 7: has_granular_structure = true, granular_count > 0

GIẢI THÍCH: Users có granular structure nhưng RPC không trả về
→ Cần check RPC get_permission_structure() filtering logic
→ BUG: Module có pages nhưng không hiển thị

CÁCH FIX:
1. Nếu SCENARIO 1: Không cần fix - đúng rồi
2. Nếu SCENARIO 2: 
   - Check EnhancedPermissionManagement.tsx BASIC_MODULES list
   - Ensure 'users' KHÔNG có trong BASIC_MODULES
   - RPC sẽ tự động detect và hiển thị

CURRENT BASIC_MODULES (từ code):
const BASIC_MODULES = [
  'users', 'talent_pool', 'applications', 'positions', 
  'interviewers', 'email_logs', 'system', 'basic_assets',
  'user_resources', 'ai_config', 'ocr_config', 'import_export',
  'notifications', 'wiki_analytics'
];

→ 'users' ĐANG Ở TRONG BASIC_MODULES
→ Nếu users có granular structure, cần REMOVE khỏi BASIC_MODULES
→ Nếu users chỉ có basic actions, giữ nguyên BASIC_MODULES

FINAL CHECK:
Run Query 1 & 7 để xác định users có granular structure không.
*/
