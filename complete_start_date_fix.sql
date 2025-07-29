-- ============================================================================
-- COMPLETE START_DATE FIX & EMAIL TEMPLATE SYSTEM
-- ============================================================================
-- File: complete_start_date_fix.sql
-- Purpose: Fix start_date column issue và thiết lập hệ thống email template
-- Date: January 29, 2025

BEGIN;

-- ============================================================================
-- STEP 1: Fix start_date column in applications table
-- ============================================================================

-- Check if start_date column exists and add if missing
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'applications' 
        AND column_name = 'start_date'
        AND table_schema = 'public'
    ) THEN
        -- Add the start_date column
        ALTER TABLE public.applications 
        ADD COLUMN start_date TIMESTAMPTZ;
        
        RAISE NOTICE '✅ Added start_date column to applications table';
    ELSE
        RAISE NOTICE '✅ start_date column already exists in applications table';
    END IF;
END $$;

-- Add comment to document the column purpose
COMMENT ON COLUMN public.applications.start_date IS 'Expected start date for accepted candidates. Minimum 7 days from application acceptance date.';

-- ============================================================================
-- STEP 2: Ensure webhook_queue table supports email operations
-- ============================================================================

-- Update webhook_queue constraint to support all email operations
ALTER TABLE public.webhook_queue
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Add comprehensive constraint for all operations
ALTER TABLE public.webhook_queue
ADD CONSTRAINT webhook_queue_operation_check
CHECK (operation IN (
    'INSERT', 'UPDATE', 'DELETE',           -- Standard CRUD operations
    'SEND_EMAIL', 'EMAIL_SENT',             -- Email operations
    'STATUS_UPDATE', 'INTERVIEW_SCHEDULED', -- Application status
    'CANDIDATE_ACCEPTED', 'CANDIDATE_REJECTED', -- Final status
    'APPLICATION_SUBMITTED',                 -- Initial submission
    'HR_ACTION_LOGGED'                      -- HR tracking
));

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_status
ON public.webhook_queue(operation, processed) WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_created_at
ON public.webhook_queue(created_at) WHERE processed = false;

-- ============================================================================
-- STEP 3: Create email template system
-- ============================================================================

-- Create email templates table if not exists
CREATE TABLE IF NOT EXISTS public.email_templates (
    id SERIAL PRIMARY KEY,
    template_key VARCHAR(100) UNIQUE NOT NULL,
    subject VARCHAR(500) NOT NULL,
    body_html TEXT NOT NULL,
    body_text TEXT,
    variables JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default email templates for each application status
INSERT INTO public.email_templates (template_key, subject, body_html, body_text, variables) VALUES
-- Template for PENDING status
('application_pending', 
 'Đơn ứng tuyển đã được tiếp nhận - {{position_title}}',
 '<h2>Xin chào {{candidate_name}},</h2>
  <p>Cảm ơn bạn đã quan tâm và ứng tuyển vị trí <strong>{{position_title}}</strong> tại công ty chúng tôi.</p>
  <p>Đơn ứng tuyển của bạn đã được tiếp nhận và đang trong quá trình xem xét.</p>
  <p>Chúng tôi sẽ liên hệ với bạn trong thời gian sớm nhất.</p>
  <p>Trân trọng,<br>{{company_name}}</p>',
 'Xin chào {{candidate_name}}, Đơn ứng tuyển cho vị trí {{position_title}} đã được tiếp nhận.',
 '{"candidate_name": "string", "position_title": "string", "company_name": "string"}'
),

-- Template for REVIEW status  
('application_review',
 'Đơn ứng tuyển đang được xem xét - {{position_title}}',
 '<h2>Xin chào {{candidate_name}},</h2>
  <p>Đơn ứng tuyển của bạn cho vị trí <strong>{{position_title}}</strong> đang được phòng nhân sự xem xét kỹ lưỡng.</p>
  <p>Chúng tôi sẽ thông báo kết quả trong vòng {{review_days}} ngày làm việc tới.</p>
  <p>Cảm ơn sự kiên nhẫn của bạn.</p>
  <p>Trân trọng,<br>{{company_name}}</p>',
 'Đơn ứng tuyển đang được xem xét. Kết quả sẽ có trong {{review_days}} ngày.',
 '{"candidate_name": "string", "position_title": "string", "review_days": "number", "company_name": "string"}'
),

-- Template for INTERVIEW status
('application_interview',
 'Mời phỏng vấn - {{position_title}}',
 '<h2>Xin chào {{candidate_name}},</h2>
  <p>Chúc mừng! Bạn đã vượt qua vòng xét duyệt hồ sơ.</p>
  <p>Chúng tôi xin mời bạn tham gia phỏng vấn cho vị trí <strong>{{position_title}}</strong>:</p>
  <ul>
    <li><strong>Thời gian:</strong> {{interview_date}}</li>
    <li><strong>Địa điểm:</strong> {{interview_location}}</li>
    <li><strong>Người phỏng vấn:</strong> {{interviewer}}</li>
    <li><strong>Hình thức:</strong> {{interview_type}}</li>
  </ul>
  <p>Vui lòng xác nhận tham gia phỏng vấn bằng cách reply email này.</p>
  <p>Trân trọng,<br>{{company_name}}</p>',
 'Mời phỏng vấn vị trí {{position_title}} vào {{interview_date}} tại {{interview_location}}',
 '{"candidate_name": "string", "position_title": "string", "interview_date": "string", "interview_location": "string", "interviewer": "string", "interview_type": "string", "company_name": "string"}'
),

-- Template for ACCEPT status
('application_accept',
 '🎉 Chúc mừng! Bạn đã được nhận vào làm việc - {{position_title}}',
 '<h2>Xin chào {{candidate_name}},</h2>
  <p>🎉 <strong>Chúc mừng!</strong> Chúng tôi rất vui mừng thông báo bạn đã được chọn cho vị trí <strong>{{position_title}}</strong>.</p>
  <h3>Thông tin công việc:</h3>
  <ul>
    <li><strong>Vị trí:</strong> {{position_title}}</li>
    <li><strong>Mức lương:</strong> {{salary_offer}} VND/tháng</li>
    <li><strong>Ngày bắt đầu làm việc:</strong> {{start_date}}</li>
    <li><strong>Phòng ban:</strong> {{department}}</li>
  </ul>
  <p>Vui lòng xác nhận nhận việc và chuẩn bị các giấy tờ cần thiết.</p>
  <p>Chúng tôi rất mong được chào đón bạn gia nhập đội ngũ!</p>
  <p>Trân trọng,<br>{{company_name}}</p>',
 'Chúc mừng! Bạn đã được nhận vào vị trí {{position_title}}. Ngày bắt đầu: {{start_date}}',
 '{"candidate_name": "string", "position_title": "string", "salary_offer": "string", "start_date": "string", "department": "string", "company_name": "string"}'
),

-- Template for REJECT status
('application_reject',
 'Kết quả ứng tuyển - {{position_title}}',
 '<h2>Xin chào {{candidate_name}},</h2>
  <p>Cảm ơn bạn đã quan tâm và ứng tuyển vị trí <strong>{{position_title}}</strong> tại công ty chúng tôi.</p>
  <p>Sau khi xem xét kỹ lưỡng, chúng tôi nhận thấy hồ sơ của bạn chưa phù hợp với yêu cầu hiện tại của vị trí này.</p>
  {{#decision_reason}}
  <p><strong>Lý do:</strong> {{decision_reason}}</p>
  {{/decision_reason}}
  <p>Chúng tôi sẽ lưu giữ hồ sơ của bạn và sẽ liên hệ khi có vị trí phù hợp hơn.</p>
  <p>Cảm ơn bạn đã dành thời gian cho chúng tôi.</p>
  <p>Trân trọng,<br>{{company_name}}</p>',
 'Cảm ơn bạn đã ứng tuyển {{position_title}}. Kết quả: Chưa phù hợp lần này.',
 '{"candidate_name": "string", "position_title": "string", "decision_reason": "string", "company_name": "string"}'
)

ON CONFLICT (template_key) DO UPDATE SET
    subject = EXCLUDED.subject,
    body_html = EXCLUDED.body_html,
    body_text = EXCLUDED.body_text,
    variables = EXCLUDED.variables,
    updated_at = NOW();

-- ============================================================================
-- STEP 4: Create trigger function for automatic email sending
-- ============================================================================

-- Function to send email when application status changes
CREATE OR REPLACE FUNCTION public.send_status_email()
RETURNS TRIGGER AS $$
DECLARE
    template_key TEXT;
    candidate_record RECORD;
    position_record RECORD;
    email_payload JSONB;
BEGIN
    -- Only send email on status update, not on insert
    IF TG_OP = 'INSERT' THEN
        RETURN NEW;
    END IF;
    
    -- Only proceed if status actually changed
    IF OLD.status = NEW.status THEN
        RETURN NEW;
    END IF;
    
    -- Get candidate information
    SELECT c.*, u.email, u.full_name 
    INTO candidate_record
    FROM candidates c
    JOIN users u ON c.user_id = u.id
    WHERE c.id = NEW.candidate_id;
    
    -- Get position information  
    SELECT * INTO position_record
    FROM positions p
    WHERE p.id = NEW.position_id;
    
    -- Determine email template based on new status
    CASE NEW.status
        WHEN 'PENDING' THEN template_key := 'application_pending';
        WHEN 'REVIEW' THEN template_key := 'application_review';
        WHEN 'INTERVIEW' THEN template_key := 'application_interview';
        WHEN 'ACCEPT' THEN template_key := 'application_accept';
        WHEN 'REJECT' THEN template_key := 'application_reject';
        ELSE RETURN NEW; -- No email for other statuses
    END CASE;
    
    -- Prepare email payload with all necessary data
    email_payload := jsonb_build_object(
        'application_id', NEW.id,
        'candidate_id', NEW.candidate_id,
        'position_id', NEW.position_id,
        'status', NEW.status,
        'template_key', template_key,
        'to_email', candidate_record.email,
        'candidate_name', candidate_record.full_name,
        'position_title', position_record.title,
        'department', position_record.department,
        'company_name', 'Công ty TNHH Khôi Minh Đăng',
        'salary_offer', COALESCE(NEW.salary_offer::text, ''),
        'start_date', CASE 
            WHEN NEW.start_date IS NOT NULL 
            THEN to_char(NEW.start_date, 'DD/MM/YYYY')
            ELSE ''
        END,
        'decision_reason', COALESCE(NEW.decision_reason, ''),
        'interview_date', CASE 
            WHEN NEW.interview_date IS NOT NULL 
            THEN to_char(NEW.interview_date, 'DD/MM/YYYY HH24:MI')
            ELSE ''
        END,
        'interview_location', COALESCE(NEW.interview_location, ''),
        'interviewer', COALESCE(NEW.interviewer, ''),
        'interview_type', COALESCE(NEW.interview_type, ''),
        'review_days', '3-5',
        'updated_at', to_char(NOW(), 'DD/MM/YYYY HH24:MI'),
        'webhook_queue_id', gen_random_uuid()
    );
    
    -- Insert into webhook queue for email processing
    INSERT INTO public.webhook_queue (
        table_name,
        operation,
        payload,
        created_at,
        processed
    ) VALUES (
        'applications',
        'SEND_EMAIL',
        email_payload,
        NOW(),
        false
    );
    
    RAISE NOTICE 'Email queued for candidate % (%) - Status: % -> %', 
        candidate_record.full_name, candidate_record.email, OLD.status, NEW.status;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- STEP 5: Create trigger for automatic email sending
-- ============================================================================

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS applications_status_email_trigger ON public.applications;

-- Create trigger that fires on application status updates
CREATE TRIGGER applications_status_email_trigger
    AFTER UPDATE ON public.applications
    FOR EACH ROW
    EXECUTE FUNCTION public.send_status_email();

-- ============================================================================
-- STEP 6: Create function to manually queue email for existing applications
-- ============================================================================

CREATE OR REPLACE FUNCTION public.queue_status_email(
    p_application_id UUID,
    p_force_send BOOLEAN DEFAULT false
)
RETURNS JSONB AS $$
DECLARE
    app_record RECORD;
    candidate_record RECORD;
    position_record RECORD;
    template_key TEXT;
    email_payload JSONB;
    result JSONB;
BEGIN
    -- Get application with related data
    SELECT a.*, c.user_id, u.email, u.full_name as candidate_name,
           p.title as position_title, p.department
    INTO app_record
    FROM applications a
    JOIN candidates c ON a.candidate_id = c.id
    JOIN users u ON c.user_id = u.id
    JOIN positions p ON a.position_id = p.id
    WHERE a.id = p_application_id;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Application not found');
    END IF;
    
    -- Check if email already queued (unless forced)
    IF NOT p_force_send AND EXISTS (
        SELECT 1 FROM webhook_queue 
        WHERE payload->>'application_id' = p_application_id::text 
        AND operation = 'SEND_EMAIL' 
        AND processed = false
    ) THEN
        RETURN jsonb_build_object('success', false, 'error', 'Email already queued');
    END IF;
    
    -- Determine template based on status
    CASE app_record.status
        WHEN 'PENDING' THEN template_key := 'application_pending';
        WHEN 'REVIEW' THEN template_key := 'application_review';
        WHEN 'INTERVIEW' THEN template_key := 'application_interview';
        WHEN 'ACCEPT' THEN template_key := 'application_accept';
        WHEN 'REJECT' THEN template_key := 'application_reject';
        ELSE 
            RETURN jsonb_build_object('success', false, 'error', 'No email template for status: ' || app_record.status);
    END CASE;
    
    -- Build email payload
    email_payload := jsonb_build_object(
        'application_id', app_record.id,
        'candidate_id', app_record.candidate_id,
        'position_id', app_record.position_id,
        'status', app_record.status,
        'template_key', template_key,
        'to_email', app_record.email,
        'candidate_name', app_record.candidate_name,
        'position_title', app_record.position_title,
        'department', app_record.department,
        'company_name', 'Công ty TNHH Khôi Minh Đăng',
        'salary_offer', COALESCE(app_record.salary_offer::text, ''),
        'start_date', CASE 
            WHEN app_record.start_date IS NOT NULL 
            THEN to_char(app_record.start_date, 'DD/MM/YYYY')
            ELSE ''
        END,
        'decision_reason', COALESCE(app_record.decision_reason, ''),
        'interview_date', CASE 
            WHEN app_record.interview_date IS NOT NULL 
            THEN to_char(app_record.interview_date, 'DD/MM/YYYY HH24:MI')
            ELSE ''
        END,
        'interview_location', COALESCE(app_record.interview_location, ''),
        'interviewer', COALESCE(app_record.interviewer, ''),
        'interview_type', COALESCE(app_record.interview_type, ''),
        'review_days', '3-5',
        'manually_queued', true,
        'queued_at', to_char(NOW(), 'DD/MM/YYYY HH24:MI')
    );
    
    -- Insert into webhook queue
    INSERT INTO public.webhook_queue (
        table_name,
        operation,
        payload,
        created_at,
        processed
    ) VALUES (
        'applications',
        'SEND_EMAIL',
        email_payload,
        NOW(),
        false
    );
    
    RETURN jsonb_build_object(
        'success', true, 
        'message', 'Email queued successfully',
        'template_key', template_key,
        'to_email', app_record.email,
        'candidate_name', app_record.candidate_name
    );
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- STEP 7: Create management views and functions
-- ============================================================================

-- View to check email queue status
CREATE OR REPLACE VIEW public.email_queue_status AS
SELECT 
    wq.id,
    wq.payload->>'application_id' as application_id,
    wq.payload->>'candidate_name' as candidate_name,
    wq.payload->>'to_email' as to_email,
    wq.payload->>'template_key' as template_key,
    wq.payload->>'status' as application_status,
    wq.processed,
    wq.created_at,
    wq.processed_at
FROM webhook_queue wq
WHERE wq.operation = 'SEND_EMAIL'
ORDER BY wq.created_at DESC;

-- Function to get pending emails count
CREATE OR REPLACE FUNCTION public.get_pending_emails_count()
RETURNS INTEGER AS $$
BEGIN
    RETURN (
        SELECT COUNT(*)::INTEGER 
        FROM webhook_queue 
        WHERE operation = 'SEND_EMAIL' 
        AND processed = false
    );
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- STEP 8: Insert sample data and test
-- ============================================================================

-- Create test function
CREATE OR REPLACE FUNCTION public.test_start_date_fix()
RETURNS TABLE(
    step TEXT,
    status TEXT,
    message TEXT,
    details JSONB
) AS $$
BEGIN
    -- Test 1: Check start_date column
    RETURN QUERY
    SELECT 
        'START_DATE_COLUMN'::TEXT as step,
        CASE WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'applications' 
            AND column_name = 'start_date'
        ) THEN 'SUCCESS' ELSE 'FAILED' END as status,
        'start_date column check'::TEXT as message,
        jsonb_build_object(
            'column_exists', EXISTS (
                SELECT 1 FROM information_schema.columns 
                WHERE table_name = 'applications' 
                AND column_name = 'start_date'
            )
        ) as details;
    
    -- Test 2: Check email templates
    RETURN QUERY
    SELECT 
        'EMAIL_TEMPLATES'::TEXT as step,
        CASE WHEN (SELECT COUNT(*) FROM email_templates) >= 5 
             THEN 'SUCCESS' ELSE 'FAILED' END as status,
        'Email templates check'::TEXT as message,
        jsonb_build_object(
            'templates_count', (SELECT COUNT(*) FROM email_templates),
            'template_keys', (SELECT array_agg(template_key) FROM email_templates)
        ) as details;
    
    -- Test 3: Check webhook queue constraint
    RETURN QUERY
    SELECT 
        'WEBHOOK_CONSTRAINT'::TEXT as step,
        CASE WHEN EXISTS (
            SELECT 1 FROM pg_constraint 
            WHERE conname = 'webhook_queue_operation_check'
        ) THEN 'SUCCESS' ELSE 'FAILED' END as status,
        'Webhook queue constraint check'::TEXT as message,
        jsonb_build_object(
            'constraint_exists', EXISTS (
                SELECT 1 FROM pg_constraint 
                WHERE conname = 'webhook_queue_operation_check'
            )
        ) as details;
        
    -- Test 4: Check trigger existence
    RETURN QUERY
    SELECT 
        'EMAIL_TRIGGER'::TEXT as step,
        CASE WHEN EXISTS (
            SELECT 1 FROM information_schema.triggers 
            WHERE trigger_name = 'applications_status_email_trigger'
        ) THEN 'SUCCESS' ELSE 'FAILED' END as status,
        'Email trigger check'::TEXT as message,
        jsonb_build_object(
            'trigger_exists', EXISTS (
                SELECT 1 FROM information_schema.triggers 
                WHERE trigger_name = 'applications_status_email_trigger'
            )
        ) as details;
END;
$$ LANGUAGE plpgsql;

COMMIT;

-- ============================================================================
-- POST-DEPLOYMENT VERIFICATION
-- ============================================================================

-- Run tests
SELECT * FROM public.test_start_date_fix();

-- Show summary
SELECT 
    '✅ START_DATE FIX COMPLETED' as status,
    'All components installed successfully' as message,
    jsonb_build_object(
        'start_date_column', 'Added to applications table',
        'email_templates', 'Created with 5 default templates',
        'webhook_queue', 'Updated constraint for email operations',
        'email_trigger', 'Auto-sends emails on status change',
        'manual_functions', 'Available for manual email queuing',
        'next_steps', array[
            'Connect your email service (n8n, etc.)',
            'Test email sending with queue_status_email()',
            'Monitor email_queue_status view',
            'Update StatusUpdateDialog.tsx if needed'
        ]
    ) as summary;