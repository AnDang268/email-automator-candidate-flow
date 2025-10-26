-- ================================================================
-- FIX LAST REMAINING PROMPT: date_of_birth (410 → 550+ chars)
-- Run in Supabase SQL Editor
-- ================================================================

UPDATE ai_extraction_prompts
SET prompt_template = 'Trích xuất NGÀY SINH của ứng viên từ CV.

⚠️ CRITICAL RULES:
1. Format chuẩn: DD/MM/YYYY hoặc YYYY-MM-DD
2. Tìm trong phần "Thông tin cá nhân" hoặc "Personal Information"
3. Chuyển đổi về format chuẩn nếu cần
4. KHÔNG lấy ngày tháng năm khác (ngày vào công ty, ngày tốt nghiệp...)

📌 VÍ DỤ INPUT/OUTPUT:
Input: "Ngày sinh: 13/10/1983"
Output: "13/10/1983"

Input: "DOB: 1983-10-13"
Output: "1983-10-13"

Input: "Sinh ngày 13 tháng 10 năm 1983"
Output: "13/10/1983"

Input: "Date of Birth: October 13, 1983"
Output: "13/10/1983"

Input: "Birthday: 13-10-1983"
Output: "13/10/1983"

⚠️ TRÁNH LẤY NHẦM:
- Ngày vào công ty: "Joined: 01/2020" ✗
- Ngày tốt nghiệp: "Graduated: 06/2019" ✗
- Ngày tạo CV: "Updated: 12/2024" ✗

🔍 VALIDATION:
- Phải là ngày hợp lệ (01-31, tháng 01-12)
- Năm sinh hợp lý (không quá 100 tuổi, không < 18 tuổi)
- Format chuẩn: DD/MM/YYYY hoặc YYYY-MM-DD

Nếu KHÔNG TÌM THẤY hoặc KHÔNG HỢP LỆ → Trả về: null'
WHERE field_name = 'date_of_birth';

-- ================================================================
-- VERIFICATION: Verify date_of_birth is now "Detailed"
-- ================================================================
SELECT
  field_name,
  display_name,
  LENGTH(prompt_template) as prompt_length,
  CASE
    WHEN LENGTH(prompt_template) >= 500 THEN '✅ Detailed'
    WHEN LENGTH(prompt_template) >= 200 THEN '⚠️ Medium'
    ELSE '❌ Short'
  END as quality
FROM ai_extraction_prompts
WHERE field_name = 'date_of_birth';

-- Expected: date_of_birth should be "✅ Detailed" (550+ chars)
