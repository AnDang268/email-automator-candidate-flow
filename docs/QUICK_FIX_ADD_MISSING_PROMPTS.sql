-- ================================================================
-- QUICK FIX: Add 4 Missing AI Extraction Prompts
-- Chạy ngay trong Supabase SQL Editor
-- ================================================================

-- 1. Skills
INSERT INTO ai_extraction_prompts (
  field_name, display_name, field_type, is_required, priority, prompt_template
) VALUES (
  'skills', 'Kỹ năng', 'array', false, 9,
  'Trích xuất KỸ NĂNG của ứng viên. Trả về array: ["Excel", "Word", "Kế toán"]. Nếu không có → []'
) ON CONFLICT (field_name) DO NOTHING;

-- 2. Date of Birth
INSERT INTO ai_extraction_prompts (
  field_name, display_name, field_type, is_required, priority, prompt_template
) VALUES (
  'date_of_birth', 'Ngày sinh', 'string', false, 4,
  'Trích xuất NGÀY SINH. Format: DD/MM/YYYY hoặc YYYY-MM-DD. Ví dụ: "13/10/1983". Nếu không có → ""'
) ON CONFLICT (field_name) DO NOTHING;

-- 3. Address
INSERT INTO ai_extraction_prompts (
  field_name, display_name, field_type, is_required, priority, prompt_template
) VALUES (
  'address', 'Địa chỉ', 'string', false, 5,
  'Trích xuất ĐỊA CHỈ HIỆN TẠI. Lấy địa chỉ đầy đủ: số nhà, đường, quận, thành phố. KHÔNG lấy địa chỉ công ty cũ. Nếu không có → ""'
) ON CONFLICT (field_name) DO NOTHING;

-- 4. LinkedIn URL
INSERT INTO ai_extraction_prompts (
  field_name, display_name, field_type, is_required, priority, prompt_template
) VALUES (
  'linkedin_url', 'LinkedIn URL', 'string', false, 13,
  'Trích xuất LINKEDIN URL. Phải là full URL: https://www.linkedin.com/in/username. Nếu không có → ""'
) ON CONFLICT (field_name) DO NOTHING;

-- ================================================================
-- VERIFICATION: Check results
-- ================================================================
SELECT
  priority,
  field_name,
  display_name,
  is_required,
  CASE WHEN is_required THEN '✅ REQUIRED' ELSE '⭕ Optional' END as status
FROM ai_extraction_prompts
ORDER BY priority;

-- Expected: 13 prompts total (8 old + 5 new, but date_of_birth might replace old 'dob')
