-- ================================================================
-- MANUAL MIGRATION: Add Missing AI Prompts & Database Columns
-- Date: 2025-10-26
--
-- INSTRUCTIONS:
-- 1. Open Supabase Dashboard → SQL Editor
-- 2. Copy & paste this entire file
-- 3. Click "RUN" to execute
-- 4. Verify results at the bottom
-- ================================================================

-- ================================================================
-- PART 1: Add Missing Database Columns (4 columns)
-- ================================================================

-- Add date_of_birth column
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS date_of_birth DATE;
COMMENT ON COLUMN candidates.date_of_birth IS 'Ngày sinh của ứng viên';

-- Add address column
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS address TEXT;
COMMENT ON COLUMN candidates.address IS 'Địa chỉ hiện tại của ứng viên';

-- Add linkedin_url column
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS linkedin_url TEXT;
COMMENT ON COLUMN candidates.linkedin_url IS 'LinkedIn profile URL';

-- Add career_objectives column
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS career_objectives TEXT;
COMMENT ON COLUMN candidates.career_objectives IS 'Mục tiêu nghề nghiệp / tóm tắt bản thân';

-- ================================================================
-- PART 2: Add Missing AI Extraction Prompts (7 prompts)
-- ================================================================

-- 1. Skills (P0 - Critical)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'skills',
  'Kỹ năng',
  'array',
  false,
  9,
  'Trích xuất TẤT CẢ KỸ NĂNG của ứng viên từ CV.

QUAN TRỌNG:
- Kỹ năng bao gồm: Technical skills, Soft skills, Languages, Certifications
- Trả về dạng ARRAY: ["skill1", "skill2", "skill3"]
- Mỗi skill là 1 string ngắn gọn (2-5 từ)
- KHÔNG trả về mô tả dài, chỉ tên kỹ năng

VÍ DỤ OUTPUT:
["Excel", "Word", "Kế toán", "Thuế", "Tiếng Anh giao tiếp", "Quản lý nhân sự"]

Nếu KHÔNG TÌM THẤY → Trả về: []'
) ON CONFLICT (field_name) DO NOTHING;

-- 2. Salary Expectation (P1 - High)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'salary_expectation',
  'Mức lương mong muốn',
  'number',
  false,
  10,
  'Trích xuất MỨC LƯƠNG MONG MUỐN của ứng viên (số tiền VNĐ/tháng).

QUAN TRỌNG:
- Tìm các từ khóa: "mức lương", "lương mong muốn", "expected salary", "salary expectation"
- Chỉ lấy SỐ (VD: 15000000, 20000000)
- Nếu có "triệu" → nhân với 1,000,000 (VD: "15 triệu" = 15000000)
- Nếu không rõ → trả về 0

VÍ DỤ:
- Input: "Mức lương mong muốn: 15 triệu"
- Output: 15000000

Nếu KHÔNG TÌM THẤY → Trả về: 0'
) ON CONFLICT (field_name) DO NOTHING;

-- 3. Location (P1 - High)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'location',
  'Địa điểm làm việc mong muốn',
  'string',
  false,
  11,
  'Trích xuất ĐỊA ĐIỂM LÀM VIỆC MONG MUỐN của ứng viên.

QUAN TRỌNG:
- Tìm các từ khóa: "nơi làm việc", "địa điểm", "location", "khu vực"
- Format: "Quận/Huyện, Thành phố" hoặc "Thành phố"
- Ưu tiên địa điểm trong phần "Thông tin cá nhân", KHÔNG lấy từ phần kinh nghiệm

VÍ DỤ OUTPUT:
- "Quận 1, Tp.HCM"
- "Hà Nội"
- "Tất cả các quận Tp.HCM"

Nếu KHÔNG TÌM THẤY → Trả về: ""'
) ON CONFLICT (field_name) DO NOTHING;

-- 4. Career Objectives (P2 - Medium)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'career_objectives',
  'Mục tiêu nghề nghiệp',
  'string',
  false,
  12,
  'Trích xuất MỤC TIÊU NGHỀ NGHIỆP / TÓM TẮT BẢN THÂN của ứng viên.

QUAN TRỌNG:
- Tìm phần: "Mục tiêu", "Objective", "Career Goal", "Summary", "Tóm tắt"
- Lấy 2-3 câu TÓM TẮT (không quá 200 từ)
- KHÔNG lấy toàn bộ CV

VÍ DỤ OUTPUT:
"Tìm kiếm vị trí Kế toán trưởng tại công ty ổn định, có cơ hội phát triển lâu dài. Hơn 15 năm kinh nghiệm trong lĩnh vực kế toán, tài chính."

Nếu KHÔNG TÌM THẤY → Trả về: ""'
) ON CONFLICT (field_name) DO NOTHING;

-- 5. LinkedIn URL (P1 - High)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'linkedin_url',
  'LinkedIn URL',
  'string',
  false,
  13,
  'Trích xuất LINKEDIN URL của ứng viên.

QUAN TRỌNG:
- Tìm link có chứa "linkedin.com"
- Phải là full URL: https://www.linkedin.com/in/username

Nếu KHÔNG TÌM THẤY → Trả về: ""'
) ON CONFLICT (field_name) DO NOTHING;

-- 6. Date of Birth (P2 - Medium)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'date_of_birth',
  'Ngày sinh',
  'string',
  false,
  4,
  'Trích xuất NGÀY SINH của ứng viên.

FORMAT: DD/MM/YYYY hoặc YYYY-MM-DD

VÍ DỤ: "13/10/1983" hoặc "1983-10-13"

Nếu KHÔNG TÌM THẤY → Trả về: ""'
) ON CONFLICT (field_name) DO NOTHING;

-- 7. Address (P2 - Medium)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'address',
  'Địa chỉ',
  'string',
  false,
  5,
  'Trích xuất ĐỊA CHỈ HIỆN TẠI của ứng viên.

QUAN TRỌNG:
- Tìm trong phần "Thông tin cá nhân" hoặc "Personal Information"
- Lấy địa chỉ đầy đủ: số nhà, đường, phường/xã, quận/huyện, thành phố
- KHÔNG lấy địa chỉ công ty cũ

VÍ DỤ OUTPUT:
"123 Nguyễn Văn Linh, P. Tân Thuận Đông, Q.7, Tp.HCM"

Nếu KHÔNG TÌM THẤY → Trả về: ""'
) ON CONFLICT (field_name) DO NOTHING;

-- ================================================================
-- PART 3: Update 'dob' to 'date_of_birth' (if exists)
-- ================================================================

UPDATE ai_extraction_prompts
SET field_name = 'date_of_birth'
WHERE field_name = 'dob'
AND NOT EXISTS (
  SELECT 1 FROM ai_extraction_prompts WHERE field_name = 'date_of_birth'
);

-- ================================================================
-- VERIFICATION QUERIES
-- ================================================================

-- Check all AI extraction prompts
SELECT
  field_name,
  display_name,
  priority,
  is_required,
  CASE WHEN is_required THEN '✅ REQUIRED' ELSE '⭕ Optional' END as status
FROM ai_extraction_prompts
ORDER BY priority;

-- Check candidates table columns
SELECT
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'candidates'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- ================================================================
-- EXPECTED RESULTS
-- ================================================================
-- ✅ 13+ AI extraction prompts (including the 7 new ones)
-- ✅ 23+ candidates table columns (including the 4 new ones)
-- ✅ All prompts map to database columns
-- ================================================================
