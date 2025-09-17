-- Fix corrupted TEMPLATE_INTERVIEW_INVITATION in database
-- The template was truncated and corrupted, causing emails to be cut short

UPDATE public.email_templates
SET
  subject_template = 'THƯ MỜI PHỎNG VẤN - {{candidateTitle}} {{candidateName}} | {{position}} - Kiên Thành Tín',
  body_template = 'THƯ MỜI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════
CÔNG TY TNHH KIÊN THÀNH TÍN

Thân gửi {{candidateTitle}} {{candidateName}},

Công ty TNHH KIÊN THÀNH TÍN trân trọng gửi lời chào đến {{candidateTitle}}.
Chúng tôi gửi lời cảm ơn đến {{candidateTitle}} vì sự quan tâm và thời gian {{candidateTitle}} đã dành cho việc ứng tuyển vào vị trí {{position}} tại công ty chúng tôi.

THÔNG TIN BUỔI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════
• Vị trí tuyển dụng: {{position}}
• Thời gian: {{interviewTime}}, ngày {{interviewDate}}
• Địa điểm: {{interviewLocation}}
• Người phỏng vấn: {{interviewer}}

HƯỚNG DẪN ĐẾN ĐỊA ĐIỂM:
════════════════════════════════════════════════════════════════════════════════
{{interviewLocation}}
(Đối diện cổng sau công viên Phú Lâm – phía trước cổng có bảng giữ xe ô tô 24/7, cổng màu xanh, vào cổng quẹo trái ngay)

VUI LÒNG XÁC NHẬN THAM DỰ
{{candidateTitle}} vui lòng xác nhận lại thời gian tham dự qua email này để chúng tôi có thể chuẩn bị tốt nhất cho buổi phỏng vấn.

LIÊN HỆ HỖ TRỢ:
════════════════════════════════════════════════════════════════════════════════
Nếu {{candidateTitle}} có bất kỳ thay đổi nào hoặc cần hỗ trợ thêm, vui lòng liên hệ với {{contactPerson}} theo số điện thoại {{contactPhone}}

CHÚC {{candidateTitle}} MỘT BUỔI PHỎNG VẤN SUÔN SẺ VÀ THÀNH CÔNG!

Trân trọng,

{{hrManagerName}}, {{hrManagerTitle}}
Bộ phận Hành chính – Nhân sự
{{companyName}}

════════════════════════════════════════════════════════════════════════════════
Chúng tôi rất mong được gặp bạn!
Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}',
  updated_at = NOW(),
  content_hash = MD5(body_template)
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';

-- Verify the fix
SELECT template_code, LENGTH(body_template) as content_length,
       SUBSTRING(body_template, 1, 100) as content_preview
FROM public.email_templates
WHERE template_code = 'TEMPLATE_INTERVIEW_INVITATION';