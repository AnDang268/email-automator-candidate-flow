-- ================================================================
-- Migration: Add Remaining 21 AI Extraction Prompts
-- Purpose: Bổ sung từ 12 prompts hiện có lên đủ 33 prompts
-- Date: 2025-11-03
-- Author: Claude Code
-- ================================================================

-- ================================================================
-- PART 1: SỬA CÁC PROMPTS HIỆN CÓ (6 prompts cần fix)
-- ================================================================

-- 1. Đổi tên: date_of_birth → birthday
UPDATE ai_extraction_prompts
SET field_name = 'birthday',
    display_name = 'Ngày sinh',
    prompt_template = 'Trích xuất NGÀY SINH của ứng viên.

⚠️ CRITICAL RULES:
1. Format chuẩn: YYYY-MM-DD (ISO format cho database)
2. Chuyển đổi từ DD/MM/YYYY sang YYYY-MM-DD
3. Tìm trong phần "Thông tin cá nhân"

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Ngày sinh: 13/10/1983"
Output: "1983-10-13"

Input: "DOB: 15/03/1990"
Output: "1990-03-15"

Input: "Born: March 15, 1990"
Output: "1990-03-15"

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"',
    field_type = 'string',
    updated_at = NOW()
WHERE field_name = 'date_of_birth';

-- 2. Đổi tên: location → preferred_location
UPDATE ai_extraction_prompts
SET field_name = 'preferred_location',
    display_name = 'Địa điểm làm việc mong muốn',
    updated_at = NOW()
WHERE field_name = 'location';

-- 3. Tách salary_expectation thành 2 prompts riêng
-- 3a. Thêm salary_expectation_low
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'salary_expectation_low',
  'Mức lương tối thiểu',
  'number',
  false,
  10,
  'Trích xuất MỨC LƯƠNG TỐI THIỂU mong muốn (VNĐ/tháng).

⚠️ CRITICAL RULES:
1. Tìm từ khóa: "mức lương", "lương mong muốn", "expected salary"
2. Nếu có KHOẢNG LƯƠNG (15-20 triệu) → Lấy SỐ THẤP (15 triệu)
3. Nếu CHỈ CÓ 1 SỐ (15 triệu) → Đó là mức tối thiểu
4. Nhân với 1,000,000 nếu có "triệu"
5. CHỈ lấy SỐ thuần, không text

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Mức lương: 15-20 triệu"
Output: 15000000

Input: "Salary: 15 million VND"
Output: 15000000

Input: "Lương tối thiểu: 12 triệu"
Output: 12000000

Nếu KHÔNG TÌM THẤY → Trả về: 0'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 3b. Thêm salary_expectation_high
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'salary_expectation_high',
  'Mức lương tối đa',
  'number',
  false,
  11,
  'Trích xuất MỨC LƯƠNG TỐI ĐA mong muốn (VNĐ/tháng).

⚠️ CRITICAL RULES:
1. Tìm từ khóa: "mức lương", "lương mong muốn", "expected salary"
2. Nếu có KHOẢNG LƯƠNG (15-20 triệu) → Lấy SỐ CAO (20 triệu)
3. Nếu CHỈ CÓ 1 SỐ (20 triệu) → Đó là mức tối đa
4. Nhân với 1,000,000 nếu có "triệu"
5. CHỈ lấy SỐ thuần, không text

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Mức lương: 15-20 triệu"
Output: 20000000

Input: "Salary: up to 25 million VND"
Output: 25000000

Input: "Lương tối đa: 30 triệu"
Output: 30000000

Nếu KHÔNG TÌM THẤY → Trả về: 0'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 3c. Xóa prompt salary_expectation cũ (đã tách thành 2)
UPDATE ai_extraction_prompts
SET is_active = false,
    updated_at = NOW()
WHERE field_name = 'salary_expectation';

-- 4. Thêm education_level (text enum) - riêng với education JSONB
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'education_level',
  'Trình độ học vấn',
  'string',
  false,
  14,
  'Trích xuất TRÌNH ĐỘ HỌC VẤN cao nhất (chỉ lấy cấp độ, không lấy tên trường).

⚠️ CRITICAL RULES:
1. CHỈ trả về MỘT trong các giá trị sau (chữ thường):
   - "tien_si" hoặc "doctorate"
   - "thac_si" hoặc "master"
   - "dai_hoc" hoặc "bachelor"
   - "cao_dang" hoặc "associate"
   - "trung_cap" hoặc "vocational"
   - "thpt" hoặc "high_school"

2. Chuẩn hóa output:
   - "Tiến sĩ", "PhD" → "tien_si"
   - "Thạc sĩ", "Master" → "thac_si"
   - "Đại học", "Bachelor", "Cử nhân" → "dai_hoc"
   - "Cao đẳng", "College" → "cao_dang"
   - "Trung cấp" → "trung_cap"
   - "THPT", "High School" → "thpt"

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Đại học Kinh tế - Cử nhân Kế toán"
Output: "dai_hoc"

Input: "Master of Business Administration"
Output: "thac_si"

Input: "Tốt nghiệp THPT"
Output: "thpt"

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 5. Giữ nguyên education (text) cho backward compatibility
-- Không cần update

-- ================================================================
-- PART 2: THÊM 18 PROMPTS MỚI
-- ================================================================

-- ===== CANDIDATES TABLE (1 prompt) =====

-- 6. Gender
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'gender',
  'Giới tính',
  'string',
  false,
  5,
  'Trích xuất GIỚI TÍNH của ứng viên.

⚠️ CRITICAL RULES:
1. CHỈ trả về: "Nam", "Nữ", hoặc "Khác"
2. Tiếng Anh: "Male" → "Nam", "Female" → "Nữ"
3. Có thể suy đoán từ tên nếu rõ ràng

📌 VÍ DỤ OUTPUT:
- "Nam"
- "Nữ"

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- ===== CANDIDATE_PROFILES - BASIC INFO (3 prompts) =====

-- 7. Marital Status
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'marital_status',
  'Tình trạng hôn nhân',
  'string',
  false,
  8,
  'Trích xuất TÌNH TRẠNG HÔN NHÂN.

⚠️ CRITICAL RULES:
CHỈ trả về: "Độc thân", "Đã kết hôn", "Ly hôn", "Góa"
Hoặc English: "Single", "Married", "Divorced", "Widowed"

📌 VÍ DỤ OUTPUT:
"Độc thân"

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 8. Nationality
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'nationality',
  'Quốc tịch',
  'string',
  false,
  9,
  'Trích xuất QUỐC TỊCH.

⚠️ CRITICAL RULES:
- Mặc định: "Việt Nam" nếu CV tiếng Việt và không ghi rõ
- Tìm từ khóa: "Quốc tịch", "Nationality", "Citizen"

📌 VÍ DỤ OUTPUT:
"Việt Nam"

Nếu KHÔNG TÌM THẤY → Trả về: "Việt Nam"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 9. Career Level
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'career_level',
  'Cấp bậc nghề nghiệp',
  'string',
  false,
  13,
  'Trích xuất CẤP BẬC NGHỀ NGHIỆP hiện tại.

⚠️ CRITICAL RULES:
CHỈ trả về MỘT trong các giá trị:
"Intern", "Fresher", "Junior", "Middle", "Senior", "Lead", "Manager", "Director", "C-Level"

Dựa vào:
- Số năm kinh nghiệm
- Vị trí hiện tại
- Mô tả công việc

📌 VÍ DỤ:
- 0-1 năm → "Fresher"
- 1-3 năm → "Junior"
- 3-5 năm → "Middle"
- 5+ năm → "Senior"
- Quản lý nhóm → "Lead"
- Quản lý phòng → "Manager"

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- ===== JOB PREFERENCES (3 prompts) =====

-- 10. Job Type
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'job_type',
  'Loại hình công việc',
  'string',
  false,
  18,
  'Trích xuất LOẠI HÌNH CÔNG VIỆC mong muốn.

⚠️ CRITICAL RULES:
CHỈ trả về: "full_time", "part_time", "contract", "freelance", "intern"

📌 VÍ DỤ:
- "Toàn thời gian" → "full_time"
- "Bán thời gian" → "part_time"
- "Hợp đồng" → "contract"
- "Freelance" → "freelance"
- "Thực tập" → "intern"

Nếu KHÔNG TÌM THẤY → Trả về: "full_time"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 11. Preferred Industries
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'preferred_industries',
  'Ngành nghề mong muốn',
  'string',
  false,
  20,
  'Trích xuất NGÀNH NGHỀ MONG MUỐN làm việc.

⚠️ CRITICAL RULES:
- Liệt kê các ngành, phân cách bằng dấu phẩy
- VD: "Kế toán, Kiểm toán, Tài chính"

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 12. Major
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'major',
  'Chuyên ngành',
  'string',
  false,
  15,
  'Trích xuất CHUYÊN NGÀNH ĐÀO TẠO (của bằng cao nhất).

⚠️ CRITICAL RULES:
- Chỉ lấy tên chuyên ngành, KHÔNG lấy tên trường
- VD: "Kế toán - Kiểm toán", "Công nghệ thông tin", "Quản trị kinh doanh"

📌 VÍ DỤ:
Input: "Đại học Kinh tế - Ngành Kế toán"
Output: "Kế toán"

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- ===== CAREER INFO (4 prompts) =====

-- 13. CV Summary
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'cv_summary',
  'Tóm tắt CV',
  'string',
  false,
  23,
  'Tạo TÓM TẮT NGẮN GỌN về ứng viên (2-3 câu).

⚠️ CRITICAL RULES:
- Bao gồm: Vị trí, kinh nghiệm, học vấn, kỹ năng chính
- Tối đa 200 từ
- Viết ở ngôi thứ 3

📌 VÍ DỤ OUTPUT:
"Nhân viên Kế toán với 5 năm kinh nghiệm tại các công ty TNHH. Tốt nghiệp Đại học Kinh tế TP.HCM chuyên ngành Kế toán. Thành thạo Excel, MISA, và Tiếng Anh giao tiếp."

Nếu không đủ thông tin → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 14. Current Position
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'current_position',
  'Vị trí hiện tại',
  'string',
  false,
  16,
  'Trích xuất VỊ TRÍ CÔNG VIỆC HIỆN TẠI (công việc gần nhất).

⚠️ CRITICAL RULES:
- Lấy vị trí GẦN NHẤT trong Work History
- KHÔNG lấy vị trí mong muốn ứng tuyển
- VD: "Nhân viên Kế toán", "Senior Accountant"

Nếu KHÔNG TÌM THẤY hoặc thất nghiệp → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 15. Current Company
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'current_company',
  'Công ty hiện tại',
  'string',
  false,
  17,
  'Trích xuất TÊN CÔNG TY HIỆN TẠI (công ty gần nhất).

⚠️ CRITICAL RULES:
- Lấy công ty GẦN NHẤT trong Work History
- Lấy tên đầy đủ

📌 VÍ DỤ:
"CÔNG TY TNHH KIÊN THÀNH TÍN"

Nếu KHÔNG TÌM THẤY hoặc thất nghiệp → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 16. Availability Date
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'availability_date',
  'Ngày có thể bắt đầu',
  'string',
  false,
  24,
  'Trích xuất NGÀY CÓ THỂ BẮT ĐẦU làm việc.

⚠️ CRITICAL RULES:
- Format: YYYY-MM-DD
- Tìm từ khóa: "Available from", "Start date", "Có thể bắt đầu"

📌 VÍ DỤ:
"2025-12-01"

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- ===== OTHER (2 prompts) =====

-- 17. Achievements
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'achievements',
  'Thành tích',
  'string',
  false,
  25,
  'Trích xuất THÀNH TÍCH NỔI BẬT.

⚠️ CRITICAL RULES:
- Tìm phần "Achievements", "Awards", "Thành tích"
- Liệt kê từng thành tích, mỗi dòng bắt đầu bằng "- "

📌 VÍ DỤ:
"- Nhân viên xuất sắc năm 2023
- Hoàn thành dự án trước thời hạn 2 tháng"

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 18. Portfolio URL
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'portfolio_url',
  'Link Portfolio',
  'string',
  false,
  26,
  'Trích xuất LINK PORTFOLIO, GITHUB, hoặc WEBSITE CÁ NHÂN.

⚠️ CRITICAL RULES:
- Phải là full URL (https://...)
- VD: "https://github.com/username", "https://portfolio.com"

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- ===== JSONB FIELDS (6 prompts) =====

-- 19. Language Skills (JSONB)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'language_skills',
  'Kỹ năng ngôn ngữ',
  'jsonb',
  false,
  27,
  'Trích xuất KỸ NĂNG NGÔN NGỮ dạng JSON.

⚠️ CRITICAL RULES:
- Format: [{"language": "Tiếng Anh", "level": "Giao tiếp"}, ...]
- Level: "Cơ bản", "Giao tiếp", "Thành thạo", "Bản ngữ"

📌 VÍ DỤ OUTPUT (JSON string):
[{"language": "Tiếng Anh", "level": "Giao tiếp"}, {"language": "Tiếng Nhật", "level": "N3"}]

Nếu KHÔNG TÌM THẤY → Trả về: []'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 20. Technical Skills (JSONB)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'technical_skills',
  'Kỹ năng kỹ thuật',
  'jsonb',
  false,
  28,
  'Trích xuất KỸ NĂNG KỸ THUẬT dạng JSON.

⚠️ CRITICAL RULES:
- Bao gồm: Software, Tools, Technical knowledge
- Format: [{"skill": "Excel", "level": "Chuyên gia"}, ...]

📌 VÍ DỤ OUTPUT (JSON string):
[{"skill": "Excel", "level": "Chuyên gia"}, {"skill": "MISA", "level": "Thành thạo"}]

Nếu KHÔNG TÌM THẤY → Trả về: []'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 21. Soft Skills (JSONB)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'soft_skills',
  'Kỹ năng mềm',
  'jsonb',
  false,
  29,
  'Trích xuất KỸ NĂNG MỀM dạng JSON.

⚠️ CRITICAL RULES:
- Format: [{"skill": "Làm việc nhóm"}, {"skill": "Giao tiếp"}, ...]

📌 VÍ DỤ OUTPUT (JSON string):
[{"skill": "Làm việc nhóm"}, {"skill": "Giao tiếp"}]

Nếu KHÔNG TÌM THẤY → Trả về: []'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 22. Certifications (JSONB)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'certs',
  'Chứng chỉ',
  'jsonb',
  false,
  30,
  'Trích xuất CHỨNG CHỈ NGHỀ NGHIỆP dạng JSON.

⚠️ CRITICAL RULES:
- Format: [{"name": "CPA", "issued_by": "VACPA", "year": "2023"}, ...]

📌 VÍ DỤ OUTPUT (JSON string):
[{"name": "Chứng chỉ Kế toán viên", "issued_by": "Bộ Tài chính", "year": "2022"}]

Nếu KHÔNG TÌM THẤY → Trả về: []'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 23. Work History (JSONB)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'work_history',
  'Lịch sử làm việc',
  'jsonb',
  false,
  32,
  'Trích xuất LỊCH SỬ LÀM VIỆC dạng JSON.

⚠️ CRITICAL RULES:
- Format: [{"company": "...", "position": "...", "from_date": "...", "to_date": "...", "responsibilities": "..."}, ...]
- Sắp xếp từ mới nhất đến cũ nhất
- to_date: "present" nếu đang làm

📌 VÍ DỤ OUTPUT (JSON string):
[{"company": "CÔNG TY A", "position": "Nhân viên KT", "from_date": "2020-01", "to_date": "present", "responsibilities": "Làm báo cáo tài chính"}]

Nếu KHÔNG TÌM THẤY → Trả về: []'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 24. Professional References (JSONB)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'professional_references',
  'Người tham chiếu',
  'jsonb',
  false,
  33,
  'Trích xuất NGƯỜI THAM CHIẾU dạng JSON.

⚠️ CRITICAL RULES:
- Format: [{"name": "...", "position": "...", "company": "...", "phone": "...", "email": "..."}, ...]

📌 VÍ DỤ OUTPUT (JSON string):
[{"name": "Nguyễn Văn B", "position": "Giám đốc", "company": "CÔNG TY A", "phone": "0901234567"}]

Nếu KHÔNG TÌM THẤY → Trả về: []'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- ================================================================
-- VERIFICATION & SUMMARY
-- ================================================================

DO $$
DECLARE
  total_active INTEGER;
  total_inactive INTEGER;
BEGIN
  SELECT COUNT(*) INTO total_active FROM ai_extraction_prompts WHERE is_active = true;
  SELECT COUNT(*) INTO total_inactive FROM ai_extraction_prompts WHERE is_active = false;

  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ MIGRATION COMPLETED: Add 21 Remaining Prompts';
  RAISE NOTICE '════════════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 SUMMARY:';
  RAISE NOTICE '─────────────────────────────────────────────────────────────────';
  RAISE NOTICE 'Total ACTIVE prompts: %', total_active;
  RAISE NOTICE 'Total INACTIVE prompts: %', total_inactive;
  RAISE NOTICE '';
  RAISE NOTICE '🎯 EXPECTED: 33 active prompts';
  RAISE NOTICE '   - candidates: 6 fields';
  RAISE NOTICE '   - candidate_profiles: 27 fields';
  RAISE NOTICE '';

  IF total_active = 33 THEN
    RAISE NOTICE '✅ SUCCESS: All 33 prompts are active!';
  ELSIF total_active = 32 THEN
    RAISE NOTICE '⚠️  ALMOST: Got % prompts (missing 1)', total_active;
  ELSE
    RAISE NOTICE '⚠️  WARNING: Got % prompts (expected 33)', total_active;
  END IF;

  RAISE NOTICE '';
  RAISE NOTICE '📋 CHANGES MADE:';
  RAISE NOTICE '─────────────────────────────────────────────────────────────────';
  RAISE NOTICE '1. ✅ Updated 3 existing prompts:';
  RAISE NOTICE '   - date_of_birth → birthday';
  RAISE NOTICE '   - location → preferred_location';
  RAISE NOTICE '   - salary_expectation → deactivated (split into 2)';
  RAISE NOTICE '';
  RAISE NOTICE '2. ✅ Added 21 new prompts:';
  RAISE NOTICE '   - gender (candidates)';
  RAISE NOTICE '   - salary_expectation_low, salary_expectation_high';
  RAISE NOTICE '   - marital_status, nationality, career_level, education_level';
  RAISE NOTICE '   - job_type, preferred_industries, major';
  RAISE NOTICE '   - cv_summary, current_position, current_company, availability_date';
  RAISE NOTICE '   - achievements, portfolio_url';
  RAISE NOTICE '   - language_skills, technical_skills, soft_skills';
  RAISE NOTICE '   - certs, work_history, professional_references';
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════════════';
END $$;
