-- ================================================================
-- Migration: Create AI Extraction Prompts Aligned with Database Schema
-- Purpose: Add all prompts matching candidates & candidate_profiles tables
-- Date: 2025-11-03
-- Author: Claude Code
-- ================================================================

-- ================================================================
-- PART 1: CANDIDATES TABLE PROMPTS (6 fields - HIGH PRIORITY)
-- ================================================================

-- 1. Full Name (P1 - Critical)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template,
  example_input,
  example_output
) VALUES (
  'full_name',
  'Họ và tên',
  'string',
  true,
  1,
  'Trích xuất HỌ VÀ TÊN ĐẦY ĐỦ của ứng viên từ CV.

QUAN TRỌNG:
- Tìm trong phần "Thông tin cá nhân", "Personal Information", hoặc đầu CV
- KHÔNG lấy chức danh, học vị, hoặc role (VD: "Giám đốc", "Manager", "CEO")
- Chỉ lấy TÊN NGƯỜI (2-5 từ)
- Format: Họ Tên Đệm Tên (VD: "Nguyễn Văn An")
- TUYỆT ĐỐI KHÔNG đoán hoặc tạo tên

VÍ DỤ INPUT:
```
NGUYỄN VĂN AN
Email: nguyenvanan@email.com
...
```

VÍ DỤ OUTPUT:
Nguyễn Văn An

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"',
  'NGUYỄN VĂN AN\nEmail: nguyenvanan@email.com',
  'Nguyễn Văn An'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  example_input = EXCLUDED.example_input,
  example_output = EXCLUDED.example_output,
  updated_at = NOW();

-- 2. Email (P2 - Critical)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template,
  example_input,
  example_output
) VALUES (
  'email',
  'Email',
  'email',
  true,
  2,
  'Trích xuất ĐỊA CHỈ EMAIL của ứng viên từ CV.

QUAN TRỌNG:
- Format: name@domain.com
- KHÔNG lấy email công ty nếu có cả email cá nhân
- Ưu tiên email trong phần "Thông tin cá nhân"

VÍ DỤ INPUT:
```
Email: nguyenvanan@gmail.com
Điện thoại: 0901234567
```

VÍ DỤ OUTPUT:
nguyenvanan@gmail.com

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"',
  'Email: nguyenvanan@gmail.com',
  'nguyenvanan@gmail.com'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  example_input = EXCLUDED.example_input,
  example_output = EXCLUDED.example_output,
  updated_at = NOW();

-- 3. Phone (P3 - Critical)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template,
  example_input,
  example_output
) VALUES (
  'phone',
  'Số điện thoại',
  'phone',
  true,
  3,
  'Trích xuất SỐ ĐIỆN THOẠI của ứng viên từ CV.

QUAN TRỌNG:
- Format Việt Nam: 0XXXXXXXXX (10 chữ số) hoặc +84XXXXXXXXX
- Bỏ khoảng trắng, dấu gạch ngang
- Ưu tiên số di động (bắt đầu 09, 08, 07, 05, 03)

VÍ DỤ INPUT:
```
Điện thoại: 090 123 4567
Email: nguyenvanan@gmail.com
```

VÍ DỤ OUTPUT:
0901234567

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"',
  'Điện thoại: 090 123 4567',
  '0901234567'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  example_input = EXCLUDED.example_input,
  example_output = EXCLUDED.example_output,
  updated_at = NOW();

-- 4. Address (P4 - High)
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
  4,
  'Trích xuất ĐỊA CHỈ THƯỜNG TRÚ hoặc ĐỊA CHỈ LIÊN HỆ của ứng viên.

QUAN TRỌNG:
- Tìm trong phần "Thông tin cá nhân"
- Format: Số nhà, Đường, Phường/Xã, Quận/Huyện, Thành phố
- Bỏ qua địa chỉ công ty cũ

VÍ DỤ OUTPUT:
123 Lê Lợi, P. Bến Thành, Q.1, Tp.HCM

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 5. Gender (P5 - High)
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
  'Trích xuất GIỚI TÍNH của ứng viên từ CV.

QUAN TRỌNG:
- Chỉ trả về: "Nam", "Nữ", hoặc "Khác"
- Tìm trong phần "Thông tin cá nhân"
- Có thể suy đoán từ tên nếu rõ ràng (VD: "Nguyễn Văn An" → "Nam")

VÍ DỤ OUTPUT:
Nam

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 6. LinkedIn URL (P6 - Medium)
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
  6,
  'Trích xuất LINK LINKEDIN của ứng viên từ CV.

QUAN TRỌNG:
- Format: linkedin.com/in/username hoặc đầy đủ https://www.linkedin.com/in/username
- KHÔNG tạo link giả, chỉ lấy nếu có trong CV

VÍ DỤ OUTPUT:
https://www.linkedin.com/in/nguyenvanan

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- ================================================================
-- PART 2: CANDIDATE_PROFILES TABLE - BASIC FIELDS (11 fields - HIGH PRIORITY)
-- ================================================================

-- 7. Birthday / Date of Birth (P7 - High)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'birthday',
  'Ngày sinh',
  'string',
  false,
  7,
  'Trích xuất NGÀY SINH của ứng viên từ CV.

QUAN TRỌNG:
- Format ưu tiên: YYYY-MM-DD (VD: 1995-03-15)
- Chấp nhận: DD/MM/YYYY hoặc DD-MM-YYYY
- Tìm các từ khóa: "Ngày sinh", "Date of Birth", "DOB", "Born"

VÍ DỤ OUTPUT:
1995-03-15

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 8. Marital Status (P8 - Medium)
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
  'Trích xuất TÌNH TRẠNG HÔN NHÂN của ứng viên.

QUAN TRỌNG:
- Chỉ trả về: "Độc thân", "Đã kết hôn", "Ly hôn", "Góa"
- Hoặc tiếng Anh: "Single", "Married", "Divorced", "Widowed"

VÍ DỤ OUTPUT:
Độc thân

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 9. Nationality (P9 - Medium)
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
  'Trích xuất QUỐC TỊCH của ứng viên.

QUAN TRỌNG:
- Mặc định: "Việt Nam" nếu CV bằng tiếng Việt
- Tìm từ khóa: "Quốc tịch", "Nationality"

VÍ DỤ OUTPUT:
Việt Nam

Nếu KHÔNG TÌM THẤY → Trả về: "Việt Nam"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 10. Salary Expectation Low (P10 - High)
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

QUAN TRỌNG:
- Tìm từ khóa: "Lương", "Salary", "Mong muốn"
- Nếu có khoảng "15-20 triệu" → Lấy 15 triệu (số thấp)
- Chỉ lấy SỐ, nhân với 1,000,000 nếu có "triệu"

VÍ DỤ INPUT:
Mức lương mong muốn: 15-20 triệu

VÍ DỤ OUTPUT:
15000000

Nếu KHÔNG TÌM THẤY → Trả về: 0'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 11. Salary Expectation High (P11 - High)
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

QUAN TRỌNG:
- Tìm từ khóa: "Lương", "Salary", "Mong muốn"
- Nếu có khoảng "15-20 triệu" → Lấy 20 triệu (số cao)
- Chỉ lấy SỐ, nhân với 1,000,000 nếu có "triệu"

VÍ DỤ INPUT:
Mức lương mong muốn: 15-20 triệu

VÍ DỤ OUTPUT:
20000000

Nếu KHÔNG TÌM THẤY → Trả về: 0'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 12. Experience Years (P12 - High)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'experience_years',
  'Số năm kinh nghiệm',
  'number',
  false,
  12,
  'Trích xuất SỐ NĂM KINH NGHIỆM làm việc.

QUAN TRỌNG:
- Tính tổng thời gian làm việc từ tất cả công việc
- Chỉ trả về SỐ NGUYÊN (VD: 3, 5, 10)
- Nếu có "3 năm 6 tháng" → Làm tròn thành 4

VÍ DỤ OUTPUT:
5

Nếu KHÔNG TÌM THẤY hoặc sinh viên mới ra trường → Trả về: 0'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 13. Career Level (P13 - Medium)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'career_level',
  'Cấp bậc',
  'string',
  false,
  13,
  'Trích xuất CẤP BẬC NGHỀ NGHIỆP hiện tại hoặc mong muốn.

QUAN TRỌNG:
- Chỉ trả về: "Intern", "Fresher", "Junior", "Middle", "Senior", "Lead", "Manager", "Director", "C-Level"
- Dựa vào số năm kinh nghiệm và vị trí

VÍ DỤ OUTPUT:
Senior

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 14. Education Level (P14 - High)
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
  'Trích xuất TRÌNH ĐỘ HỌC VẤN cao nhất.

QUAN TRỌNG:
- Chỉ trả về MỘT giá trị: "thpt", "trung_cap", "cao_dang", "dai_hoc", "thac_si", "tien_si"
- Hoặc tiếng Anh: "high_school", "vocational", "associate", "bachelor", "master", "doctorate"

VÍ DỤ OUTPUT:
dai_hoc

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 15. Major (P15 - Medium)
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
  'Trích xuất CHUYÊN NGÀNH ĐÀO TẠO.

QUAN TRỌNG:
- Lấy chuyên ngành của bằng cao nhất
- VD: "Kế toán", "Quản trị kinh doanh", "Công nghệ thông tin"

VÍ DỤ OUTPUT:
Kế toán - Kiểm toán

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 16. Current Position (P16 - Medium)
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
  'Trích xuất VỊ TRÍ CÔNG VIỆC HIỆN TẠI.

QUAN TRỌNG:
- Lấy vị trí gần nhất trong phần "Kinh nghiệm làm việc"
- KHÔNG lấy vị trí mong muốn ứng tuyển

VÍ DỤ OUTPUT:
Nhân viên Kế toán

Nếu KHÔNG TÌM THẤY hoặc đang thất nghiệp → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 17. Current Company (P17 - Medium)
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
  'Trích xuất TÊN CÔNG TY HIỆN TẠI.

QUAN TRỌNG:
- Lấy công ty gần nhất trong phần "Kinh nghiệm làm việc"
- Format: Tên công ty đầy đủ

VÍ DỤ OUTPUT:
CÔNG TY TNHH KIÊN THÀNH TÍN

Nếu KHÔNG TÌM THẤY hoặc đang thất nghiệp → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- ================================================================
-- PART 3: CANDIDATE_PROFILES TABLE - ADVANCED FIELDS (17 fields - MEDIUM/LOW PRIORITY)
-- ================================================================

-- 18. Job Type (P18 - Low)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'job_type',
  'Loại hình công việc mong muốn',
  'string',
  false,
  18,
  'Trích xuất LOẠI HÌNH CÔNG VIỆC mong muốn.

QUAN TRỌNG:
- Chỉ trả về: "full_time", "part_time", "contract", "freelance", "intern"

VÍ DỤ OUTPUT:
full_time

Nếu KHÔNG TÌM THẤY → Trả về: "full_time"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 19. Preferred Location (P19 - Medium)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'preferred_location',
  'Địa điểm làm việc mong muốn',
  'string',
  false,
  19,
  'Trích xuất ĐỊA ĐIỂM LÀM VIỆC MONG MUỐN.

QUAN TRỌNG:
- Tìm trong phần "Mong muốn" hoặc "Mục tiêu"
- Format: Quận/Huyện, Thành phố

VÍ DỤ OUTPUT:
Quận 1, Tp.HCM

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 20. Preferred Industries (P20 - Low)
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

VÍ DỤ OUTPUT:
Kế toán, Kiểm toán, Tài chính

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 21. Career Objectives (P21 - Low)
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
  21,
  'Trích xuất MỤC TIÊU NGHỀ NGHIỆP hoặc MỤC TIÊU CÁ NHÂN.

QUAN TRỌNG:
- Tìm phần "Mục tiêu", "Objectives", "Career Goals"
- Trả về TOÀN BỘ nội dung (1-3 câu)

VÍ DỤ OUTPUT:
Trở thành Kế toán trưởng trong 3-5 năm tới tại một công ty lớn.

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 22. Skills (Text summary) (P22 - Medium)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'skills',
  'Kỹ năng (tổng hợp)',
  'string',
  false,
  22,
  'Trích xuất TẤT CẢ KỸ NĂNG và liệt kê dạng text.

QUAN TRỌNG:
- Bao gồm: Technical skills, Soft skills, Languages
- Format: Kỹ năng 1, Kỹ năng 2, Kỹ năng 3
- Phân cách bằng dấu phẩy

VÍ DỤ OUTPUT:
Excel, Word, PowerPoint, Kế toán, Thuế, Tiếng Anh giao tiếp

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 23. CV Summary (P23 - Low)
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
  'Tạo TÓM TẮT NGẮN GỌN về CV (2-3 câu).

QUAN TRỌNG:
- Bao gồm: Vị trí hiện tại, kinh nghiệm, học vấn
- Tối đa 200 từ

VÍ DỤ OUTPUT:
Nhân viên Kế toán với 5 năm kinh nghiệm tại các công ty TNHH. Tốt nghiệp Đại học Kinh tế TP.HCM chuyên ngành Kế toán - Kiểm toán.

Nếu không đủ thông tin → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 24. Availability Date (P24 - Low)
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

QUAN TRỌNG:
- Format: YYYY-MM-DD
- Tìm từ khóa: "Available", "Start date", "Có thể bắt đầu"

VÍ DỤ OUTPUT:
2025-12-01

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 25. Achievements (P25 - Low)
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

QUAN TRỌNG:
- Tìm phần "Achievements", "Awards", "Thành tích"
- Liệt kê từng thành tích, mỗi thành tích 1 dòng

VÍ DỤ OUTPUT:
- Nhân viên xuất sắc năm 2023
- Hoàn thành dự án trước thời hạn 2 tháng

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 26. Portfolio URL (P26 - Low)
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

VÍ DỤ OUTPUT:
https://github.com/nguyenvanan

Nếu KHÔNG TÌM THẤY → Trả về: "NOT_FOUND"'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- ================================================================
-- PART 4: JSONB FIELDS (6 fields - LOW PRIORITY, extract as JSON)
-- ================================================================

-- 27. Language Skills (JSONB) (P27 - Medium)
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

QUAN TRỌNG:
- Format: [{"language": "Tiếng Anh", "level": "Giao tiếp"}, ...]
- Level: "Cơ bản", "Giao tiếp", "Thành thạo", "Bản ngữ"

VÍ DỤ OUTPUT:
[{"language": "Tiếng Anh", "level": "Giao tiếp"}, {"language": "Tiếng Nhật", "level": "N3"}]

Nếu KHÔNG TÌM THẤY → Trả về: []'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 28. Technical Skills (JSONB) (P28 - Medium)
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

QUAN TRỌNG:
- Bao gồm: Software, Tools, Technical knowledge
- Format: [{"skill": "Excel", "level": "Chuyên gia"}, ...]

VÍ DỤ OUTPUT:
[{"skill": "Excel", "level": "Chuyên gia"}, {"skill": "MISA", "level": "Thành thạo"}]

Nếu KHÔNG TÌM THẤY → Trả về: []'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 29. Soft Skills (JSONB) (P29 - Low)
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

VÍ DỤ OUTPUT:
[{"skill": "Làm việc nhóm"}, {"skill": "Giao tiếp"}]

Nếu KHÔNG TÌM THẤY → Trả về: []'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 30. Certifications (JSONB) (P30 - Medium)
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

QUAN TRỌNG:
- Format: [{"name": "CPA", "issued_by": "VACPA", "year": "2023"}, ...]

VÍ DỤ OUTPUT:
[{"name": "Chứng chỉ Kế toán viên", "issued_by": "Bộ Tài chính", "year": "2022"}]

Nếu KHÔNG TÌM THẤY → Trả về: []'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 31. Education (JSONB) (P31 - High)
INSERT INTO ai_extraction_prompts (
  field_name,
  display_name,
  field_type,
  is_required,
  priority,
  prompt_template
) VALUES (
  'education',
  'Học vấn',
  'jsonb',
  false,
  31,
  'Trích xuất HỌC VẤN dạng JSON.

QUAN TRỌNG:
- Format: [{"school": "...", "degree": "...", "major": "...", "year_from": "...", "year_to": "..."}, ...]
- Sắp xếp từ mới nhất đến cũ nhất

VÍ DỤ OUTPUT:
[{"school": "ĐH Kinh tế TP.HCM", "degree": "Đại học", "major": "Kế toán", "year_from": "2015", "year_to": "2019"}]

Nếu KHÔNG TÌM THẤY → Trả về: []'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 32. Work History (JSONB) (P32 - High)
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

QUAN TRỌNG:
- Format: [{"company": "...", "position": "...", "from_date": "...", "to_date": "...", "responsibilities": "..."}, ...]
- Sắp xếp từ mới nhất đến cũ nhất
- to_date: "present" nếu đang làm

VÍ DỤ OUTPUT:
[{"company": "CÔNG TY A", "position": "Nhân viên KT", "from_date": "2020-01", "to_date": "present", "responsibilities": "Làm báo cáo tài chính"}]

Nếu KHÔNG TÌM THẤY → Trả về: []'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 33. Professional References (JSONB) (P33 - Low)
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

QUAN TRỌNG:
- Format: [{"name": "...", "position": "...", "company": "...", "phone": "...", "email": "..."}, ...]

VÍ DỤ OUTPUT:
[{"name": "Nguyễn Văn B", "position": "Giám đốc", "company": "CÔNG TY A", "phone": "0901234567"}]

Nếu KHÔNG TÌM THẤY → Trả về: []'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- 34. Notes (P34 - Not extracted, for manual entry)
-- Skip - this is for manual notes, not AI extraction

-- ================================================================
-- VERIFICATION
-- ================================================================

-- Verify all prompts created
DO $$
DECLARE
  total_prompts INTEGER;
BEGIN
  SELECT COUNT(*) INTO total_prompts FROM ai_extraction_prompts WHERE is_active = true;

  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ MIGRATION COMPLETED';
  RAISE NOTICE '════════════════════════════════════════════════════════════════';
  RAISE NOTICE 'Total active AI extraction prompts: %', total_prompts;
  RAISE NOTICE 'Expected: 33 prompts (34 fields - 1 manual notes field)';
  RAISE NOTICE '';

  IF total_prompts = 33 THEN
    RAISE NOTICE '✅ SUCCESS: All prompts created successfully!';
  ELSE
    RAISE NOTICE '⚠️  WARNING: Expected 33 prompts, but found %', total_prompts;
  END IF;

  RAISE NOTICE '════════════════════════════════════════════════════════════════';
END $$;
