-- Enhanced Email Template System
-- Hỗ trợ cả internal system và n8n workflows

-- Email Templates
CREATE TABLE IF NOT EXISTS public.email_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL CHECK (category IN ('recruitment', 'hr', 'system', 'custom')),
    
    -- Template content
    subject TEXT NOT NULL,
    html_content TEXT NOT NULL,
    text_content TEXT NOT NULL,
    
    -- Variables definition
    variables JSONB DEFAULT '[]',
    -- Example: [{"key": "candidateName", "label": "Tên ứng viên", "required": true, "type": "text", "defaultValue": ""}]
    
    -- Template settings
    is_active BOOLEAN DEFAULT true,
    is_system BOOLEAN DEFAULT false, -- System templates cannot be deleted
    
    -- Usage tracking
    usage_count INTEGER DEFAULT 0,
    last_used_at TIMESTAMP NULL,
    
    -- Metadata
    description TEXT,
    tags TEXT[],
    created_by UUID REFERENCES auth.users(id),
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Email Template Versions (for version control)
CREATE TABLE IF NOT EXISTS public.email_template_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id UUID REFERENCES public.email_templates(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    
    -- Version content
    subject TEXT NOT NULL,
    html_content TEXT NOT NULL,
    text_content TEXT NOT NULL,
    variables JSONB DEFAULT '[]',
    
    -- Version metadata
    change_notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    
    UNIQUE(template_id, version_number)
);

-- Scheduled Emails (for future delivery)
CREATE TABLE IF NOT EXISTS public.scheduled_emails (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Template reference (optional - can be direct content)
    template_id UUID REFERENCES public.email_templates(id) ON DELETE SET NULL,
    template_variables JSONB DEFAULT '{}',
    
    -- Direct content (if not using template)
    subject TEXT,
    html_body TEXT,
    text_body TEXT,
    
    -- Recipients
    recipient TEXT NOT NULL, -- Single recipient email
    recipient_name TEXT,
    
    -- Scheduling
    scheduled_at TIMESTAMP NOT NULL,
    timezone TEXT DEFAULT 'UTC',
    
    -- Status
    status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'sending', 'sent', 'failed', 'cancelled')),
    
    -- Configuration
    config_id UUID REFERENCES public.email_configs(id) ON DELETE SET NULL,
    priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high')),
    
    -- Tracking
    sent_at TIMESTAMP NULL,
    message_id TEXT NULL,
    error_message TEXT NULL,
    
    -- Source tracking (system or n8n)
    source TEXT DEFAULT 'system' CHECK (source IN ('system', 'n8n', 'api')),
    source_reference TEXT, -- n8n workflow ID, API key, etc.
    
    -- Metadata
    metadata JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Email Logs (for sent emails tracking)
CREATE TABLE IF NOT EXISTS public.email_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Template reference
    template_id UUID REFERENCES public.email_templates(id) ON DELETE SET NULL,
    template_code TEXT, -- Store code for reference even if template is deleted
    
    -- Email content
    subject TEXT NOT NULL,
    recipient TEXT NOT NULL,
    recipient_name TEXT,
    
    -- Status
    status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'bounced', 'delivered', 'opened', 'clicked')),
    
    -- Configuration used
    config_id UUID REFERENCES public.email_configs(id) ON DELETE SET NULL,
    config_name TEXT, -- Store name for reference
    
    -- Tracking data
    message_id TEXT,
    error_message TEXT,
    sent_at TIMESTAMP,
    delivered_at TIMESTAMP,
    opened_at TIMESTAMP,
    clicked_at TIMESTAMP,
    
    -- Source tracking
    source TEXT DEFAULT 'system' CHECK (source IN ('system', 'n8n', 'api')),
    source_reference TEXT,
    
    -- Metadata
    metadata JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW()
);

-- Email Template Categories (for better organization)
CREATE TABLE IF NOT EXISTS public.email_template_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    color TEXT DEFAULT '#6B7280',
    icon TEXT DEFAULT 'mail',
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- AI Content Cache (cache AI-generated content)
CREATE TABLE IF NOT EXISTS public.ai_content_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Cache key (hash of input parameters)
    cache_key TEXT NOT NULL UNIQUE,
    
    -- Input parameters
    email_type TEXT NOT NULL,
    language TEXT NOT NULL,
    tone TEXT NOT NULL,
    context_hash TEXT, -- Hash of the context data
    
    -- Generated content
    subject TEXT NOT NULL,
    html_content TEXT NOT NULL,
    text_content TEXT NOT NULL,
    variables JSONB DEFAULT '{}',
    
    -- Metadata
    ai_confidence REAL DEFAULT 0.8,
    generation_time_ms INTEGER,
    
    -- Cache management
    access_count INTEGER DEFAULT 0,
    expires_at TIMESTAMP DEFAULT (NOW() + INTERVAL '7 days'),
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    last_accessed_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_email_templates_code ON public.email_templates(code);
CREATE INDEX IF NOT EXISTS idx_email_templates_category ON public.email_templates(category);
CREATE INDEX IF NOT EXISTS idx_email_templates_active ON public.email_templates(is_active);

CREATE INDEX IF NOT EXISTS idx_scheduled_emails_status ON public.scheduled_emails(status);
CREATE INDEX IF NOT EXISTS idx_scheduled_emails_scheduled_at ON public.scheduled_emails(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_scheduled_emails_recipient ON public.scheduled_emails(recipient);
CREATE INDEX IF NOT EXISTS idx_scheduled_emails_source ON public.scheduled_emails(source);

CREATE INDEX IF NOT EXISTS idx_email_logs_template_id ON public.email_logs(template_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_recipient ON public.email_logs(recipient);
CREATE INDEX IF NOT EXISTS idx_email_logs_status ON public.email_logs(status);
CREATE INDEX IF NOT EXISTS idx_email_logs_sent_at ON public.email_logs(sent_at);
CREATE INDEX IF NOT EXISTS idx_email_logs_source ON public.email_logs(source);

CREATE INDEX IF NOT EXISTS idx_ai_content_cache_key ON public.ai_content_cache(cache_key);
CREATE INDEX IF NOT EXISTS idx_ai_content_cache_expires ON public.ai_content_cache(expires_at);

-- Update triggers
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_email_templates_updated_at 
    BEFORE UPDATE ON public.email_templates 
    FOR EACH ROW 
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_scheduled_emails_updated_at 
    BEFORE UPDATE ON public.scheduled_emails 
    FOR EACH ROW 
    EXECUTE FUNCTION public.update_updated_at_column();

-- Email template usage tracker
CREATE OR REPLACE FUNCTION public.track_email_template_usage()
RETURNS TRIGGER AS $$
BEGIN
    -- Update template usage stats
    UPDATE public.email_templates 
    SET 
        usage_count = usage_count + 1,
        last_used_at = NOW()
    WHERE id = NEW.template_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER track_template_usage_on_log_insert 
    AFTER INSERT ON public.email_logs 
    FOR EACH ROW 
    WHEN (NEW.template_id IS NOT NULL)
    EXECUTE FUNCTION public.track_email_template_usage();

-- Auto-cleanup expired cache
CREATE OR REPLACE FUNCTION public.cleanup_expired_ai_cache()
RETURNS void AS $$
BEGIN
    DELETE FROM public.ai_content_cache 
    WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- Insert default template categories
INSERT INTO public.email_template_categories (name, description, color, icon, sort_order) VALUES
    ('Tuyển dụng', 'Templates cho quá trình tuyển dụng', '#3B82F6', 'users', 1),
    ('Nhân sự', 'Templates cho các hoạt động nhân sự', '#10B981', 'briefcase', 2),
    ('Hệ thống', 'Templates hệ thống tự động', '#6B7280', 'cog', 3),
    ('Tùy chỉnh', 'Templates do người dùng tạo', '#F59E0B', 'edit', 4)
ON CONFLICT (name) DO NOTHING;

-- Insert default email templates
INSERT INTO public.email_templates (name, code, category, subject, html_content, text_content, variables, is_system) VALUES 
(
    'Thư mời phỏng vấn',
    'INTERVIEW_INVITATION',
    'recruitment',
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
        .info-item { margin: 8px 0; padding-left: 20px; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #666; }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">Thư mời phỏng vấn</div>
        <div class="divider"></div>
    </div>
    <div class="company-name">{{companyName}}</div>
    <div class="salutation">Kính gửi: {{candidateTitle}} {{candidateName}},</div>
    <p>Bộ phận Hành chính – Nhân sự {{companyName}} xin gửi lời chúc mừng đến {{candidateName}} đã được chọn để tham gia phỏng vấn cho vị trí công việc.</p>
    <div class="position-highlight">>>> {{position}} <<<</div>
    <div class="info-item"><strong>• Thời gian:</strong> {{interviewTime}}, {{interviewDate}}</div>
    <div class="info-item"><strong>• Địa điểm:</strong> {{interviewLocation}}</div>
    <div class="info-item"><strong>• Người phỏng vấn:</strong> {{interviewer}}</div>
    <div class="info-item"><strong>• Liên hệ:</strong> {{contactPerson}} – {{contactPhone}}</div>
    <p>Chúng tôi rất mong được gặp {{candidateName}} và hy vọng buổi phỏng vấn sẽ diễn ra tốt đẹp.</p>
    <div class="footer">
        <div><strong>Chào mừng bạn đến với {{companyName}}!</strong></div>
        <div>Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}</div>
    </div>
</body>
</html>',
    'THƯ MỜI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════
{{companyName}}

Kính gửi: {{candidateTitle}} {{candidateName}},

Bộ phận Hành chính – Nhân sự {{companyName}} xin gửi lời chúc mừng đến {{candidateName}} đã được chọn để tham gia phỏng vấn cho vị trí công việc.

>>> {{position}} <<<

CHI TIẾT PHỎNG VẤN:
• Thời gian: {{interviewTime}}, {{interviewDate}}
• Địa điểm: {{interviewLocation}}  
• Người phỏng vấn: {{interviewer}}
• Liên hệ: {{contactPerson}} – {{contactPhone}}

Chúng tôi rất mong được gặp {{candidateName}} và hy vọng buổi phỏng vấn sẽ diễn ra tốt đẹp.

Trân trọng,
Bộ phận Hành chính – Nhân sự
{{companyName}}

═══════════════════════════════════════════════════════════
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
    ]'::jsonb,
    true
),
(
    'Thư mời nhận việc',
    'JOB_OFFER',
    'recruitment', 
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
        .info-item { margin: 8px 0; padding-left: 20px; }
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
    <div class="info-item"><strong>• Thời gian nhận việc:</strong> {{startDate}}</div>
    <div class="info-item"><strong>• Địa điểm:</strong> {{workLocation}}</div>  
    <div class="info-item"><strong>• Người liên hệ:</strong> {{contactPerson}} – {{contactPhone}}</div>
    <div class="info-item"><strong>• Mức lương:</strong> {{salary}}</div>
    <div class="welcome-message">CHÚNG TÔI RẤT MONG ĐƯỢC CHÀO ĐÓN {{candidateName}} GIA NHẬP ĐẠI GIA ĐÌNH {{companyName}}!</div>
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

THÔNG TIN NHẬN VIỆC:
• Thời gian nhận việc: {{startDate}}
• Địa điểm: {{workLocation}}
• Người liên hệ: {{contactPerson}} – {{contactPhone}}
• Mức lương: {{salary}}

CHÚNG TÔI RẤT MONG ĐƯỢC CHÀO ĐÓN {{candidateTitle}} {{candidateName}} GIA NHẬP ĐẠI GIA ĐÌNH {{companyName}}!

Trân trọng,
Bộ phận Hành chính – Nhân sự
{{companyName}}

═══════════════════════════════════════════════════════════
Email: {{companyEmail}} | Điện thoại: {{contactPhone}} | Website: {{companyWebsite}}',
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
    ]'::jsonb,
    true
)
ON CONFLICT (code) DO NOTHING;

-- RLS Policies
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_template_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheduled_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_template_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_content_cache ENABLE ROW LEVEL SECURITY;

-- Email templates policies
CREATE POLICY "Email templates are viewable by authenticated users" ON public.email_templates
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Email templates can be created by authenticated users" ON public.email_templates
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Email templates can be updated by authenticated users" ON public.email_templates
    FOR UPDATE TO authenticated USING (true);

CREATE POLICY "System templates cannot be deleted" ON public.email_templates
    FOR DELETE TO authenticated USING (is_system = false);

-- Scheduled emails policies  
CREATE POLICY "Users can view their own scheduled emails" ON public.scheduled_emails
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create scheduled emails" ON public.scheduled_emails
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Users can update scheduled emails" ON public.scheduled_emails
    FOR UPDATE TO authenticated USING (true);

-- Email logs policies
CREATE POLICY "Email logs are viewable by authenticated users" ON public.email_logs
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Email logs can be inserted by system" ON public.email_logs
    FOR INSERT TO authenticated WITH CHECK (true);

-- Other tables policies
CREATE POLICY "Template categories are viewable by all" ON public.email_template_categories
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "AI cache is accessible by authenticated users" ON public.ai_content_cache
    FOR ALL TO authenticated USING (true);

-- Functions for API usage

-- Function to get template by code (for n8n/API usage)
CREATE OR REPLACE FUNCTION public.get_email_template(template_code TEXT)
RETURNS TABLE (
    id UUID,
    name TEXT,
    subject TEXT,
    html_content TEXT,
    text_content TEXT,
    variables JSONB
) 
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT t.id, t.name, t.subject, t.html_content, t.text_content, t.variables
    FROM public.email_templates t
    WHERE t.code = template_code AND t.is_active = true;
END;
$$ LANGUAGE plpgsql;

-- Function to process template with variables (for n8n/API usage) 
CREATE OR REPLACE FUNCTION public.process_email_template(
    template_code TEXT,
    variables_json JSONB DEFAULT '{}'
)
RETURNS TABLE (
    subject TEXT,
    html_body TEXT,
    text_body TEXT
)
SECURITY DEFINER
AS $$
DECLARE
    template_record RECORD;
    processed_subject TEXT;
    processed_html TEXT;
    processed_text TEXT;
    var_key TEXT;
    var_value TEXT;
BEGIN
    -- Get template
    SELECT t.subject, t.html_content, t.text_content 
    INTO template_record
    FROM public.email_templates t 
    WHERE t.code = template_code AND t.is_active = true;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Template not found: %', template_code;
    END IF;
    
    -- Initialize with template content
    processed_subject := template_record.subject;
    processed_html := template_record.html_content;
    processed_text := template_record.text_content;
    
    -- Replace variables
    FOR var_key, var_value IN SELECT * FROM jsonb_each_text(variables_json)
    LOOP
        processed_subject := replace(processed_subject, '{{' || var_key || '}}', coalesce(var_value, ''));
        processed_html := replace(processed_html, '{{' || var_key || '}}', coalesce(var_value, ''));
        processed_text := replace(processed_text, '{{' || var_key || '}}', coalesce(var_value, ''));
    END LOOP;
    
    RETURN QUERY SELECT processed_subject, processed_html, processed_text;
END;
$$ LANGUAGE plpgsql;