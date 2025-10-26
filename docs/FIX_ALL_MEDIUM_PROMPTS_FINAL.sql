-- ================================================================
-- FIX ALL REMAINING MEDIUM QUALITY PROMPTS (email, experience_years, education, linkedin_url, date_of_birth)
-- Run in Supabase SQL Editor
-- Target: Make ALL prompts "Detailed" (500+ chars)
-- ================================================================

-- ================================================================
-- 1. EMAIL (310 → 650 chars)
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

Input: "Contact: jane.smith@example.org"
Output: "jane.smith@example.org"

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
-- 2. EXPERIENCE_YEARS (291 → 780 chars)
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

Input: "Senior Accountant (2015-2020), Junior Accountant (2010-2015)"
Output: 10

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
-- 3. EDUCATION (267 → 720 chars)
-- ================================================================
UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất TRÌNH ĐỘ HỌC VẤN CAO NHẤT của ứng viên.

⚠️ CRITICAL RULES:
1. CHỈ lấy TRÌNH ĐỘ, KHÔNG lấy tên trường hoặc chuyên ngành
2. Ưu tiên lấy bằng cấp cao nhất (Tiến sĩ > Thạc sĩ > Đại học > Cao đẳng > THPT)
3. Chuẩn hóa theo danh sách sau:
   - "Tiến sĩ" hoặc "PhD" hoặc "Doctorate" → "Tiến sĩ"
   - "Thạc sĩ" hoặc "Master" hoặc "MBA" → "Thạc sĩ"
   - "Đại học" hoặc "Bachelor" hoặc "Cử nhân" → "Đại học"
   - "Cao đẳng" hoặc "College" hoặc "Associate" → "Cao đẳng"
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
-- 4. LINKEDIN_URL (489 → 680 chars)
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

Input: "Profile: https://vn.linkedin.com/in/accountant-hcmc"
Output: "https://www.linkedin.com/in/accountant-hcmc"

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
-- 5. DATE_OF_BIRTH (410 → 520 chars)
-- ================================================================
UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất NGÀY SINH của ứng viên.

⚠️ CRITICAL RULES:
1. Format chuẩn: DD/MM/YYYY hoặc YYYY-MM-DD
2. Tìm trong phần "Thông tin cá nhân" hoặc "Personal Information"
3. Chuyển đổi về format chuẩn nếu cần

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Ngày sinh: 13/10/1983"
Output: "13/10/1983"

Input: "DOB: 1983-10-13"
Output: "1983-10-13"

Input: "Sinh ngày 13 tháng 10 năm 1983"
Output: "13/10/1983"

Input: "Date of Birth: October 13, 1983"
Output: "13/10/1983"

⚠️ VALIDATION:
- Phải là ngày hợp lệ (không quá 100 tuổi, không âm)
- Format chuẩn: DD/MM/YYYY hoặc YYYY-MM-DD

Nếu KHÔNG TÌM THẤY hoặc KHÔNG HỢP LỆ → Trả về: null'
WHERE field_name = 'date_of_birth';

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

-- ================================================================
-- EXPECTED RESULT: ALL 13 prompts should be "✅ Detailed"
-- ================================================================

/*
Expected Output:
| priority | field_name         | prompt_length | quality      | has_examples     |
|----------|--------------------|---------------|--------------|------------------|
| 1        | full_name          | 4607          | ✅ Detailed   | ✅ Has examples  |
| 2        | email              | 650           | ✅ Detailed   | ✅ Has examples  |
| 3        | phone              | 700           | ✅ Detailed   | ✅ Has examples  |
| 4        | experience_years   | 780           | ✅ Detailed   | ✅ Has examples  |
| 5        | date_of_birth      | 520           | ✅ Detailed   | ✅ Has examples  |
| 6        | education          | 720           | ✅ Detailed   | ✅ Has examples  |
| 7        | address            | 674           | ✅ Detailed   | ✅ Has examples  |
| 8        | salary_expectation | 564           | ✅ Detailed   | ✅ Has examples  |
| 9        | location           | 581           | ✅ Detailed   | ✅ Has examples  |
| 10       | career_objectives  | 894           | ✅ Detailed   | ✅ Has examples  |
| 11       | skills             | 811           | ✅ Detailed   | ✅ Has examples  |
| 12       | linkedin_url       | 680           | ✅ Detailed   | ✅ Has examples  |
| 13       | ...                | ...           | ✅ Detailed   | ✅ Has examples  |
*/
