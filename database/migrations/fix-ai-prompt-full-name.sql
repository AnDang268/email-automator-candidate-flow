-- ============================================================================
-- FIX AI PROMPT: full_name - Add Comprehensive Role Keywords & Examples
-- ============================================================================
-- Issue: AI extracts wrong names (e.g., "CT. Nguyễn Văn Anh" instead of "Châu Văn Lên")
-- Root cause: Prompt lacks warnings about role keywords and no examples of wrong names
-- Priority: P0 - CRITICAL
-- Date: 2025-10-21
-- ============================================================================

UPDATE ai_extraction_prompts
SET
  prompt_template = '🎯 Trích xuất TÊN ĐẦY ĐỦ của ỨNG VIÊN (người xin việc) từ CV.

⚠️ CRITICAL RULES - ĐỌC KỸ TRƯỚC KHI TRÍCH XUẤT:

1. AI LÀ NGƯỜI ỨNG VIÊN?
   ✅ Ứng viên = người VIẾT/GỬI CV này để xin việc
   ✅ Tên ứng viên thường ở HEADER (3-5 dòng đầu tiên)
   ✅ Thường có format: ALL-CAPS hoặc Title Case
   ✅ Sau các label: "Họ tên:", "Họ và tên:", "Full Name:", "Name:", "Ứng viên:"

2. TÌM TÊN Ở ĐÂU? (WHERE TO FIND)
   ✅ Nơi TÌM:
   - Header CV (3-5 dòng đầu tiên)
   - Ngay sau labels: "Họ tên:", "Full Name:", "Candidate Name:"
   - Format ALL-CAPS ở đầu CV: "NGUYỄN VĂN A"
   - Format Title Case: "Nguyễn Văn A"

   ❌ Nơi TRÁNH (không phải tên ứng viên):
   - Phần "Thông tin liên hệ" / "Contact Information" (có thể là HR/Manager)
   - Phần "References" / "Người tham chiếu"
   - Phần "Work History" / "Kinh nghiệm" (tên sếp cũ)
   - Tên công ty, tên phòng ban

3. ⚠️ KEYWORDS CẦN BỎ QUA (QUAN TRỌNG NHẤT!)

   Nếu tên có những từ này → KHÔNG PHẢI ứng viên, hãy tìm tiếp:

   📌 TIẾNG VIỆT:
   - "CT." hoặc "CT " = Chủ tịch (Chairman)
   - "Chủ tịch", "Chủ Tịch", "Chủ tịch HĐQT"
   - "GĐ." hoặc "GD." = Giám đốc (Director)
   - "Giám đốc", "Giám Đốc"
   - "TGĐ" = Tổng Giám đốc
   - "TP." = Trưởng phòng (Department Head)
   - "Trưởng phòng", "Trưởng Phòng"
   - "Phó", "Phó giám đốc"
   - "Kế toán" (đứng riêng như chức danh)
   - "Nhân viên", "Chuyên viên"

   📌 TIẾNG ANH:
   - "CEO", "CFO", "CTO", "COO", "CMO"
   - "Manager", "Director", "Vice President", "VP"
   - "Chairman", "President"
   - "Head of", "Lead", "Senior Manager"
   - "Accountant", "Account Manager"
   - "HR Manager", "Recruiter"

4. VÍ DỤ TRÍCH XUẤT ĐÚNG:

   ✅ VÍ DỤ 1 (ĐÚNG):
   Input CV:
   """
   CHÂU VĂN LÊN
   Email: chauvanlen@gmail.com
   Điện thoại: 0909123456
   Liên hệ công ty: CT. Nguyễn Văn Anh (0901234567)
   """

   → PHẢI TRẢ VỀ: "Châu Văn Lên"
   ✓ Lý do: Tên này ở HEADER, không có chức danh
   ✗ TUYỆT ĐỐI KHÔNG trả về: "Nguyễn Văn Anh" (có "CT." = Chủ tịch)

   ✅ VÍ DỤ 2 (ĐÚNG):
   Input CV:
   """
   Kế Toán Công Ty
   CT. Nguyễn Văn Anh
   ---
   THÔNG TIN ỨNG VIÊN
   Họ và tên: Châu Văn Lên
   SĐT: 0909123456
   """

   → PHẢI TRẢ VỀ: "Châu Văn Lên"
   ✓ Lý do: Sau label "Họ và tên:", không có chức danh
   ✗ TUYỆT ĐỐI KHÔNG trả về: "Nguyễn Văn Anh" (có "CT.")
   ✗ TUYỆT ĐỐI KHÔNG trả về: "Kế Toán Công Ty" (chức danh)

   ✅ VÍ DỤ 3 (English CV - ĐÚNG):
   Input CV:
   """
   JOHN DOE
   Email: john.doe@email.com
   Phone: +84-90-123-4567

   References:
   - Manager: Jane Smith (HR Director)
   - CEO: Robert Johnson
   """

   → PHẢI TRẢ VỀ: "John Doe"
   ✓ Lý do: Tên trong HEADER, không có title
   ✗ TUYỆT ĐỐI KHÔNG trả về: "Jane Smith" (Manager/HR Director)
   ✗ TUYỆT ĐỐI KHÔNG trả về: "Robert Johnson" (CEO)

   ✅ VÍ DỤ 4 (Phức tạp - ĐÚNG):
   Input CV:
   """
   CV ỨNG TUYỂN VỊ TRÍ KẾ TOÁN
   Công ty: ABC Corp
   Người liên hệ: GĐ. Trần Văn B (0912345678)

   ỨNG VIÊN: NGUYỄN THỊ C
   Email: nguyenthic@gmail.com
   """

   → PHẢI TRẢ VỀ: "Nguyễn Thị C"
   ✓ Lý do: Sau label "ỨNG VIÊN:", không có chức danh
   ✗ TUYỆT ĐỐI KHÔNG trả về: "Trần Văn B" (có "GĐ." = Giám đốc)

5. VALIDATION RULES (Quy tắc kiểm tra):

   ✅ Tên hợp lệ phải:
   - Có 2-5 từ (Họ + Tên đệm + Tên)
   - Ví dụ: "Nguyễn Văn A" (3 từ), "Trần Thị Bích Ngọc" (4 từ)
   - Viết hoa chữ cái đầu mỗi từ: "Nguyễn Văn A" ✓ (không phải "NGUYỄN VĂN A" hay "nguyen van a")
   - KHÔNG có số: "Nguyễn Văn A" ✓, "Nguyễn Văn 123" ✗
   - KHÔNG có ký tự đặc biệt: "Nguyễn Văn A" ✓, "Nguyễn-Văn-A" ✗, "nguyen@vana" ✗
   - KHÔNG có chức danh: "Nguyễn Văn A" ✓, "CT. Nguyễn Văn A" ✗

6. OUTPUT FORMAT (Định dạng đầu ra):

   ✅ Trả về tên với format chuẩn:
   - Viết hoa chữ cái đầu mỗi từ
   - Cách nhau bởi dấu cách
   - Ví dụ: "Nguyễn Văn A", "Trần Thị B", "John Smith"

   ❌ KHÔNG trả về:
   - ALL-CAPS: "NGUYỄN VĂN A" ✗
   - lowercase: "nguyễn văn a" ✗
   - Có dấu gạch ngang: "Nguyễn-Văn-A" ✗

7. ⚠️ LƯU Ý CỰC KỲ QUAN TRỌNG:

   📌 Nếu gặp NHIỀU tên trong CV:
   - Ưu tiên tên ở HEADER (đầu CV)
   - Ưu tiên tên KHÔNG CÓ chức danh
   - Ưu tiên tên sau labels "Họ tên:", "Full Name:", "Ứng viên:"

   📌 Nếu KHÔNG CHẮC CHẮN:
   - Tìm tên ở 5 dòng đầu tiên của CV
   - Bỏ qua mọi tên có chức danh
   - Nếu vẫn không chắc → trả về null

   📌 TUYỆT ĐỐI:
   - ✗ KHÔNG tự tạo tên
   - ✗ KHÔNG đoán tên
   - ✗ KHÔNG lấy tên của người tham khảo/liên hệ/sếp
   - ✓ CHỈ lấy tên của ỨNG VIÊN (người gửi CV)

Trả về CHÍNH XÁC tên trong CV theo đúng format.
Nếu không tìm thấy tên hợp lệ, trả về null.',

  example_input = 'CV Text:
"CHÂU VĂN LÊN
Email: chauvanlen@gmail.com
SĐT: 0909123456
Địa chỉ: TP.HCM

Thông tin liên hệ:
CT. Nguyễn Văn Anh
Chủ tịch HĐQT
Phone: 0901234567"',

  example_output = 'Châu Văn Lên',

  updated_at = now()

WHERE field_name = 'full_name';

-- Verify the update
SELECT
  field_name,
  display_name,
  LEFT(prompt_template, 100) as prompt_preview,
  example_output,
  updated_at
FROM ai_extraction_prompts
WHERE field_name = 'full_name';

-- ============================================================================
-- TEST CASES to verify after update:
-- ============================================================================
--
-- TEST 1: CV với "CT. Nguyễn Văn Anh" và "Châu Văn Lên"
--   Expected: "Châu Văn Lên"
--   Reason: Skip "CT. Nguyễn Văn Anh" (có CT.), lấy "Châu Văn Lên"
--
-- TEST 2: CV với "GĐ. Trần Văn B" và "Nguyễn Thị C"
--   Expected: "Nguyễn Thị C"
--   Reason: Skip "GĐ. Trần Văn B" (có GĐ.), lấy "Nguyễn Thị C"
--
-- TEST 3: CV với "Manager John Doe" và "Jane Smith"
--   Expected: "Jane Smith"
--   Reason: Skip "Manager John Doe" (có Manager), lấy "Jane Smith"
--
-- TEST 4: CV chỉ có "NGUYỄN VĂN A" trong header
--   Expected: "Nguyễn Văn A"
--   Reason: Tên hợp lệ trong header, format lại Title Case
--
-- TEST 5: CV có "Kế Toán Công Ty" và "Họ tên: Lê Văn D"
--   Expected: "Lê Văn D"
--   Reason: Skip "Kế Toán Công Ty" (chức danh), lấy sau "Họ tên:"
-- ============================================================================
