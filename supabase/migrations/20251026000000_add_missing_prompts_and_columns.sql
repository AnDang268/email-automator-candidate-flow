-- ================================================================
-- Migration: Add Missing AI Prompts & Database Columns
-- Purpose: Ensure 100% coverage between AI extraction and database
-- Date: 2025-10-26
-- ================================================================

-- ================================================================
-- PART 1: Add Missing AI Extraction Prompts (5 prompts)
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

-- ================================================================
-- PART 2: Add Missing Database Columns (4 columns)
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
-- PART 3: Update AI Extraction Prompts for date_of_birth
-- ================================================================

-- Add prompt for date_of_birth (maps to new column)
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

-- Update existing 'dob' prompt to use 'date_of_birth' instead
UPDATE ai_extraction_prompts
SET field_name = 'date_of_birth'
WHERE field_name = 'dob';

-- ================================================================
-- PART 4: Update AI Extraction Prompts for address
-- ================================================================

-- Add prompt for address (if not exists)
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
-- VERIFICATION QUERIES (commented out, for manual testing)
-- ================================================================

-- Check all prompts after migration
-- SELECT field_name, display_name, priority, is_required
-- FROM ai_extraction_prompts
-- ORDER BY priority;

-- Check candidates table columns
-- SELECT column_name, data_type, is_nullable
-- FROM information_schema.columns
-- WHERE table_name = 'candidates'
-- ORDER BY ordinal_position;

-- ================================================================
-- SUMMARY
-- ================================================================
-- ✅ Added 5 AI extraction prompts (skills, salary_expectation, location, career_objectives, linkedin_url)
-- ✅ Added 4 database columns (date_of_birth, address, linkedin_url, career_objectives)
-- ✅ Updated 'dob' prompt to 'date_of_birth' for consistency
-- ✅ Added address prompt
--
-- RESULT: 13 fields fully mapped between AI prompts and database columns
-- ================================================================
