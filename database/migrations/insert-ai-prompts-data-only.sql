-- Insert 8 default AI extraction prompts
-- Run this in Supabase SQL Editor if table already exists but has no data

-- Delete existing data first (optional, uncomment if you want to reset)
-- DELETE FROM ai_extraction_prompts;

INSERT INTO ai_extraction_prompts (
  field_name, 
  display_name, 
  prompt_template, 
  example_input, 
  example_output, 
  field_type, 
  is_required, 
  priority
) VALUES

-- 1. Full Name
(
  'full_name',
  'Tên đầy đủ',
  'Trích xuất TÊN ĐẦY ĐỦ của ứng viên từ CV. 
Yêu cầu:
- Phải là tên người thật (không phải tên công ty, chức danh)
- Định dạng: Họ + Tên đệm + Tên
- Viết hoa chữ cái đầu mỗi từ
- Ví dụ: "Nguyễn Văn A", "Trần Thị B", "John Smith"

TUYỆT ĐỐI KHÔNG tự tạo hoặc đoán tên. Trả về CHÍNH XÁC tên trong CV.
Nếu không tìm thấy, trả về null.',
  'CV có text: "Họ và tên: NGUYỄN VĂN A\nEmail: nguyen.a@example.com"',
  'Nguyễn Văn A',
  'string',
  true,
  1
),

-- 2. Email
(
  'email',
  'Email',
  'Trích xuất ĐỊA CHỈ EMAIL của ứng viên từ CV.
Yêu cầu:
- Phải có định dạng email hợp lệ (có @ và domain)
- Ưu tiên email cá nhân, không phải email công ty cũ
- Chỉ lấy 1 email chính
- Ví dụ: "nguyen.a@gmail.com", "john.smith@example.com"

TUYỆT ĐỐI KHÔNG tự tạo email. Trả về CHÍNH XÁC email trong CV.
Nếu không tìm thấy, trả về null.',
  'CV có text: "Email: nguyen.vana@gmail.com\nPhone: 0901234567"',
  'nguyen.vana@gmail.com',
  'email',
  true,
  2
),

-- 3. Phone
(
  'phone',
  'Số điện thoại',
  'Trích xuất SỐ ĐIỆN THOẠI của ứng viên từ CV.
Yêu cầu:
- Định dạng Việt Nam: 0xxxxxxxxx hoặc +84xxxxxxxxx
- Loại bỏ ký tự đặc biệt (dấu cách, dấu chấm, dấu gạch ngang)
- Chỉ lấy 1 số điện thoại chính
- Ví dụ: "0901234567", "+84901234567"

TUYỆT ĐỐI KHÔNG tự tạo số. Trả về CHÍNH XÁC số trong CV.
Nếu không tìm thấy, trả về null.',
  'CV có text: "Điện thoại: 090-123-4567\nEmail: test@example.com"',
  '0901234567',
  'phone',
  true,
  3
),

-- 4. Experience Years
(
  'experience_years',
  'Số năm kinh nghiệm',
  'Trích xuất SỐ NĂM KINH NGHIỆM làm việc của ứng viên.
Yêu cầu:
- Tính tổng số năm làm việc từ tất cả công ty
- Trả về số nguyên (ví dụ: 3, 5, 7)
- Nếu CV có "2020-2023" + "2023-2025" = 5 năm
- Nếu không rõ hoặc chưa có kinh nghiệm, trả về 0

Chỉ trả về SỐ, không có text.',
  'CV có text: "Kinh nghiệm:\n- ABC Corp: 2020-2023 (3 năm)\n- XYZ Ltd: 2023-2025 (2 năm)"',
  '5',
  'number',
  false,
  4
),

-- 5. Education
(
  'education',
  'Học vấn',
  'Trích xuất TRÌNH ĐỘ HỌC VẤN cao nhất của ứng viên.
Yêu cầu:
- Chỉ lấy bằng cấp cao nhất (Đại học, Thạc sĩ, Tiến sĩ...)
- Bao gồm tên trường nếu có
- Ví dụ: "Đại học Bách Khoa TPHCM", "Thạc sĩ CNTT - ĐH Quốc Gia"

Trả về CHÍNH XÁC thông tin trong CV.
Nếu không tìm thấy, trả về null.',
  'CV có text: "Học vấn:\n- 2015-2019: Đại học Bách Khoa TPHCM - Ngành CNTT"',
  'Đại học Bách Khoa TPHCM - Ngành CNTT',
  'string',
  false,
  5
),

-- 6. Salary Expectation
(
  'salary_expectation',
  'Mức lương mong muốn',
  'Trích xuất MỨC LƯƠNG MONG MUỐN của ứng viên (VNĐ).
Yêu cầu:
- Trả về số tiền (ví dụ: 20000000 = 20 triệu)
- Nếu có khoảng lương, lấy giá trị cao nhất
- "15-20 triệu" → trả về 20000000
- Nếu không có, trả về null

Chỉ trả về SỐ (VNĐ), không có text.',
  'CV có text: "Mức lương mong muốn: 15-20 triệu VNĐ/tháng"',
  '20000000',
  'number',
  false,
  6
),

-- 7. Location
(
  'location',
  'Địa điểm làm việc',
  'Trích xuất ĐỊA ĐIỂM LÀM VIỆC mong muốn hoặc địa chỉ hiện tại.
Yêu cầu:
- Ưu tiên lấy thành phố/tỉnh (TP.HCM, Hà Nội, Đà Nẵng...)
- Nếu có nhiều địa điểm, lấy địa điểm ưu tiên đầu tiên
- Ví dụ: "TP. Hồ Chí Minh", "Hà Nội"

Trả về tên thành phố/tỉnh.
Nếu không tìm thấy, trả về null.',
  'CV có text: "Địa chỉ: 123 Nguyễn Huệ, Quận 1, TP.HCM\nMong muốn: Làm việc tại TP.HCM hoặc Hà Nội"',
  'TP. Hồ Chí Minh',
  'string',
  false,
  7
),

-- 8. Career Objectives
(
  'career_objectives',
  'Mục tiêu nghề nghiệp',
  'Trích xuất MỤC TIÊU NGHỀ NGHIỆP hoặc tóm tắt về ứng viên.
Yêu cầu:
- Tóm tắt ngắn gọn mục tiêu, định hướng phát triển
- Tối đa 200 từ
- Bao gồm: vị trí mong muốn, kỹ năng chính, điểm mạnh

Trả về đoạn text summary.
Nếu không tìm thấy, trả về null.',
  'CV có text: "Mục tiêu: Trở thành Senior Backend Developer, chuyên sâu về microservices và cloud architecture..."',
  'Trở thành Senior Backend Developer với 5 năm kinh nghiệm, chuyên sâu microservices, Node.js, AWS',
  'string',
  false,
  8
)

ON CONFLICT (field_name) DO NOTHING;

-- Verify insertion
SELECT 
  field_name, 
  display_name, 
  priority,
  is_active,
  LEFT(prompt_template, 50) as prompt_preview
FROM ai_extraction_prompts
ORDER BY priority;
