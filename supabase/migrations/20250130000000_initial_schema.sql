-- Initial Schema Setup
-- ====================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_net";

-- Create core tables
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'hr_admin', 'hr_staff', 'user')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.candidates (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    cv_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.applications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    candidate_id UUID REFERENCES public.candidates(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'INTERVIEW', 'ACCEPT', 'REJECT', 'WITHDRAWN')),
    position TEXT NOT NULL,
    department TEXT,
    hr_handler TEXT,
    interviewer TEXT,
    interview_date TIMESTAMP WITH TIME ZONE,
    interview_location TEXT,
    interview_type TEXT,
    salary_offer NUMERIC,
    start_date DATE,
    decision_reason TEXT,
    notes TEXT,
    priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.email_templates (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    template_code TEXT UNIQUE NOT NULL,
    subject TEXT NOT NULL,
    content TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.webhook_queue (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    table_name TEXT NOT NULL,
    operation TEXT NOT NULL CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE', 'SEND_EMAIL', 'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET', 'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME')),
    payload JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    processed BOOLEAN DEFAULT false,
    attempts INTEGER DEFAULT 0,
    max_attempts INTEGER DEFAULT 3
);

CREATE TABLE IF NOT EXISTS public.email_logs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    application_id UUID REFERENCES public.applications(id),
    template_code TEXT,
    recipient_email TEXT NOT NULL,
    subject TEXT NOT NULL,
    content TEXT NOT NULL,
    status TEXT DEFAULT 'SENT' CHECK (status IN ('SENT', 'FAILED', 'PENDING')),
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    error_message TEXT
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_applications_candidate_id ON public.applications(candidate_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications(status);
CREATE INDEX IF NOT EXISTS idx_webhook_queue_processed ON public.webhook_queue(processed) WHERE processed = false;
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_processed ON public.webhook_queue(operation, processed);

-- Create functions
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS text AS $$
BEGIN
    RETURN (SELECT role FROM public.profiles WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.fn_candidate_status_webhook()
RETURNS trigger AS $$
DECLARE
    candidate_record RECORD;
    webhook_payload JSONB;
BEGIN
    -- Chỉ xử lý khi status thay đổi
    IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
        
        -- Lấy thông tin candidate
        SELECT * INTO candidate_record 
        FROM public.candidates 
        WHERE id = NEW.candidate_id;
        
        -- Tạo payload cho webhook
        webhook_payload := jsonb_build_object(
            'application_id', NEW.id,
            'candidate_id', NEW.candidate_id,
            'candidate_name', candidate_record.full_name,
            'candidate_email', candidate_record.email,
            'candidate_phone', candidate_record.phone,
            'status', NEW.status,
            'position', NEW.position,
            'department', NEW.department,
            'hr_handler', NEW.hr_handler,
            'interviewer', NEW.interviewer,
            'interview_date', NEW.interview_date,
            'interview_location', NEW.interview_location,
            'salary_offer', NEW.salary_offer,
            'start_date', NEW.start_date,
            'decision_reason', NEW.decision_reason,
            'transition', jsonb_build_object(
                'from', OLD.status,
                'to', NEW.status,
                'timestamp', now()
            ),
            'webhook_type', 'candidate_status_email',
            'email_purpose', 'status_change_notification',
            'template_code', CASE 
                WHEN NEW.status = 'INTERVIEW' THEN 'TEMPLATE_INTERVIEW_INVITATION'
                WHEN NEW.status = 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'
                WHEN NEW.status = 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
                ELSE NULL
            END,
            'created_by_trigger', true
        );
        
        -- Chỉ tạo webhook nếu có template tương ứng
        IF webhook_payload->>'template_code' IS NOT NULL THEN
            INSERT INTO public.webhook_queue (
                table_name, 
                operation, 
                payload, 
                created_at, 
                processed, 
                attempts, 
                max_attempts
            ) VALUES (
                'applications',
                'SEND_EMAIL',
                webhook_payload,
                now(),
                false,
                0,
                3
            );
            
            RAISE NOTICE 'Candidate webhook created: % -> %', OLD.status, NEW.status;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS trigger_candidate_status_change ON public.applications;
CREATE TRIGGER trigger_candidate_status_change
    AFTER UPDATE ON public.applications
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_candidate_status_webhook();

-- Insert default email templates
INSERT INTO public.email_templates (template_code, subject, content) VALUES
('TEMPLATE_INTERVIEW_INVITATION', 'Mời phỏng vấn - {{position}}', 'Kính gửi {{candidate_name}},\n\nChúng tôi rất vui mừng thông báo rằng bạn đã được chọn để tham gia phỏng vấn cho vị trí {{position}}.\n\nChi tiết phỏng vấn:\n- Thời gian: {{interview_date}}\n- Địa điểm: {{interview_location}}\n- Người phỏng vấn: {{interviewer}}\n\nVui lòng xác nhận tham gia phỏng vấn.\n\nTrân trọng,\n{{hr_handler}}'),
('TEMPLATE_JOB_OFFER', 'Thư mời làm việc - {{position}}', 'Kính gửi {{candidate_name}},\n\nChúc mừng! Chúng tôi rất vui mừng thông báo rằng bạn đã được chọn cho vị trí {{position}}.\n\nChi tiết:\n- Mức lương: {{salary_offer}} VNĐ/tháng\n- Ngày bắt đầu: {{start_date}}\n- Phòng ban: {{department}}\n\nVui lòng xác nhận chấp nhận offer.\n\nTrân trọng,\n{{hr_handler}}'),
('TEMPLATE_POLITE_REJECTION', 'Thông báo kết quả ứng tuyển - {{position}}', 'Kính gửi {{candidate_name}},\n\nCảm ơn bạn đã quan tâm đến vị trí {{position}}.\n\nSau khi xem xét kỹ lưỡng, chúng tôi rất tiếc phải thông báo rằng chúng tôi không thể tiến hành với đơn ứng tuyển của bạn vào lúc này.\n\nChúng tôi đánh giá cao sự quan tâm của bạn và chúc bạn thành công trong tương lai.\n\nTrân trọng,\n{{hr_handler}}')
ON CONFLICT (template_code) DO NOTHING; 