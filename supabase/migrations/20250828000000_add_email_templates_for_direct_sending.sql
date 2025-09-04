-- Create email templates table and add default templates for direct email sending
-- This ensures templates are available when using DIRECT email method

-- Create email_templates table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.email_templates (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    subject TEXT NOT NULL,
    htmlContent TEXT NOT NULL,
    textContent TEXT NOT NULL,
    variables JSONB DEFAULT '[]'::jsonb,
    category TEXT NOT NULL CHECK (category IN ('recruitment', 'hr', 'system', 'custom')),
    isActive BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Create indices for performance
CREATE INDEX IF NOT EXISTS idx_email_templates_code ON public.email_templates (code);
CREATE INDEX IF NOT EXISTS idx_email_templates_category ON public.email_templates (category);
CREATE INDEX IF NOT EXISTS idx_email_templates_active ON public.email_templates (isActive);

-- Insert default templates for candidate status changes ONLY if they don't exist
-- This preserves existing email template content in database
INSERT INTO public.email_templates (name, code, subject, htmlContent, textContent, variables, category, isActive) 
SELECT * FROM (VALUES

-- Interview Invitation Template (only insert if not exists)
(
    'Thư mời phỏng vấn',
    'TEMPLATE_INTERVIEW_INVITATION',
    'Thư mời phỏng vấn - {{candidateName}} | {{position}} - {{companyName}}',
    '<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thư mời phỏng vấn</title>
    <style>
        body { font-family: "Times New Roman", serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; text-transform: uppercase; margin-bottom: 10px; color: #000; }
        .divider { border-top: 2px solid #000; margin: 20px 0; }
        .company-name { font-size: 18px; font-weight: bold; text-align: center; margin-bottom: 20px; }
        .position-highlight { background-color: #e3f2fd; padding: 10px; border: 2px solid #2196f3; text-align: center; font-weight: bold; font-size: 18px; margin: 20px 0; }
        .section-title { font-weight: bold; font-size: 16px; margin: 25px 0 15px 0; color: #000; }
        .info-item { margin: 8px 0; padding-left: 20px; }
        .info-item strong { color: #000; }
        .signature { margin-top: 30px; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #666; }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">Thư mời phỏng vấn</div>
        <div class="divider"></div>
    </div>

    <div class="company-name">{{companyName}}</div>

    <div class="salutation">
        Kính gửi: {{candidateTitle}} {{candidateName}},
    </div>

    <p>Bộ phận Hành chính – Nhân sự {{companyName}} xin gửi lời chúc mừng đến {{candidateName}} đã được chọn để tham gia phỏng vấn cho vị trí công việc.</p>

    <div class="position-highlight">>>> {{position}} <<<</div>

    <div class="section-title">CHI TIẾT PHỎNG VẤN:</div>
    <div class="divider"></div>

    <div class="info-item"><strong>• Thời gian:</strong> {{interviewTime}}, {{interviewDate}}</div>
    <div class="info-item"><strong>• Địa điểm:</strong> {{interviewLocation}}</div>
    <div class="info-item"><strong>• Người phỏng vấn:</strong> {{interviewer}}</div>
    <div class="info-item"><strong>• Liên hệ:</strong> {{contactPerson}} – {{contactPhone}}</div>

    <p>Chúng tôi rất mong được gặp {{candidateName}} và hy vọng buổi phỏng vấn sẽ diễn ra tốt đẹp.</p>

    <div class="signature">
        <div>Trân trọng,</div>
        <div>Bộ phận Hành chính – Nhân sự</div>
        <div><strong>{{companyName}}</strong></div>
    </div>

    <div class="footer">
        <div><strong>Chào mừng bạn đến với {{companyName}}!</strong></div>
        <div>Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}</div>
    </div>
</body>
</html>',
    'THƯ MỜI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════
{{companyName}}

Thân gửi {{candidateTitle}} {{candidateName}},

Công ty {{companyName}} trân trọng gửi lời chào đến {{candidateTitle}}.
Chúng tôi gửi lời cảm ơn đến {{candidateTitle}} vì sự quan tâm và thời gian {{candidateTitle}} đã dành cho việc ứng tuyển vào vị trí {{position}} tại công ty chúng tôi.

THÔNG TIN BUỔI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════
• Vị trí tuyển dụng: {{position}}
• Thời gian: {{interviewTime}}, ngày {{interviewDate}}
• Địa điểm: {{interviewLocation}}
• Người phỏng vấn: {{interviewer}}

VUI LÒNG XÁC NHẬN THAM DỰ
{{candidateTitle}} vui lòng xác nhận lại thời gian tham dự qua email này để chúng tôi có thể chuẩn bị tốt nhất cho buổi phỏng vấn.

LIÊN HỆ HỖ TRỢ:
════════════════════════════════════════════════════════════════════════════════
Nếu {{candidateTitle}} có bất kỳ thay đổi nào hoặc cần hỗ trợ thêm, vui lòng liên hệ với {{contactPerson}} theo số điện thoại {{contactPhone}}

CHÚNG TÔI CHÚC {{candidateTitle}} MỘT BUỔI PHỎNG VẤN SUÔN SẺ VÀ THÀNH CÔNG

Trân trọng,

Bộ phận Hành chính – Nhân sự
{{companyName}}

════════════════════════════════════════════════════════════════════════════════
Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}',
    '[
        {"key": "candidateName", "label": "Tên ứng viên", "required": true, "type": "text"},
        {"key": "candidateTitle", "label": "Xưng hô (Anh/Chị)", "required": true, "type": "text", "defaultValue": "Anh/Chị"},
        {"key": "position", "label": "Vị trí ứng tuyển", "required": true, "type": "text"},
        {"key": "interviewDate", "label": "Ngày phỏng vấn", "required": true, "type": "date"},
        {"key": "interviewTime", "label": "Giờ phỏng vấn", "required": true, "type": "text"},
        {"key": "interviewLocation", "label": "Địa điểm phỏng vấn", "required": true, "type": "text"},
        {"key": "interviewer", "label": "Người phỏng vấn", "required": false, "type": "text"},
        {"key": "contactPerson", "label": "Người liên hệ", "required": false, "type": "text"},
        {"key": "contactPhone", "label": "Số điện thoại liên hệ", "required": false, "type": "text"},
        {"key": "companyName", "label": "Tên công ty", "required": true, "type": "text", "defaultValue": "CÔNG TY TNHH KIÊN THÀNH TÍN"},
        {"key": "companyEmail", "label": "Email công ty", "required": false, "type": "email"},
        {"key": "companyWebsite", "label": "Website công ty", "required": false, "type": "url"}
    ]',
    'recruitment',
    true
),

-- Job Offer Template
(
    'Thư mời nhận việc',
    'TEMPLATE_JOB_OFFER',
    'Thư mời nhận việc - {{candidateName}} | {{position}} - {{companyName}}',
    '<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thư mời nhận việc</title>
    <style>
        body { font-family: "Times New Roman", serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; text-transform: uppercase; margin-bottom: 10px; color: #000; }
        .divider { border-top: 2px solid #000; margin: 20px 0; }
        .company-name { font-size: 18px; font-weight: bold; text-align: center; margin-bottom: 20px; }
        .position-highlight { background-color: #ffffcc; padding: 10px; border: 2px solid #ffcc00; text-align: center; font-weight: bold; font-size: 18px; margin: 20px 0; }
        .welcome-message { background-color: #d4edda; border: 1px solid #c3e6cb; padding: 15px; margin: 20px 0; text-align: center; font-weight: bold; color: #155724; }
        .signature { margin-top: 30px; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #666; }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">Thư mời nhận việc</div>
        <div class="divider"></div>
    </div>

    <div class="company-name">{{companyName}}</div>
    
    <div class="salutation">
        Chúc mừng {{candidateName}}<br>
        Kính gửi: {{candidateName}},
    </div>

    <p>Bộ phận Hành chính – Nhân sự {{companyName}} xin gửi lời chúc mừng đến {{candidateName}} đã được đánh giá cao về kỹ năng, thái độ và sự phù hợp với vị trí công việc.</p>

    <div class="position-highlight">>>> {{position}} <<<</div>

    <div class="welcome-message">CHÚNG TÔI RẤT MONG ĐƯỢC CHÀO ĐÓN {{candidateName}} GIA NHẬP ĐẠI GIA ĐÌNH {{companyName}}!</div>

    <div class="signature">
        <div>Trân trọng,</div>
        <div>Bộ phận Hành chính – Nhân sự</div>
        <div><strong>{{companyName}}</strong></div>
    </div>

    <div class="footer">
        <div><strong>Chào mừng bạn đến với {{companyName}}!</strong></div>
        <div>Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}</div>
    </div>
</body>
</html>',
    'THƯ MỜI NHẬN VIỆC
════════════════════════════════════════════════════════════════════════════════
{{companyName}}

CHÚC MỪNG {{candidateTitle}} {{candidateName}}

Kính gửi: {{candidateTitle}} {{candidateName}},

Bộ phận Hành chính – Nhân sự thay mặt {{companyName}} trân trọng gửi lời "Chúc mừng" đến {{candidateTitle}} vì đã được Ban Phỏng vấn đánh giá cao về kỹ năng, thái độ và sự phù hợp với tiêu chí tuyển dụng cho vị trí:

>>> {{position}} <<<

Thông qua thư mời này, Công ty kính mời {{candidateTitle}} {{candidateName}} gia nhập đội ngũ nhân sự của {{companyName}}, cùng đồng hành và phát triển bền vững.

THÔNG TIN NHẬN VIỆC CỤ THỂ:
════════════════════════════════════════════════════════════════════════════════
• Thời gian nhận việc: {{startDate}}
• Địa điểm: {{workLocation}}
• Người liên hệ: {{contactPerson}} – {{contactPhone}}
• Mức lương: {{salary}}

CHÚNG TÔI RẤT MONG ĐƯỢC CHÀO ĐÓN {{candidateTitle}} {{candidateName}} GIA NHẬP ĐẠI GIA ĐÌNH {{companyName}}!

Trân trọng,
Bộ phận Hành chính – Nhân sự
{{companyName}}',
    '[
        {"key": "candidateName", "label": "Tên ứng viên", "required": true, "type": "text"},
        {"key": "candidateTitle", "label": "Xưng hô (Anh/Chị)", "required": true, "type": "text", "defaultValue": "Anh/Chị"},
        {"key": "position", "label": "Vị trí công việc", "required": true, "type": "text"},
        {"key": "startDate", "label": "Ngày bắt đầu làm việc", "required": true, "type": "date"},
        {"key": "salary", "label": "Mức lương", "required": false, "type": "text"},
        {"key": "workLocation", "label": "Địa điểm làm việc", "required": true, "type": "text"},
        {"key": "contactPerson", "label": "Người liên hệ", "required": false, "type": "text"},
        {"key": "contactPhone", "label": "Số điện thoại liên hệ", "required": false, "type": "text"},
        {"key": "companyName", "label": "Tên công ty", "required": true, "type": "text", "defaultValue": "CÔNG TY TNHH KIÊN THÀNH TÍN"},
        {"key": "companyEmail", "label": "Email công ty", "required": false, "type": "email"},
        {"key": "companyWebsite", "label": "Website công ty", "required": false, "type": "url"}
    ]',
    'recruitment',
    true
),

-- Polite Rejection Template
(
    'Thư từ chối lịch sự',
    'TEMPLATE_POLITE_REJECTION',
    'Kết quả ứng tuyển - {{candidateName}} | {{position}} - {{companyName}}',
    '<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thông báo kết quả ứng tuyển</title>
    <style>
        body { font-family: "Times New Roman", serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; margin-bottom: 10px; color: #000; }
        .divider { border-top: 2px solid #000; margin: 20px 0; }
        .company-name { font-size: 18px; font-weight: bold; text-align: center; margin-bottom: 20px; }
        .message { background-color: #f8f9fa; padding: 15px; margin: 20px 0; border-left: 4px solid #007bff; }
        .signature { margin-top: 30px; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #666; }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">Thông báo kết quả ứng tuyển</div>
        <div class="divider"></div>
    </div>

    <div class="company-name">{{companyName}}</div>
    
    <div class="salutation">
        Kính gửi: {{candidateTitle}} {{candidateName}},
    </div>

    <p>Bộ phận Hành chính – Nhân sự {{companyName}} xin chân thành cảm ơn {{candidateTitle}} đã dành thời gian tham gia quy trình tuyển dụng cho vị trí <strong>{{position}}</strong> tại công ty chúng tôi.</p>

    <div class="message">
        <p>Sau khi xem xét kỹ lưỡng, chúng tôi rất tiếc phải thông báo rằng lần này {{candidateTitle}} chưa được lựa chọn cho vị trí này. Tuy nhiên, chúng tôi đánh giá cao năng lực và kinh nghiệm của {{candidateTitle}}.</p>
    </div>

    <p>Chúng tôi sẽ lưu trữ hồ sơ của {{candidateTitle}} và sẽ liên hệ khi có cơ hội phù hợp trong tương lai.</p>

    <p>Một lần nữa, xin cảm ơn {{candidateTitle}} và chúc {{candidateTitle}} thành công trong sự nghiệp.</p>

    <div class="signature">
        <div>Trân trọng,</div>
        <div>Bộ phận Hành chính – Nhân sự</div>
        <div><strong>{{companyName}}</strong></div>
    </div>

    <div class="footer">
        <div>Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}</div>
    </div>
</body>
</html>',
    'THÔNG BÁO KẾT QUẢ ỨNG TUYỂN
════════════════════════════════════════════════════════════════════════════════
{{companyName}}

Kính gửi: {{candidateTitle}} {{candidateName}},

Bộ phận Hành chính – Nhân sự {{companyName}} xin chân thành cảm ơn {{candidateTitle}} đã dành thời gian tham gia quy trình tuyển dụng cho vị trí {{position}} tại công ty chúng tôi.

Sau khi xem xét kỹ lưỡng, chúng tôi rất tiếc phải thông báo rằng lần này {{candidateTitle}} chưa được lựa chọn cho vị trí này. Tuy nhiên, chúng tôi đánh giá cao năng lực và kinh nghiệm của {{candidateTitle}}.

Chúng tôi sẽ lưu trữ hồ sơ của {{candidateTitle}} và sẽ liên hệ khi có cơ hội phù hợp trong tương lai.

Một lần nữa, xin cảm ơn {{candidateTitle}} và chúc {{candidateTitle}} thành công trong sự nghiệp.

Trân trọng,
Bộ phận Hành chính – Nhân sự
{{companyName}}

════════════════════════════════════════════════════════════════════════════════
Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}',
    '[
        {"key": "candidateName", "label": "Tên ứng viên", "required": true, "type": "text"},
        {"key": "candidateTitle", "label": "Xưng hô (Anh/Chị)", "required": true, "type": "text", "defaultValue": "Anh/Chị"},
        {"key": "position", "label": "Vị trí ứng tuyển", "required": true, "type": "text"},
        {"key": "contactPerson", "label": "Người liên hệ", "required": false, "type": "text"},
        {"key": "contactPhone", "label": "Số điện thoại liên hệ", "required": false, "type": "text"},
        {"key": "companyName", "label": "Tên công ty", "required": true, "type": "text", "defaultValue": "CÔNG TY TNHH KIÊN THÀNH TÍN"},
        {"key": "companyEmail", "label": "Email công ty", "required": false, "type": "email"},
        {"key": "companyWebsite", "label": "Website công ty", "required": false, "type": "url"}
    ]',
    'recruitment',
    true
)
) AS default_templates(name, code, subject, htmlContent, textContent, variables, category, isActive)
WHERE NOT EXISTS (
    SELECT 1 FROM public.email_templates 
    WHERE code = default_templates.code
);

-- Add email_logs table enhancement to track email method and config
ALTER TABLE public.email_logs 
ADD COLUMN IF NOT EXISTS email_method TEXT DEFAULT 'N8N',
ADD COLUMN IF NOT EXISTS config_id UUID REFERENCES public.email_configs(id);

-- Add index for email logs
CREATE INDEX IF NOT EXISTS idx_email_logs_method ON public.email_logs (email_method);
CREATE INDEX IF NOT EXISTS idx_email_logs_config ON public.email_logs (config_id);

-- Add RLS policies for email_templates
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view all templates
CREATE POLICY "Users can view email templates" ON public.email_templates
    FOR SELECT USING (true);

-- Policy: Only authenticated users can manage templates
CREATE POLICY "Authenticated users can manage email templates" ON public.email_templates
    FOR ALL USING (auth.role() = 'authenticated');

-- Grant permissions
GRANT SELECT ON public.email_templates TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.email_templates TO authenticated;

-- Add comments
COMMENT ON TABLE public.email_templates IS 'Email templates for both N8N and DIRECT email methods';
COMMENT ON COLUMN public.email_templates.code IS 'Unique template code used for identification';
COMMENT ON COLUMN public.email_templates.variables IS 'JSON array of template variables with metadata';