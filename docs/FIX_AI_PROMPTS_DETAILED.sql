-- ================================================================
-- FIX: Update AI prompts với instructions CHI TIẾT HƠN
-- Vấn đề: Prompts hiện tại quá ngắn → AI không hiểu → Extract sai
-- Giải pháp: Update prompts với examples cụ thể
-- ================================================================

-- 1. Fix PHONE prompt (CHI TIẾT)
UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất SỐ ĐIỆN THOẠI của ứng viên từ CV.

⚠️ CRITICAL RULES:
1. ĐÚNG ĐỊNH DẠNG Việt Nam: 0xxxxxxxxx (10 số) hoặc +84xxxxxxxxx
2. Loại bỏ ký tự đặc biệt: dấu cách, dấu chấm, dấu gạch ngang
3. CHỈ lấy 1 số điện thoại CHÍNH (ưu tiên số đầu tiên)
4. KHÔNG lấy số điện thoại của người tham chiếu/công ty

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Điện thoại: 0932.790.890"
Output: "0932790890"

Input: "SĐT: 090-123-4567"
Output: "0901234567"

Input: "Phone: +84 901 234 567"
Output: "+84901234567"

⚠️ TRÁNH LẤY NHẦM:
- Số điện thoại công ty cũ
- Số điện thoại người tham chiếu (References)
- Số fax

Trả về CHÍNH XÁC số trong CV, loại bỏ ký tự đặc biệt.
Nếu KHÔNG TÌM THẤY → Trả về: null'
WHERE field_name = 'phone';

-- 2. Fix ADDRESS prompt (CHI TIẾT)
UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất ĐỊA CHỈ HIỆN TẠI của ứng viên.

⚠️ CRITICAL RULES:
1. Tìm trong phần "Thông tin cá nhân" hoặc "Personal Information"
2. Lấy địa chỉ ĐẦY ĐỦ: số nhà, đường, phường/xã, quận/huyện, thành phố
3. KHÔNG lấy địa chỉ công ty cũ (Work History)
4. KHÔNG lấy địa chỉ trong phần References

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Địa chỉ: 123 Nguyễn Văn Linh, P. Tân Thuận Đông, Q.7, TP.HCM"
Output: "123 Nguyễn Văn Linh, P. Tân Thuận Đông, Q.7, TP.HCM"

Input: "Nơi ở hiện tại: Quận 1, Hồ Chí Minh"
Output: "Quận 1, Hồ Chí Minh"

⚠️ TRÁNH LẤY NHẦM:
- Địa chỉ công ty: "Làm việc tại: 456 ABC Street" ✗
- Địa chỉ người tham chiếu ✗

Nếu KHÔNG TÌM THẤY → Trả về: null'
WHERE field_name = 'address';

-- 3. Fix DATE_OF_BIRTH prompt (CHI TIẾT)
UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất NGÀY SINH của ứng viên.

⚠️ CRITICAL RULES:
1. Format chuẩn: DD/MM/YYYY hoặc YYYY-MM-DD
2. Tìm trong phần "Thông tin cá nhân"
3. Chuyển đổi về format chuẩn nếu cần

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Ngày sinh: 13/10/1983"
Output: "13/10/1983"

Input: "DOB: 1983-10-13"
Output: "1983-10-13"

Input: "Sinh ngày 13 tháng 10 năm 1983"
Output: "13/10/1983"

Nếu KHÔNG TÌM THẤY → Trả về: null'
WHERE field_name = 'date_of_birth';

-- 4. Fix SKILLS prompt (CHI TIẾT)
UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất TẤT CẢ KỸ NĂNG của ứng viên từ CV.

⚠️ CRITICAL RULES:
1. Kỹ năng bao gồm:
   - Technical skills (Excel, Word, SAP, ERP...)
   - Soft skills (Teamwork, Communication...)
   - Languages (Tiếng Anh, Tiếng Trung...)
   - Certifications (CPA, ACCA, PMP...)

2. Trả về dạng ARRAY: ["skill1", "skill2", "skill3"]
3. Mỗi skill là 1 string NGẮN GỌN (2-5 từ)
4. KHÔNG trả về mô tả dài

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Kỹ năng: Excel, Word, Kế toán, Thuế, Tiếng Anh giao tiếp"
Output: ["Excel", "Word", "Kế toán", "Thuế", "Tiếng Anh giao tiếp"]

Input: "Skills:
- Proficient in Microsoft Office
- Accounting: General Ledger, AP/AR
- Languages: English (fluent), Chinese (basic)"
Output: ["Microsoft Office", "General Ledger", "AP/AR", "English", "Chinese"]

Nếu KHÔNG TÌM THẤY → Trả về: []'
WHERE field_name = 'skills';

-- 5. Fix LOCATION prompt (CHI TIẾT)
UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất ĐỊA ĐIỂM LÀM VIỆC MONG MUỐN của ứng viên.

⚠️ CRITICAL RULES:
1. Tìm các từ khóa: "nơi làm việc", "địa điểm mong muốn", "location preference"
2. Ưu tiên lấy thành phố/tỉnh (TP.HCM, Hà Nội, Đà Nẵng...)
3. KHÔNG lấy địa chỉ hiện tại (current address)
4. KHÔNG lấy địa chỉ công ty cũ

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Mong muốn làm việc tại TP.HCM hoặc Hà Nội"
Output: "TP.HCM"

Input: "Location: Ho Chi Minh City, Vietnam"
Output: "Ho Chi Minh City"

Input: "Sẵn sàng làm việc tại: Tất cả các quận TP.HCM"
Output: "TP.HCM"

Nếu KHÔNG TÌM THẤY → Trả về: null'
WHERE field_name = 'location';

-- 6. Fix CAREER_OBJECTIVES prompt (CHI TIẾT)
UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất MỤC TIÊU NGHỀ NGHIỆP / TÓM TẮT BẢN THÂN của ứng viên.

⚠️ CRITICAL RULES:
1. Tìm phần: "Mục tiêu", "Objective", "Career Goal", "Summary", "Tóm tắt"
2. Lấy 2-3 câu TÓM TẮT (không quá 200 từ)
3. Bao gồm: vị trí mong muốn, kinh nghiệm chính, điểm mạnh
4. KHÔNG lấy toàn bộ CV

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Mục tiêu nghề nghiệp: Tìm kiếm vị trí Kế toán trưởng tại công ty ổn định với mức lương cạnh tranh. Có hơn 15 năm kinh nghiệm trong lĩnh vực kế toán, tài chính."
Output: "Tìm kiếm vị trí Kế toán trưởng tại công ty ổn định. Hơn 15 năm kinh nghiệm trong lĩnh vực kế toán, tài chính."

Input: "Summary: Senior Accountant with 10+ years experience in manufacturing industry. Expert in SAP, financial reporting, tax compliance."
Output: "Senior Accountant với 10+ năm kinh nghiệm. Chuyên môn: SAP, financial reporting, tax compliance."

Nếu KHÔNG TÌM THẤY → Trả về: null'
WHERE field_name = 'career_objectives';

-- 7. Fix LINKEDIN_URL prompt (CHI TIẾT)
UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất LINKEDIN URL của ứng viên.

⚠️ CRITICAL RULES:
1. Tìm link có chứa "linkedin.com"
2. Phải là full URL: https://www.linkedin.com/in/username
3. CHỈ lấy LinkedIn của ỨNG VIÊN (không phải của người khác)

📌 VÍ DỤ INPUT/OUTPUT:
Input: "LinkedIn: https://www.linkedin.com/in/chau-van-len"
Output: "https://www.linkedin.com/in/chau-van-len"

Input: "Profile: linkedin.com/in/john-smith"
Output: "https://www.linkedin.com/in/john-smith"

Nếu KHÔNG TÌM THẤY → Trả về: null'
WHERE field_name = 'linkedin_url';

-- 8. Fix SALARY_EXPECTATION prompt (CHI TIẾT)
UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất MỨC LƯƠNG MONG MUỐN của ứng viên (VNĐ/tháng).

⚠️ CRITICAL RULES:
1. Tìm các từ khóa: "mức lương", "lương mong muốn", "expected salary"
2. CHỈ lấy SỐ (không có text, không có ký tự)
3. Nếu có "triệu" → nhân với 1,000,000
4. Nếu có khoảng lương (15-20 triệu) → lấy giá trị CAO NHẤT (20 triệu)

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Mức lương mong muốn: 15-20 triệu VNĐ/tháng"
Output: 20000000

Input: "Expected Salary: 15,000,000 VND"
Output: 15000000

Input: "Lương: 18 triệu"
Output: 18000000

Nếu KHÔNG TÌM THẤY hoặc "Thỏa thuận" → Trả về: 0'
WHERE field_name = 'salary_expectation';

-- ================================================================
-- VERIFICATION: Check updated prompts
-- ================================================================
SELECT
  field_name,
  LENGTH(prompt_template) as prompt_length,
  CASE
    WHEN LENGTH(prompt_template) > 500 THEN '✅ Detailed'
    WHEN LENGTH(prompt_template) > 200 THEN '⚠️ Medium'
    ELSE '❌ Too short'
  END as quality
FROM ai_extraction_prompts
ORDER BY priority;

-- Expected: All prompts should be "Detailed" (> 500 chars)
