-- ============================================================================
-- Add Notification Content, Attachments & Links
-- Created: 2025-09-30
-- Purpose: Email notifications need rich content, attachments, and action links
-- Requirement: Users need to know WHAT expired and see relevant documents
-- ============================================================================

-- ========== CONTRACTS TABLE - Rich Notification Content ==========

-- Email template configuration
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS email_template_id UUID; -- Link to email_templates table
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS custom_notification_message TEXT; -- Custom message for this contract

-- Subject line customization
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS notification_subject_template TEXT DEFAULT 'Contract Expiring: {{contract_title}}';

-- Email body includes
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS include_contract_summary BOOLEAN DEFAULT true;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS include_financial_details BOOLEAN DEFAULT false; -- Hide $ from some recipients
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS include_contact_info BOOLEAN DEFAULT true;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS include_renewal_instructions TEXT; -- How to renew

-- Attachments
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS attachment_urls TEXT[]; -- Existing - URLs to files
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS notification_attachment_urls TEXT[]; -- Files to attach in email
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS auto_attach_signed_contract BOOLEAN DEFAULT false;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS auto_attach_latest_invoice BOOLEAN DEFAULT false;

-- Quick action links in email
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS renewal_form_url TEXT; -- Direct link to renewal form
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS vendor_portal_url TEXT; -- Vendor's renewal portal
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS approval_link_template TEXT DEFAULT '/contracts/{{id}}/approve';

COMMENT ON COLUMN contracts.notification_attachment_urls IS 'Files to auto-attach when sending notifications';
COMMENT ON COLUMN contracts.renewal_form_url IS 'Direct link in email for quick renewal';


-- ========== USER_RESOURCES TABLE - Notification Content ==========

-- Email content
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS email_template_id UUID;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS notification_subject_template TEXT DEFAULT 'Resource Expiry: {{resource_name}}';
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS custom_notification_message TEXT;

-- What to include in email
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS include_access_credentials BOOLEAN DEFAULT false; -- Security concern
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS include_usage_statistics BOOLEAN DEFAULT true;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS include_renewal_cost BOOLEAN DEFAULT false;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS include_handover_checklist BOOLEAN DEFAULT true;

-- Attachments
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS attachment_urls TEXT[];
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS notification_attachment_urls TEXT[];
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS auto_attach_user_guide BOOLEAN DEFAULT false;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS user_guide_url TEXT;

-- Action links
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS renewal_request_url TEXT;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS return_checklist_url TEXT;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS support_ticket_url TEXT;

COMMENT ON COLUMN user_resources.include_access_credentials IS 'WARNING: Only enable for secure delivery channels';


-- ========== BASIC_ASSETS TABLE - Notification Content ==========

-- Email content
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS email_template_id UUID;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS notification_subject_template TEXT DEFAULT 'Asset Alert: {{asset_name}}';
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS custom_notification_message TEXT;

-- What to include
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS include_asset_photo BOOLEAN DEFAULT true;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS include_maintenance_history BOOLEAN DEFAULT true;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS include_warranty_details BOOLEAN DEFAULT true;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS include_financial_details BOOLEAN DEFAULT false;

-- Photos and documents
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS asset_photo_urls TEXT[]; -- Photos of the asset
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS maintenance_manual_url TEXT;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS warranty_certificate_url TEXT;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS purchase_invoice_url TEXT;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS notification_attachment_urls TEXT[];

-- Action links
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS maintenance_booking_url TEXT; -- Link to book service
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS warranty_claim_url TEXT; -- Vendor warranty portal
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS replacement_request_url TEXT;

COMMENT ON COLUMN basic_assets.asset_photo_urls IS 'Photos embedded in notification emails';
COMMENT ON COLUMN basic_assets.maintenance_booking_url IS 'Quick link in email to schedule maintenance';


-- ========== NETWORK_DEVICES TABLE - Alert Content ==========

-- Alert content
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS email_template_id UUID;
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS alert_subject_template TEXT DEFAULT 'Network Alert: {{device_name}}';
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS custom_alert_message TEXT;

-- What to include in alerts
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS include_performance_graphs BOOLEAN DEFAULT true;
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS include_config_snapshot BOOLEAN DEFAULT false;
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS include_recent_logs BOOLEAN DEFAULT true;
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS include_connected_devices BOOLEAN DEFAULT false;

-- Documentation
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS device_manual_url TEXT;
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS config_backup_url TEXT;
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS troubleshooting_guide_url TEXT;
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS notification_attachment_urls TEXT[];

-- Action links
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS admin_panel_url TEXT; -- Direct login to device
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS monitoring_dashboard_url TEXT;
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS incident_report_url TEXT;

COMMENT ON COLUMN network_devices.admin_panel_url IS 'Quick access link in alert emails';


-- ========== UPDATE NOTIFICATION_LOGS TABLE ==========

-- Add rich content tracking to notification logs
ALTER TABLE notification_logs ADD COLUMN IF NOT EXISTS notification_content_html TEXT; -- Full HTML email sent
ALTER TABLE notification_logs ADD COLUMN IF NOT EXISTS notification_content_text TEXT; -- Plain text version

-- Attachments sent
ALTER TABLE notification_logs ADD COLUMN IF NOT EXISTS attachments_sent TEXT[]; -- List of file URLs attached
ALTER TABLE notification_logs ADD COLUMN IF NOT EXISTS attachment_sizes_bytes INTEGER[]; -- Size of each attachment
ALTER TABLE notification_logs ADD COLUMN IF NOT EXISTS total_email_size_bytes INTEGER;

-- Links clicked tracking
ALTER TABLE notification_logs ADD COLUMN IF NOT EXISTS action_links JSONB; -- All links in the email
ALTER TABLE notification_logs ADD COLUMN IF NOT EXISTS links_clicked TEXT[]; -- Which links were clicked
ALTER TABLE notification_logs ADD COLUMN IF NOT EXISTS first_link_clicked_at TIMESTAMP WITH TIME ZONE;

-- Email delivery details
ALTER TABLE notification_logs ADD COLUMN IF NOT EXISTS delivery_status VARCHAR(20); -- DELIVERED, BOUNCED, SPAM
ALTER TABLE notification_logs ADD COLUMN IF NOT EXISTS delivery_timestamp TIMESTAMP WITH TIME ZONE;
ALTER TABLE notification_logs ADD COLUMN IF NOT EXISTS bounce_reason TEXT;
ALTER TABLE notification_logs ADD COLUMN IF NOT EXISTS spam_score DECIMAL(3,2);

COMMENT ON COLUMN notification_logs.notification_content_html IS 'Full HTML email for audit trail';
COMMENT ON COLUMN notification_logs.links_clicked IS 'Track user engagement with email';


-- ========== EMAIL TEMPLATES TABLE (Referenced by all tables) ==========

CREATE TABLE IF NOT EXISTS email_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Template identification
    template_name VARCHAR(100) UNIQUE NOT NULL,
    template_code VARCHAR(50) UNIQUE NOT NULL, -- 'CONTRACT_EXPIRY', 'ASSET_WARRANTY'
    description TEXT,
    category VARCHAR(50), -- 'CONTRACT', 'ASSET', 'USER_RESOURCE', 'NETWORK'

    -- Email structure
    subject_template TEXT NOT NULL, -- 'Contract {{contract_number}} expires in {{days_until_expiry}} days'
    body_template_html TEXT NOT NULL, -- HTML template with {{variables}}
    body_template_text TEXT, -- Plain text version

    -- Template variables (for validation)
    available_variables JSONB, -- ["contract_number", "days_until_expiry", "owner_name", ...]
    required_variables TEXT[], -- Must be present in data

    -- Attachments
    default_attachments TEXT[], -- URLs to always attach
    attachment_instructions TEXT, -- What files should be attached

    -- Styling
    email_header_html TEXT, -- Company logo, header
    email_footer_html TEXT, -- Signature, disclaimers
    css_styles TEXT, -- Inline CSS for email

    -- Action buttons in email
    primary_action_button JSONB, -- {"text": "Renew Now", "url": "{{renewal_url}}", "color": "#0066cc"}
    secondary_action_button JSONB,
    tertiary_action_button JSONB,

    -- Settings
    active BOOLEAN DEFAULT true,
    locale VARCHAR(10) DEFAULT 'vi-VN', -- Language
    timezone VARCHAR(50) DEFAULT 'Asia/Ho_Chi_Minh',

    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    last_used_at TIMESTAMP WITH TIME ZONE,
    usage_count INTEGER DEFAULT 0
);

CREATE INDEX idx_email_templates_code ON email_templates(template_code);
CREATE INDEX idx_email_templates_category ON email_templates(category);
CREATE INDEX idx_email_templates_active ON email_templates(active) WHERE active = true;

COMMENT ON TABLE email_templates IS 'Reusable email templates for all notification types';


-- ========== SAMPLE EMAIL TEMPLATES ==========

INSERT INTO email_templates (template_name, template_code, category, subject_template, body_template_html, available_variables, primary_action_button) VALUES
(
    'Contract Expiry Warning',
    'CONTRACT_EXPIRY',
    'CONTRACT',
    '⚠️ Hợp đồng {{contract_title}} sẽ hết hạn trong {{days_until_expiry}} ngày',
    '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Thông báo hết hạn hợp đồng</h2>
        <p>Xin chào <strong>{{owner_name}}</strong>,</p>
        <p>Hợp đồng <strong>{{contract_title}}</strong> của công ty sẽ hết hạn trong <strong>{{days_until_expiry}} ngày</strong>.</p>

        <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3>Thông tin hợp đồng:</h3>
            <ul>
                <li>Mã hợp đồng: {{contract_number}}</li>
                <li>Nhà cung cấp: {{counterparty_name}}</li>
                <li>Ngày hết hạn: {{end_date}}</li>
                <li>Loại hợp đồng: {{contract_type}}</li>
                <li>Phòng ban: {{department}}</li>
            </ul>
        </div>

        <p><strong>Hành động cần thiết:</strong></p>
        <ul>
            <li>Xem xét gia hạn hợp đồng</li>
            <li>Liên hệ nhà cung cấp: {{primary_contact_email}}</li>
            <li>Báo cáo quản lý nếu cần thay đổi</li>
        </ul>

        <p>{{custom_notification_message}}</p>

        <p style="color: #666; font-size: 12px; margin-top: 30px;">
            Email này được gửi tự động từ hệ thống quản lý hợp đồng.<br>
            Liên hệ IT nếu có thắc mắc.
        </p>
    </div>',
    '["contract_title", "days_until_expiry", "owner_name", "contract_number", "counterparty_name", "end_date", "contract_type", "department", "primary_contact_email", "custom_notification_message"]'::jsonb,
    '{"text": "Xem chi tiết & Gia hạn", "url": "/contracts/{{id}}", "color": "#dc2626"}'::jsonb
),
(
    'Asset Warranty Expiring',
    'ASSET_WARRANTY_EXPIRY',
    'ASSET',
    '🔧 Bảo hành {{asset_name}} sẽ hết hạn',
    '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Thông báo hết hạn bảo hành</h2>
        <p>Xin chào <strong>{{owner_name}}</strong>,</p>
        <p>Thiết bị <strong>{{asset_name}}</strong> sẽ hết bảo hành trong <strong>{{days_until_warranty_expiry}} ngày</strong>.</p>

        <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3>Thông tin thiết bị:</h3>
            <ul>
                <li>Mã tài sản: {{asset_code}}</li>
                <li>Loại: {{category}}</li>
                <li>Người sử dụng: {{assigned_to}}</li>
                <li>Phòng ban: {{department}}</li>
                <li>Ngày hết hạn BH: {{warranty_expiry}}</li>
            </ul>
        </div>

        <p><strong>Khuyến nghị:</strong></p>
        <ul>
            <li>Kiểm tra tình trạng thiết bị</li>
            <li>Sửa chữa nếu có vấn đề (còn được BH)</li>
            <li>Cân nhắc mua thêm gói bảo hành</li>
        </ul>
    </div>',
    '["asset_name", "days_until_warranty_expiry", "owner_name", "asset_code", "category", "assigned_to", "department", "warranty_expiry"]'::jsonb,
    '{"text": "Xem thông tin tài sản", "url": "/assets/{{id}}", "color": "#dc2626"}'::jsonb
),
(
    'User Resource Expiry',
    'USER_RESOURCE_EXPIRY',
    'USER_RESOURCE',
    '📧 Tài khoản {{resource_name}} sắp hết hạn',
    '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Thông báo hết hạn tài khoản</h2>
        <p>Xin chào <strong>{{employee_name}}</strong>,</p>
        <p>Tài khoản <strong>{{resource_name}}</strong> của bạn sẽ hết hạn trong <strong>{{days_until_expiry}} ngày</strong>.</p>

        <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3>Thông tin tài khoản:</h3>
            <ul>
                <li>Loại: {{resource_type}}</li>
                <li>Nhân viên: {{employee_name}}</li>
                <li>Phòng ban: {{department}}</li>
                <li>Ngày hết hạn: {{expiry_date}}</li>
            </ul>
        </div>

        <p>Vui lòng liên hệ IT để gia hạn nếu còn sử dụng.</p>
    </div>',
    '["resource_name", "days_until_expiry", "employee_name", "resource_type", "department", "expiry_date"]'::jsonb,
    '{"text": "Yêu cầu gia hạn", "url": "/user-resources/{{id}}/renew", "color": "#dc2626"}'::jsonb
) ON CONFLICT (template_code) DO NOTHING;


-- ========== NOTIFICATION QUEUE TABLE (For scheduled sends) ==========

CREATE TABLE IF NOT EXISTS notification_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- What to send
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    email_template_id UUID REFERENCES email_templates(id),

    -- When to send
    scheduled_send_time TIMESTAMP WITH TIME ZONE NOT NULL,
    priority INTEGER DEFAULT 5, -- 1=highest, 10=lowest

    -- Recipients
    recipients TEXT[] NOT NULL,
    cc_recipients TEXT[],
    bcc_recipients TEXT[],

    -- Content (pre-rendered)
    subject TEXT,
    body_html TEXT,
    body_text TEXT,
    attachments TEXT[],
    action_links JSONB,

    -- Status
    status VARCHAR(20) DEFAULT 'PENDING', -- PENDING, SENT, FAILED, CANCELLED
    sent_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,

    -- Reference to sent notification
    notification_log_id UUID REFERENCES notification_logs(id),

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_notification_queue_scheduled ON notification_queue(scheduled_send_time) WHERE status = 'PENDING';
CREATE INDEX idx_notification_queue_status ON notification_queue(status);
CREATE INDEX idx_notification_queue_priority ON notification_queue(priority, scheduled_send_time);

COMMENT ON TABLE notification_queue IS 'Queue for scheduled email notifications';


-- ========== FUNCTION: Schedule Notification ==========

CREATE OR REPLACE FUNCTION schedule_contract_expiry_notification(
    p_contract_id UUID
) RETURNS UUID AS $$
DECLARE
    v_queue_id UUID;
    v_contract RECORD;
    v_send_time TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Get contract details
    SELECT * INTO v_contract FROM contracts WHERE id = p_contract_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Contract not found';
    END IF;

    -- Calculate when to send (notify_before_days before expiry)
    v_send_time := v_contract.end_date - (v_contract.notify_before_days || ' days')::INTERVAL;

    -- Insert into queue
    INSERT INTO notification_queue (
        entity_type,
        entity_id,
        email_template_id,
        scheduled_send_time,
        recipients,
        cc_recipients
    ) VALUES (
        'contract',
        p_contract_id,
        (SELECT id FROM email_templates WHERE template_code = 'CONTRACT_EXPIRY' LIMIT 1),
        v_send_time,
        ARRAY[v_contract.contract_owner_email] || COALESCE(v_contract.notification_recipients, ARRAY[]::TEXT[]),
        v_contract.cc_recipients
    ) RETURNING id INTO v_queue_id;

    RETURN v_queue_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION schedule_contract_expiry_notification IS 'Auto-schedule email notification for contract expiry';
