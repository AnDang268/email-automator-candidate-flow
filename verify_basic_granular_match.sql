-- ============================================================================
-- VERIFY: Basic và Chi tiết có đủ modules giống nhau không?
-- ============================================================================

-- Query 1: Tất cả modules trong hệ thống (sẽ hiện ở Basic)
SELECT 
    '1. ALL Modules (Basic Section)' as section,
    path as module_code,
    name as module_name,
    is_active
FROM permissions
WHERE level = 0
  AND is_active = true
ORDER BY path;

-- Query 2: Modules có granular structure (sẽ hiện ở Chi tiết)
SELECT 
    '2. Granular Modules (Chi tiết Section)' as section,
    jsonb_object_keys(get_permission_structure()) as module_code
ORDER BY module_code;

-- Query 3: So sánh số lượng
SELECT 
    '3. Module Count Comparison' as test,
    'Basic Section (ALL modules)' as category,
    COUNT(*)::text as count
FROM permissions
WHERE level = 0 AND is_active = true
UNION ALL
SELECT 
    '3. Module Count Comparison',
    'Chi tiết Section (Granular only)',
    jsonb_object_keys(get_permission_structure())::text
FROM (SELECT COUNT(jsonb_object_keys(get_permission_structure())) as count FROM (SELECT jsonb_object_keys(get_permission_structure())) x) y;

-- Query 4: Kiểm tra modules ở Chi tiết có ở Basic không
WITH granular_modules AS (
    SELECT jsonb_object_keys(get_permission_structure()) as module_code
),
basic_modules AS (
    SELECT path as module_code FROM permissions WHERE level = 0 AND is_active = true
)
SELECT 
    '4. Coverage Check' as test,
    g.module_code as granular_module,
    CASE 
        WHEN b.module_code IS NOT NULL THEN '✅ Có trong Basic'
        ELSE '❌ THIẾU trong Basic'
    END as status
FROM granular_modules g
LEFT JOIN basic_modules b ON b.module_code = g.module_code
ORDER BY status, g.module_code;

-- Query 5: Danh sách chi tiết từng module
SELECT 
    '5. Detailed Module Breakdown' as test,
    p.path as module_code,
    p.name as module_name,
    EXISTS (
        SELECT 1 FROM permissions p2
        WHERE p2.path LIKE p.path || '.%.%'
          AND p2.is_active = true
          AND array_length(string_to_array(p2.path, '.'), 1) >= 3
    ) as has_granular,
    CASE 
        WHEN get_permission_structure() ? p.path THEN '✅ Ở Chi tiết'
        ELSE '❌ Không ở Chi tiết'
    END as in_granular_section,
    '✅ Ở Basic' as in_basic_section
FROM permissions p
WHERE p.level = 0 
  AND p.is_active = true
ORDER BY has_granular DESC, p.path;

-- ============================================================================
-- EXPECTED RESULTS
-- ============================================================================
/*
Query 1: Sẽ list ~22 modules (TẤT CẢ modules trong database)
- Ví dụ: users, company_wiki, vote_show, candidates, email_automation, etc.

Query 2: Sẽ list 8 modules có granular structure
- company_wiki, vote_show, candidates, email_automation, email_templates, 
  evaluation, contracts, reports

Query 3: So sánh
- Basic: 22 modules
- Chi tiết: 8 modules
- Kết luận: Chi tiết là subset của Basic ✅

Query 4: Coverage Check
- TẤT CẢ 8 granular modules phải có status "✅ Có trong Basic"
- Không có module nào "❌ THIẾU trong Basic"

Query 5: Detailed Breakdown
- Modules có has_granular=true: Xuất hiện ở CẢ Basic VÀ Chi tiết
- Modules có has_granular=false: Chỉ xuất hiện ở Basic

KẾT LUẬN:
✅ PASS: Mọi module ở "Chi tiết" đều có trong "Cơ bản"
✅ PASS: Basic section hiển thị đầy đủ hơn (ALL modules)
✅ PASS: Không có module nào bị thiếu

❌ FAIL: Nếu có module ở Chi tiết nhưng không ở Basic
→ Cần check permissionCategories trong code
→ Đảm bảo categoryLabels có tất cả modules
*/
