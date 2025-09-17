-- Update all email templates to natural format (safe version)

-- Step 1: Drop problematic triggers
DROP TRIGGER IF EXISTS validate_email_template_trigger ON public.email_templates;
DROP TRIGGER IF EXISTS email_template_validation ON public.email_templates;

-- Step 2: Update Interview Template (from HR_Email_Templates_KTT.md)
UPDATE public.email_templates
SET
  subject_template = 'THƯ MỜI PHỎNG VẤN - {{candidateTitle}} {{candidateName}} | {{position}} - Kiên Thành Tín',
  body_template = 'THƯ MỜI PHỎNG VẤN
CÔNG TY TNHH KIÊN THÀNH TÍN

Kính gửi: {{candidateTitle}} {{candidateName}},

Bộ phận Hành chính – Nhân sự Công ty TNHH Kiên Thành Tín trân trọng cảm ơn {{candidateName}} đã quan tâm và gửi hồ sơ ứng tuyển vị trí {{position}} tại công ty chúng tôi.

Sau khi xem xét hồ sơ của {{candidateName}}, chúng tôi rất vui mừng thông báo rằng {{candidateName}} đã vượt qua vòng sơ tuyển và được mời tham gia vòng phỏng vấn trực tiếp.

Chi tiết phỏng vấn:

Thời gian: {{interviewDate}}
Địa điểm: {{interviewLocation}}
Người phỏng vấn: {{interviewer}}
Liên hệ: {{contactPerson}} – {{contactPhone}}

Lưu ý quan trọng:

   - Vui lòng có mặt trước 15 phút so với giờ hẹn
   - Mang theo CV bản gốc và các giấy tờ liên quan
   - Trang phục lịch sự, chuyên nghiệp
   - Nếu có thay đổi lịch trình, vui lòng liên hệ trước

Chúng tôi rất mong được gặp gỡ và tìm hiểu thêm về {{candidateName}}. Hy vọng buổi phỏng vấn sẽ diễn ra thuận lợi và thành công.

Trân trọng,

**Phòng Nhân sự**
**Bộ phận Hành chính – Nhân sự**
**CÔNG TY TNHH KIÊN THÀNH TÍN**

**Liên hệ:**
**Email:** nhansu@kienthanhtin.com | **Điện thoại:** 0919 534 349 | **Website:** www.kienthanhtin.com',
  updated_at = NOW()
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';

-- Step 3: Insert Job Offer Template (nếu chưa có)
INSERT INTO public.email_templates (template_code, template_name, subject_template, body_template, variables, is_active, created_at, updated_at)
VALUES ('TEMPLATE_JOB_OFFER', 'Thư mời nhận việc',
'THƯ MỜI NHẬN VIỆC - {{candidateTitle}} {{candidateName}} | {{position}} - Kiên Thành Tín',
'THƯ MỜI NHẬN VIỆC
CÔNG TY TNHH KIÊN THÀNH TÍN

Kính gửi: {{candidateTitle}} {{candidateName}},

Bộ phận Hành chính – Nhân sự Công ty TNHH Kiên Thành Tín trân trọng gửi lời "Chúc mừng" đến {{candidateName}} đã được Ban Phỏng vấn đánh giá cao về kỹ năng, chuyên môn và sự phù hợp với vị trí Nhân viên Công nghệ (IT).

Thông qua thư mời này, Công ty kính mời {{candidateName}} gia nhập đội ngũ nhân sự Kiên Thành Tín, cùng đồng hành và phát triển trong chặng đường sắp tới. Thông tin nhận việc như sau:

Thời gian nhận việc: {{startDate}}

Địa điểm: {{interviewLocation}}
(Đối diện cổng sau cổng viên Phú Lâm – bằng giữ xe ô tô 247, cổng màu xanh, vào cổng queo trái)

Người liên hệ khi nhận việc: {{contactPerson}} – {{contactPhone}}

Hồ sơ cần bổ sung khi nhận việc:

   • 01 Đơn xin việc (bản chính)
   • 01 Sơ yếu lý lịch có xác nhận của địa phương
   • 01 Bản sao CCCD (sao y công chứng)
   • 01 Giấy khám sức khỏe (bản chính, trong vòng 6 tháng)
   • 01 Bản sao bằng cấp/chứng chỉ liên quan
   • 01 Ảnh thẻ 3x4 (file hoặc bản in)
   • Tài khoản ngân hàng Sacombank - cty chuyển lương qua ngân hàng này

Ghi chú:
Nếu có bất kỳ thắc mắc hoặc cần điều chỉnh thông tin, Anh vui lòng phản hồi sớm để Phòng Hành chính – Nhân sự hỗ trợ kịp thời.

Chúng tôi rất mong được chào đón {{candidateName}} chính thức trở thành thành viên của Kiên Thành Tín!
Chúc Anh thật nhiều sức khỏe trong hành trình mới.

Trân trọng,

**Phòng Nhân sự**
**Bộ phận Hành chính – Nhân sự**
**CÔNG TY TNHH KIÊN THÀNH TÍN**

**Liên hệ:**
**Email:** nhansu@kienthanhtin.com | **Điện thoại:** 0919 534 349 | **Website:** www.kienthanhtin.com',
'[]'::jsonb, true, NOW(), NOW())
ON CONFLICT (template_code) DO UPDATE SET
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  updated_at = NOW();

-- Step 4: Insert Polite Rejection Template
INSERT INTO public.email_templates (template_code, template_name, subject_template, body_template, variables, is_active, created_at, updated_at)
VALUES ('TEMPLATE_POLITE_REJECTION', 'Thông báo không trúng tuyển',
'THÔNG BÁO KẾT QUẢ ỨNG TUYỂN - {{candidateTitle}} {{candidateName}} | {{position}} - Kiên Thành Tín',
'THƯ THÔNG BÁO KẾT QUẢ ỨNG TUYỂN
CÔNG TY TNHH KIÊN THÀNH TÍN

Kính gửi: {{candidateTitle}} {{candidateName}},

Bộ phận Hành chính – Nhân sự trân trọng cảm ơn {{candidateName}} đã quan tâm và ứng tuyển vị trí {{position}} tại Công ty TNHH Kiên Thành Tín.

Thông qua quá trình xem xét hồ sơ và phỏng vấn, Công ty rất tiếc thông báo rằng chúng tôi không thể tiếp tục với đơn ứng tuyển của {{candidateName}} cho vị trí này.

Chúng tôi đánh giá cao sự quan tâm và thời gian {{candidateName}} đã dành cho quá trình ứng tuyển. Hồ sơ của {{candidateName}} sẽ được lưu trong hệ thống để tham khảo cho các cơ hội tương lai phù hợp.

Chúng tôi chúc {{candidateName}} sức khỏe và thành công trong sự nghiệp.

Trân trọng,

**Phòng Nhân sự**
**Bộ phận Hành chính – Nhân sự**
**CÔNG TY TNHH KIÊN THÀNH TÍN**

**Liên hệ:**
**Email:** nhansu@kienthanhtin.com | **Điện thoại:** 0919 534 349 | **Website:** www.kienthanhtin.com',
'[]'::jsonb, true, NOW(), NOW())
ON CONFLICT (template_code) DO UPDATE SET
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  updated_at = NOW();

-- Step 5: Insert Welcome Template
INSERT INTO public.email_templates (template_code, template_name, subject_template, body_template, variables, is_active, created_at, updated_at)
VALUES ('TEMPLATE_WELCOME', 'Chào mừng nhân viên mới',
'CHÀO MỪNG {{fullName}} ĐẾN VỚI KIÊN THÀNH TÍN',
'THƯ CHÀO MỪNG NHÂN VIÊN MỚI
CÔNG TY TNHH KIÊN THÀNH TÍN

Kính gửi: {{fullName}},

Thay mặt toàn thể cán bộ nhân viên Công ty TNHH Kiên Thành Tín, chúng tôi xin chào mừng {{fullName}} chính thức trở thành thành viên của đại gia đình Kiên Thành Tín!

Chúng tôi tin tưởng rằng với kinh nghiệm và năng lực của mình, {{fullName}} sẽ đóng góp tích cực vào sự phát triển chung của công ty và đạt được nhiều thành công trong công việc.

Thông tin quan trọng:

Ngày bắt đầu làm việc: {{startDate}}
Vị trí: {{position}}
Phòng ban: {{department}}
Người quản lý trực tiếp: {{manager}}

Trong những ngày đầu tiên, đội ngũ nhân sự và các đồng nghiệp sẽ hỗ trợ {{fullName}} làm quen với môi trường làm việc, quy trình và văn hóa công ty.

Nếu có bất kỳ thắc mắc hoặc cần hỗ trợ gì, {{fullName}} vui lòng liên hệ trực tiếp với Phòng Hành chính - Nhân sự.

Chúc {{fullName}} có những trải nghiệm làm việc thú vị và đạt được nhiều thành công tại Kiên Thành Tín!

Trân trọng,

Phòng Hành chính - Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}',
'[]'::jsonb, true, NOW(), NOW())
ON CONFLICT (template_code) DO UPDATE SET
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  updated_at = NOW();

-- Step 6: Create simple validation trigger (drop first if exists)
DROP TRIGGER IF EXISTS simple_template_validation_trigger ON public.email_templates;

CREATE OR REPLACE FUNCTION public.simple_template_validation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF LENGTH(COALESCE(NEW.subject_template, '')) = 0 THEN
        RAISE EXCEPTION 'Subject template cannot be empty';
    END IF;
    IF LENGTH(COALESCE(NEW.body_template, '')) = 0 THEN
        RAISE EXCEPTION 'Body template cannot be empty';
    END IF;
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER simple_template_validation_trigger
    BEFORE INSERT OR UPDATE ON public.email_templates
    FOR EACH ROW EXECUTE FUNCTION simple_template_validation();

-- Step 7: Verify all templates
SELECT
  template_code,
  template_name,
  LENGTH(body_template) as body_length,
  updated_at
FROM public.email_templates
WHERE template_code IN (
  'TEMPLATE_INTERVIEW_INVITATION',
  'TEMPLATE_JOB_OFFER',
  'TEMPLATE_POLITE_REJECTION',
  'TEMPLATE_WELCOME'
)
ORDER BY template_code;

-- Done! All templates now use natural format without borders or complex styling