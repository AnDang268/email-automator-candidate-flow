-- Kiểm tra bảng ai_extraction_prompts đã có data chưa

-- 1. Kiểm tra số lượng prompts
SELECT COUNT(*) as total_prompts FROM ai_extraction_prompts;

-- 2. Kiểm tra tất cả prompts với thông tin chi tiết
SELECT 
  field_name,
  display_name,
  priority,
  field_type,
  is_required,
  is_active,
  LEFT(prompt_template, 100) as prompt_preview,
  created_at
FROM ai_extraction_prompts
ORDER BY priority;

-- 3. Kiểm tra prompts nào đang active
SELECT 
  field_name,
  display_name,
  is_active
FROM ai_extraction_prompts
WHERE is_active = true
ORDER BY priority;

-- Expected Results:
-- Query 1: total_prompts = 8
-- Query 2: Should show 8 rows (full_name, email, phone, experience_years, education, salary_expectation, location, career_objectives)
-- Query 3: All 8 prompts should be active
