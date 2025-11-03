-- =====================================================
-- Migration: Improve AI Prompts for Complex Layout CVs
-- Purpose: Handle 2-column CVs like "BẠCH THỊ TÚ VÂN - AC.pdf"
-- Date: 2025-11-03
-- =====================================================

-- ============================================
-- PART 1: Improve full_name prompt
-- ============================================
UPDATE ai_extraction_prompts
SET
  prompt_template =
'Trích xuất TÊN ĐẦY ĐỦ của ứng viên từ CV.

⚠️ QUAN TRỌNG - CV 2 CỘT:
- Tên thường ở ĐẦU CV, có thể ở cột trái, giữa, hoặc đầu trang
- Tên thường viết HOA hoặc in đậm, font size lớn
- Tên có 2-5 từ (VD: NGUYỄN VĂN AN, BẠCH THỊ TÚ VÂN, LÊ MINH HOÀNG)
- Tên thường xuất hiện TRƯỚC vị trí công việc

❌ TUYỆT ĐỐI KHÔNG LẤY:
- Tên công ty (VD: "CÔNG TY CP TRUYỀN THÔNG", "DG MEDIA", "LINH SAN")
- Vị trí công việc (VD: "CONTENT MARKETING", "GIÁM ĐỐC", "MARKETING MANAGER")
- Tên trường học (VD: "ĐẠI HỌC SÀI GÒN", "TRƯỜNG ĐH KINH TẾ")
- Tên bộ phận (VD: "PHÒNG NHÂN SỰ", "BỘ PHẬN MARKETING")

🔍 CÁCH PHÂN BIỆT:
- Tên người: 2-5 từ, viết hoa toàn bộ hoặc chữ cái đầu
- Tên công ty: Thường có "CÔNG TY", "CP", "TNHH", "Ltd", "Corp"
- Vị trí: Thường là 1-3 từ mô tả công việc (Marketing, Manager, Developer...)

✅ VÍ DỤ ĐÚNG:
- "Nguyễn Văn An"
- "BẠCH THỊ TÚ VÂN"
- "Lê Minh Hoàng"

✅ CHỈ TRẢ VỀ: Họ và tên đầy đủ của ứng viên (không bao gồm vị trí, công ty)',
  updated_at = NOW()
WHERE field_name = 'full_name';

-- ============================================
-- PART 2: Improve phone prompt
-- ============================================
UPDATE ai_extraction_prompts
SET
  prompt_template =
'Trích xuất SỐ ĐIỆN THOẠI của ứng viên từ CV.

📱 FORMAT VIỆT NAM:
- 10 chữ số bắt đầu bằng 0
- Các format hợp lệ:
  • 0901234567 (không dấu)
  • 090.123.4567 (dấu chấm)
  • 090-123-4567 (dấu gạch)
  • 090 123 4567 (khoảng trắng)
  • +84 90 123 4567 (mã quốc gia)

⚠️ TUYỆT ĐỐI KHÔNG NHẦM VỚI:
- Ngày sinh (VD: 06.01.1999) → Có 4 chữ số cuối là năm
- Năm tốt nghiệp (VD: 2017 - 2021)
- Mã zip code
- Số nhà trong địa chỉ (VD: 123 Đường ABC)
- GPA (VD: 3.18/4.0)

🔍 CÁCH PHÂN BIỆT:
- Số điện thoại: 10 chữ số, bắt đầu 0
- Ngày sinh: dd.mm.yyyy (VD: 06.01.1999)
- Năm: 4 chữ số (VD: 2021, 2017-2021)

✅ VÍ DỤ ĐÚNG:
- "0901234567"
- "037.685.3930"
- "+84 37 685 3930"

❌ VÍ DỤ SAI:
- "06.01.1999" (đây là ngày sinh)
- "2017" (đây là năm)

✅ CHỈ TRẢ VỀ: Số điện thoại 10 chữ số (loại bỏ dấu chấm, gạch, khoảng trắng)',
  updated_at = NOW()
WHERE field_name = 'phone';

-- ============================================
-- PART 3: Improve email prompt
-- ============================================
UPDATE ai_extraction_prompts
SET
  prompt_template =
'Trích xuất EMAIL của ứng viên từ CV.

📧 FORMAT: name@domain.com

⚠️ QUAN TRỌNG:
- Email thường ở đầu CV, gần số điện thoại
- Ưu tiên email CÁ NHÂN (gmail, yahoo, outlook, hotmail)
- Nếu có nhiều email → lấy email cá nhân, không lấy email công ty

🔍 EMAIL CÁ NHÂN:
- @gmail.com
- @yahoo.com
- @outlook.com
- @hotmail.com

🏢 EMAIL CÔNG TY (ưu tiên thấp hơn):
- @company.com
- @ten-cong-ty.vn

✅ VÍ DỤ ĐÚNG:
- "bachtuvan.0109@gmail.com"
- "nguyenvanan@yahoo.com"

✅ CHỈ TRẢ VỀ: Địa chỉ email hợp lệ (ưu tiên email cá nhân)',
  updated_at = NOW()
WHERE field_name = 'email';

-- ============================================
-- PART 4: Improve birthday prompt
-- ============================================
UPDATE ai_extraction_prompts
SET
  prompt_template =
'Trích xuất NGÀY SINH của ứng viên từ CV.

📅 FORMAT:
- dd/mm/yyyy (VD: 06/01/1999)
- dd.mm.yyyy (VD: 06.01.1999)
- dd-mm-yyyy (VD: 06-01-1999)
- Văn bản: "Ngày sinh: 6 tháng 1 năm 1999"

⚠️ TUYỆT ĐỐI KHÔNG NHẦM VỚI:
- Số điện thoại (VD: 037.685.3930) → Bắt đầu bằng 0, có 10 chữ số
- Năm tốt nghiệp (VD: 2017-2021)
- Ngày tháng trong kinh nghiệm làm việc

🔍 CÁCH PHÂN BIỆT:
- Ngày sinh: Có 3 phần (ngày.tháng.năm), năm thường 1980-2005
- Số điện thoại: 10 chữ số liên tục, bắt đầu 0
- Năm học: Chỉ có 4 chữ số hoặc khoảng năm (2017-2021)

✅ VÍ DỤ ĐÚNG:
- "06/01/1999"
- "06.01.1999"
- "6 tháng 1 năm 1999"

❌ VÍ DỤ SAI:
- "037.685.3930" (đây là số điện thoại)
- "2017-2021" (đây là năm học)

✅ CHỈ TRẢ VỀ: Ngày sinh theo format dd/mm/yyyy',
  updated_at = NOW()
WHERE field_name = 'birthday';

-- ============================================
-- PART 5: Improve position/current_position prompt
-- ============================================
UPDATE ai_extraction_prompts
SET
  prompt_template =
'Trích xuất VỊ TRÍ CÔNG VIỆC MỤC TIÊU của ứng viên từ CV.

🎯 VỊ TRÍ THƯỜNG Ở ĐÂU:
- Ngay dưới tên ứng viên (đầu CV)
- Trong phần "Mục tiêu nghề nghiệp"
- Trong phần "Objective" hoặc "Career Goal"

⚠️ KHÔNG NHẦM VỚI:
- Tên ứng viên (VD: "BẠCH THỊ TÚ VÂN")
- Vị trí hiện tại/cũ ở công ty cũ (lấy ở phần kinh nghiệm)
- Tên công ty

🔍 VÍ DỤ VỊ TRÍ:
- "Content Marketing"
- "Marketing Manager"
- "Frontend Developer"
- "Sales Executive"
- "HR Specialist"

✅ CHỈ TRẢ VỀ: Vị trí công việc mục tiêu (1-4 từ)',
  updated_at = NOW()
WHERE field_name = 'current_position';

-- ============================================
-- PART 6: Add new prompt for CV layout detection
-- ============================================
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
  'cv_layout_type',
  'Loại layout CV',
  'string',
  false,
  0, -- Lowest priority, just for debugging
  'Phân tích layout của CV này.

CHỈ TRẢ VỀ MỘT TRONG CÁC GIÁ TRỊ SAU:
- "single_column" - CV 1 cột đơn giản
- "two_column" - CV 2 cột (thông tin cá nhân bên trái, nội dung bên phải)
- "multi_column" - CV nhiều cột phức tạp
- "creative" - CV thiết kế sáng tạo

Dựa vào:
- Thứ tự xuất hiện của thông tin
- Xem có nhiều section song song không
- CV 2 cột thường có: Thông tin cá nhân/Kỹ năng bên trái, Kinh nghiệm bên phải',
  'CV có layout 2 cột với ảnh và thông tin liên hệ bên trái, kinh nghiệm bên phải',
  'two_column'
) ON CONFLICT (field_name) DO UPDATE SET
  prompt_template = EXCLUDED.prompt_template,
  updated_at = NOW();

-- ============================================
-- VERIFICATION
-- ============================================
-- Check updated prompts
SELECT
  field_name,
  display_name,
  LEFT(prompt_template, 100) as prompt_preview,
  updated_at
FROM ai_extraction_prompts
WHERE field_name IN ('full_name', 'phone', 'email', 'birthday', 'current_position', 'cv_layout_type')
ORDER BY priority;

-- Log migration
DO $$
BEGIN
  RAISE NOTICE '✅ Migration completed: Improved AI prompts for complex layout CVs';
  RAISE NOTICE '📋 Updated prompts for: full_name, phone, email, birthday, current_position';
  RAISE NOTICE '🆕 Added new prompt: cv_layout_type';
  RAISE NOTICE '🎯 Target: Handle 2-column CVs like "BẠCH THỊ TÚ VÂN - AC.pdf"';
END $$;
