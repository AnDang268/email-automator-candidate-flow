-- ================================================================
-- FIX AI PROMPTS - PART 2: Update Remaining 4 Medium Quality Prompts
-- Run in Supabase SQL Editor
-- Target: email, experience_years, education, linkedin_url
-- ================================================================

-- ================================================================
-- 1. EMAIL (Currently 310 chars → Target 500+ chars)
-- ================================================================
UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất ĐỊA CHỈ EMAIL của ứng viên từ CV.

⚠️ CRITICAL RULES:
1. CHỈ lấy email CÁ NHÂN của ứng viên (KHÔNG lấy email công ty cũ)
2. Ưu tiên email xuất hiện trong phần THÔNG TIN LIÊN HỆ/CONTACT
3. Kiểm tra định dạng: phải có @ và domain hợp lệ (.com, .vn, .net, etc.)
4. CHỈ lấy 1 email CHÍNH (ưu tiên email đầu tiên)

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Email: chaulenac@gmail.com"
Output: "chaulenac@gmail.com"

Input: "Liên hệ: 0932790890 | lenac@company.com.vn"
Output: "lenac@company.com.vn"

Input: "Email cá nhân: john.doe+cv@outlook.com"
Output: "john.doe+cv@outlook.com"

⚠️ TRÁNH LẤY NHẦM:
- Email công ty cũ trong phần KINH NGHIỆM LÀM VIỆC
- Email của người tham chiếu (References)
- Email không hợp lệ (thiếu @, thiếu domain)

🔍 VALIDATION:
- Phải chứa ký tự @
- Phải có domain (.com, .vn, .net, .edu, .org, etc.)
- Không chứa khoảng trắng

Nếu KHÔNG TÌM THẤY hoặc KHÔNG HỢP LỆ → Trả về: null'
WHERE field_name = 'email';

-- ================================================================
-- 2. EXPERIENCE_YEARS (Currently 291 chars → Target 500+ chars)
-- ================================================================
UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất TỔNG SỐ NĂM KINH NGHIỆM làm việc của ứng viên.

⚠️ CRITICAL RULES:
1. Tính TỔNG số năm kinh nghiệm từ tất cả công việc (cộng dồn)
2. Nếu CV ghi rõ "X năm kinh nghiệm" → lấy trực tiếp
3. Nếu không, tính từ các khoảng thời gian làm việc:
   - 2020-2023: 3 năm
   - 2018-2020: 2 năm
   - Tổng: 5 năm
4. Chỉ lấy số nguyên (KHÔNG lấy thập phân)
5. Nếu có nhiều công việc trùng thời gian (part-time) → lấy thời gian dài nhất

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Tổng kinh nghiệm: 5 năm"
Output: 5

Input:
"KINH NGHIỆM LÀM VIỆC:
- Công ty A: 01/2020 - 12/2022 (3 năm)
- Công ty B: 01/2023 - nay (2 năm)"
Output: 5

Input: "8 years of experience in Sales"
Output: 8

Input: "Mới tốt nghiệp, chưa có kinh nghiệm"
Output: 0

⚠️ TRÁNH SAI SÓT:
- KHÔNG tính thời gian học đại học/thực tập
- KHÔNG lấy năm sinh nhầm thành số năm kinh nghiệm
- KHÔNG làm tròn số thập phân (5.8 năm → 5, KHÔNG phải 6)

🔍 VALIDATION:
- Phải là số nguyên dương (0, 1, 2, ..., 30)
- Không vượt quá 50 năm (nếu > 50 → có lỗi)
- Nếu không tìm thấy → Trả về: 0 (zero)'
WHERE field_name = 'experience_years';

-- ================================================================
-- 3. EDUCATION (Currently 267 chars → Target 500+ chars)
-- ================================================================
UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất TRÌNH ĐỘ HỌC VẤN CAO NHẤT của ứng viên.

⚠️ CRITICAL RULES:
1. CHỈ lấy TRÌNH ĐỘ, KHÔNG lấy tên trường hoặc chuyên ngành
2. Ưu tiên lấy bằng cấp cao nhất (Thạc sĩ > Đại học > Cao đẳng > THPT)
3. Chuẩn hóa theo danh sách sau:
   - "Tiến sĩ" hoặc "PhD" → "Tiến sĩ"
   - "Thạc sĩ" hoặc "Master" → "Thạc sĩ"
   - "Đại học" hoặc "Bachelor" hoặc "Cử nhân" → "Đại học"
   - "Cao đẳng" hoặc "College" → "Cao đẳng"
   - "Trung cấp" → "Trung cấp"
   - "THPT" hoặc "High School" → "THPT"

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Đại học Kinh tế TP.HCM - Cử nhân Kế toán (2015-2019)"
Output: "Đại học"

Input: "Bachelor of Business Administration, RMIT University"
Output: "Đại học"

Input:
"HỌC VẤN:
- Thạc sĩ Quản trị Kinh doanh (MBA) - 2020-2022
- Đại học Ngoại thương - 2012-2016"
Output: "Thạc sĩ"

Input: "Tốt nghiệp THPT Nguyễn Huệ"
Output: "THPT"

⚠️ TRÁNH SAI SÓT:
- KHÔNG lấy chuyên ngành (Kế toán, Kinh tế...) → CHỈ lấy trình độ
- KHÔNG lấy tên trường (ĐH Kinh tế...) → CHỈ lấy trình độ
- KHÔNG lấy khóa học ngắn hạn/chứng chỉ → CHỈ lấy bằng chính quy

🔍 VALIDATION:
- Phải nằm trong danh sách: ["Tiến sĩ", "Thạc sĩ", "Đại học", "Cao đẳng", "Trung cấp", "THPT"]
- Nếu không xác định được → Trả về: null'
WHERE field_name = 'education';

-- ================================================================
-- 4. LINKEDIN_URL (Currently 489 chars → Target 500+ chars)
-- ================================================================
UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất ĐƯỜNG DẪN LINKEDIN cá nhân của ứng viên.

⚠️ CRITICAL RULES:
1. Phải là FULL URL bắt đầu bằng: https://www.linkedin.com/in/ hoặc https://linkedin.com/in/
2. CHỈ lấy LinkedIn cá nhân (KHÔNG lấy LinkedIn công ty)
3. Nếu CV chỉ ghi username (vd: "linkedin.com/in/john-doe") → Thêm https://www. vào đầu
4. Loại bỏ các tham số query string (?utm_source=..., ?ref=...)

📌 VÍ DỤ INPUT/OUTPUT:
Input: "LinkedIn: https://www.linkedin.com/in/john-doe-123456"
Output: "https://www.linkedin.com/in/john-doe-123456"

Input: "linkedin.com/in/jane-nguyen"
Output: "https://www.linkedin.com/in/jane-nguyen"

Input: "https://linkedin.com/in/sales-expert?utm_source=cv"
Output: "https://linkedin.com/in/sales-expert"

Input: "www.linkedin.com/in/chau-van-len-ac"
Output: "https://www.linkedin.com/in/chau-van-len-ac"

⚠️ TRÁNH LẤY NHẦM:
- LinkedIn công ty: linkedin.com/company/... (KHÔNG lấy)
- LinkedIn groups: linkedin.com/groups/... (KHÔNG lấy)
- Facebook/Twitter profile (KHÔNG phải LinkedIn)

🔍 VALIDATION:
- Phải chứa "linkedin.com/in/"
- Phải bắt đầu bằng https:// hoặc http://
- Không chứa khoảng trắng

Nếu KHÔNG TÌM THẤY hoặc KHÔNG HỢP LỆ → Trả về: null'
WHERE field_name = 'linkedin_url';

-- ================================================================
-- VERIFICATION: Check all prompts are now "Detailed"
-- ================================================================
SELECT
  priority,
  field_name,
  display_name,
  LENGTH(prompt_template) as prompt_length,
  CASE
    WHEN LENGTH(prompt_template) >= 500 THEN '✅ Detailed'
    WHEN LENGTH(prompt_template) >= 200 THEN '⚠️ Medium'
    ELSE '❌ Short'
  END as quality,
  CASE
    WHEN prompt_template LIKE '%VÍ DỤ%' OR prompt_template LIKE '%EXAMPLE%' THEN '✅ Has examples'
    ELSE '❌ No examples'
  END as has_examples
FROM ai_extraction_prompts
ORDER BY priority;

-- Expected Result: ALL 13 prompts should show "✅ Detailed" with "✅ Has examples"
