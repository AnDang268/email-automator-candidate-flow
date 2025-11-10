-- ================================================================================
-- MIGRATION: Add Interview Routing System Email Templates
-- Date: 2025-11-10
-- Description: Insert 4 new email templates for interview routing workflow
-- ================================================================================

-- Template 1: TEMPLATE_INTERVIEWER_ASSIGNMENT
-- Thông báo người phỏng vấn được giao việc
-- ============================================================================

INSERT INTO email_templates (
  template_code,
  template_name,
  subject_template,
  body_template_text,
  body_template_html,
  category,
  is_active,
  required_variables,
  description,
  created_at,
  updated_at
) VALUES (
  'TEMPLATE_INTERVIEWER_ASSIGNMENT',
  'Thông báo phân công phỏng vấn',
  '[Phân công] Phỏng vấn ứng viên {{candidateName}} - {{interviewRound}}',

  -- Plain text body
  'Kính gửi: {{interviewerTitle}} {{interviewerName}},

Phòng Nhân sự trân trọng thông báo {{interviewerTitle}} được phân công phỏng vấn ứng viên cho vị trí {{position}}.

📋 THÔNG TIN ỨNG VIÊN:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Họ tên: {{candidateName}}
• Vị trí ứng tuyển: {{position}}
• Email: {{candidateEmail}}
• Điện thoại: {{candidatePhone}}
• Vòng phỏng vấn: {{interviewRound}}

📅 LỊCH PHỎNG VẤN:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Ngày: {{interviewDate}}
• Giờ: {{interviewTime}}
• Địa điểm: {{interviewLocation}}
• Thời lượng: {{duration}} phút

{{meetingLink}}

📄 TÀI LIỆU THAM KHẢO:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Hồ sơ ứng viên: {{candidateProfileLink}}
• Form đánh giá: {{evaluationFormLink}}

✅ YÊU CẦU:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. Vui lòng xem hồ sơ ứng viên trước buổi phỏng vấn
2. Chuẩn bị câu hỏi phù hợp với vị trí và vòng phỏng vấn
3. Hoàn thành form đánh giá ngay sau buổi phỏng vấn
4. Nếu cần thay đổi lịch, vui lòng liên hệ HR trước 24 giờ

{{notes}}

Nếu có bất kỳ thắc mắc nào, vui lòng liên hệ:
{{hrContactPerson}} - {{hrContactPhone}} - {{hrContactEmail}}

Trân trọng cảm ơn sự hỗ trợ của {{interviewerTitle}}!

---
Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

Email: nhansu@kienthanhtin.com
Điện thoại: 0919 534 349
Website: www.kienthanhtin.com',

  -- HTML body
  '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
    <p>Kính gửi: {{interviewerTitle}} {{interviewerName}},</p>

    <p>Phòng Nhân sự trân trọng thông báo {{interviewerTitle}} được phân công phỏng vấn ứng viên cho vị trí <strong>{{position}}</strong>.</p>

    <div style="background-color: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
      <h3 style="color: #2563eb; margin-top: 0;">📋 THÔNG TIN ỨNG VIÊN</h3>
      <ul style="list-style: none; padding: 0;">
        <li>• Họ tên: <strong>{{candidateName}}</strong></li>
        <li>• Vị trí ứng tuyển: {{position}}</li>
        <li>• Email: {{candidateEmail}}</li>
        <li>• Điện thoại: {{candidatePhone}}</li>
        <li>• Vòng phỏng vấn: <strong>{{interviewRound}}</strong></li>
      </ul>
    </div>

    <div style="background-color: #eff6ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
      <h3 style="color: #2563eb; margin-top: 0;">📅 LỊCH PHỎNG VẤN</h3>
      <ul style="list-style: none; padding: 0;">
        <li>• Ngày: <strong>{{interviewDate}}</strong></li>
        <li>• Giờ: <strong>{{interviewTime}}</strong></li>
        <li>• Địa điểm: {{interviewLocation}}</li>
        <li>• Thời lượng: {{duration}} phút</li>
      </ul>
      {{meetingLink}}
    </div>

    <div style="background-color: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
      <h3 style="color: #d97706; margin-top: 0;">📄 TÀI LIỆU THAM KHẢO</h3>
      <ul style="list-style: none; padding: 0;">
        <li>• <a href="{{candidateProfileLink}}" style="color: #2563eb;">Hồ sơ ứng viên</a></li>
        <li>• <a href="{{evaluationFormLink}}" style="color: #2563eb;">Form đánh giá</a></li>
      </ul>
    </div>

    <div style="background-color: #dcfce7; padding: 15px; border-radius: 8px; margin: 20px 0;">
      <h3 style="color: #16a34a; margin-top: 0;">✅ YÊU CẦU</h3>
      <ol style="padding-left: 20px;">
        <li>Vui lòng xem hồ sơ ứng viên trước buổi phỏng vấn</li>
        <li>Chuẩn bị câu hỏi phù hợp với vị trí và vòng phỏng vấn</li>
        <li>Hoàn thành form đánh giá ngay sau buổi phỏng vấn</li>
        <li>Nếu cần thay đổi lịch, vui lòng liên hệ HR trước 24 giờ</li>
      </ol>
    </div>

    {{notes}}

    <p>Nếu có bất kỳ thắc mắc nào, vui lòng liên hệ:<br/>
    {{hrContactPerson}} - {{hrContactPhone}} - {{hrContactEmail}}</p>

    <p>Trân trọng cảm ơn sự hỗ trợ của {{interviewerTitle}}!</p>

    <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;"/>

    <div style="font-size: 12px; color: #6b7280;">
      <p style="margin: 5px 0;"><strong>Phòng Nhân sự</strong></p>
      <p style="margin: 5px 0;">Bộ phận Hành chính – Nhân sự</p>
      <p style="margin: 5px 0;">CÔNG TY TNHH KIÊN THÀNH TÍN</p>
      <p style="margin: 5px 0;">Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349</p>
      <p style="margin: 5px 0;">Website: www.kienthanhtin.com</p>
    </div>
  </div>',

  'INTERVIEW',
  true,
  ARRAY['candidateName', 'candidateEmail', 'candidatePhone', 'position', 'interviewRound',
        'interviewDate', 'interviewTime', 'interviewLocation', 'duration', 'meetingLink',
        'interviewerName', 'interviewerTitle', 'candidateProfileLink', 'evaluationFormLink',
        'hrContactPerson', 'hrContactPhone', 'hrContactEmail', 'notes'],
  'Email gửi cho người phỏng vấn khi được giao nhiệm vụ đánh giá ứng viên',
  NOW(),
  NOW()
) ON CONFLICT (template_code) DO UPDATE SET
  template_name = EXCLUDED.template_name,
  subject_template = EXCLUDED.subject_template,
  body_template_text = EXCLUDED.body_template_text,
  body_template_html = EXCLUDED.body_template_html,
  required_variables = EXCLUDED.required_variables,
  description = EXCLUDED.description,
  updated_at = NOW();

-- Template 2: TEMPLATE_INTERVIEWER_REMINDER
-- Nhắc nhở người phỏng vấn trước 24h
-- ============================================================================

INSERT INTO email_templates (
  template_code,
  template_name,
  subject_template,
  body_template_text,
  body_template_html,
  category,
  is_active,
  required_variables,
  description,
  created_at,
  updated_at
) VALUES (
  'TEMPLATE_INTERVIEWER_REMINDER',
  'Nhắc nhở phỏng vấn',
  '[Nhắc nhở] Phỏng vấn {{candidateName}} vào ngày mai lúc {{interviewTime}}',

  -- Plain text body
  'Kính gửi: {{interviewerTitle}} {{interviewerName}},

Đây là email nhắc nhở về buổi phỏng vấn sắp diễn ra:

⏰ LỊCH PHỎNG VẤN NGÀY MAI:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Ứng viên: {{candidateName}}
• Vị trí: {{position}}
• Vòng: {{interviewRound}}
• Thời gian: {{interviewDate}} lúc {{interviewTime}}
• Địa điểm: {{interviewLocation}}
• Thời lượng: {{duration}} phút

{{meetingLink}}

📄 CHUẨN BỊ:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✓ Xem lại hồ sơ ứng viên: {{candidateProfileLink}}
✓ Chuẩn bị câu hỏi phỏng vấn
✓ Sẵn sàng form đánh giá: {{evaluationFormLink}}

Chúc {{interviewerTitle}} có buổi phỏng vấn hiệu quả!

---
Phòng Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN',

  -- HTML body
  '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
    <p>Kính gửi: {{interviewerTitle}} {{interviewerName}},</p>

    <p>Đây là email nhắc nhở về buổi phỏng vấn sắp diễn ra:</p>

    <div style="background-color: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #d97706;">
      <h3 style="color: #d97706; margin-top: 0;">⏰ LỊCH PHỎNG VẤN NGÀY MAI</h3>
      <ul style="list-style: none; padding: 0; font-size: 16px;">
        <li>• Ứng viên: <strong>{{candidateName}}</strong></li>
        <li>• Vị trí: {{position}}</li>
        <li>• Vòng: {{interviewRound}}</li>
        <li>• Thời gian: <strong>{{interviewDate}} lúc {{interviewTime}}</strong></li>
        <li>• Địa điểm: {{interviewLocation}}</li>
        <li>• Thời lượng: {{duration}} phút</li>
      </ul>
      {{meetingLink}}
    </div>

    <div style="background-color: #dcfce7; padding: 15px; border-radius: 8px; margin: 20px 0;">
      <h3 style="color: #16a34a; margin-top: 0;">📄 CHUẨN BỊ</h3>
      <ul style="padding-left: 20px;">
        <li>✓ <a href="{{candidateProfileLink}}" style="color: #2563eb;">Xem lại hồ sơ ứng viên</a></li>
        <li>✓ Chuẩn bị câu hỏi phỏng vấn</li>
        <li>✓ <a href="{{evaluationFormLink}}" style="color: #2563eb;">Sẵn sàng form đánh giá</a></li>
      </ul>
    </div>

    <p>Chúc {{interviewerTitle}} có buổi phỏng vấn hiệu quả!</p>

    <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;"/>

    <div style="font-size: 12px; color: #6b7280;">
      <p style="margin: 5px 0;"><strong>Phòng Nhân sự</strong></p>
      <p style="margin: 5px 0;">CÔNG TY TNHH KIÊN THÀNH TÍN</p>
    </div>
  </div>',

  'INTERVIEW',
  true,
  ARRAY['candidateName', 'position', 'interviewRound', 'interviewDate', 'interviewTime',
        'interviewLocation', 'duration', 'meetingLink', 'interviewerName', 'interviewerTitle',
        'candidateProfileLink', 'evaluationFormLink'],
  'Email nhắc nhở người phỏng vấn trước 24h',
  NOW(),
  NOW()
) ON CONFLICT (template_code) DO UPDATE SET
  template_name = EXCLUDED.template_name,
  subject_template = EXCLUDED.subject_template,
  body_template_text = EXCLUDED.body_template_text,
  body_template_html = EXCLUDED.body_template_html,
  required_variables = EXCLUDED.required_variables,
  description = EXCLUDED.description,
  updated_at = NOW();

-- Template 3: TEMPLATE_EVALUATION_COMPLETED_NOTIFY
-- Thông báo HR khi người phỏng vấn hoàn thành đánh giá
-- ============================================================================

INSERT INTO email_templates (
  template_code,
  template_name,
  subject_template,
  body_template_text,
  body_template_html,
  category,
  is_active,
  required_variables,
  description,
  created_at,
  updated_at
) VALUES (
  'TEMPLATE_EVALUATION_COMPLETED_NOTIFY',
  'Thông báo hoàn thành đánh giá',
  '[Hoàn thành] {{interviewerName}} đã đánh giá {{candidateName}} - {{interviewRound}}',

  -- Plain text body
  'Kính gửi: Phòng Nhân sự,

{{interviewerName}} đã hoàn thành đánh giá ứng viên:

📋 THÔNG TIN:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Ứng viên: {{candidateName}}
• Vị trí: {{position}}
• Vòng phỏng vấn: {{interviewRound}}
• Người đánh giá: {{interviewerName}} ({{interviewerRole}})
• Thời gian đánh giá: {{evaluatedAt}}

📊 KẾT QUẢ ĐÁNH GIÁ:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Quyết định: {{evaluationType}}
• Rating tổng thể: {{overallRating}}/5
• Rating kỹ thuật: {{technicalRating}}/5
• Rating văn hóa: {{culturalRating}}/5
• Rating giao tiếp: {{communicationRating}}/5

{{decisionReason}}

{{nextAction}}

🔗 XEM CHI TIẾT: {{evaluationDetailLink}}

---
Hệ thống quản lý tuyển dụng
CÔNG TY TNHH KIÊN THÀNH TÍN',

  -- HTML body
  '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
    <p>Kính gửi: Phòng Nhân sự,</p>

    <p><strong>{{interviewerName}}</strong> đã hoàn thành đánh giá ứng viên:</p>

    <div style="background-color: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
      <h3 style="color: #2563eb; margin-top: 0;">📋 THÔNG TIN</h3>
      <ul style="list-style: none; padding: 0;">
        <li>• Ứng viên: <strong>{{candidateName}}</strong></li>
        <li>• Vị trí: {{position}}</li>
        <li>• Vòng phỏng vấn: {{interviewRound}}</li>
        <li>• Người đánh giá: {{interviewerName}} ({{interviewerRole}})</li>
        <li>• Thời gian đánh giá: {{evaluatedAt}}</li>
      </ul>
    </div>

    <div style="background-color: #eff6ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
      <h3 style="color: #2563eb; margin-top: 0;">📊 KẾT QUẢ ĐÁNH GIÁ</h3>
      <ul style="list-style: none; padding: 0;">
        <li>• Quyết định: <strong style="color: #16a34a;">{{evaluationType}}</strong></li>
        <li>• Rating tổng thể: {{overallRating}}/5 ⭐</li>
        <li>• Rating kỹ thuật: {{technicalRating}}/5 ⭐</li>
        <li>• Rating văn hóa: {{culturalRating}}/5 ⭐</li>
        <li>• Rating giao tiếp: {{communicationRating}}/5 ⭐</li>
      </ul>
    </div>

    {{decisionReason}}
    {{nextAction}}

    <div style="text-align: center; margin: 30px 0;">
      <a href="{{evaluationDetailLink}}" style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
        🔗 XEM CHI TIẾT
      </a>
    </div>

    <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;"/>

    <div style="font-size: 12px; color: #6b7280; text-align: center;">
      <p style="margin: 5px 0;">Hệ thống quản lý tuyển dụng</p>
      <p style="margin: 5px 0;">CÔNG TY TNHH KIÊN THÀNH TÍN</p>
    </div>
  </div>',

  'INTERVIEW',
  true,
  ARRAY['candidateName', 'position', 'interviewRound', 'interviewerName', 'interviewerRole',
        'evaluatedAt', 'evaluationType', 'overallRating', 'technicalRating', 'culturalRating',
        'communicationRating', 'decisionReason', 'nextAction', 'evaluationDetailLink'],
  'Email thông báo HR khi người phỏng vấn hoàn thành đánh giá',
  NOW(),
  NOW()
) ON CONFLICT (template_code) DO UPDATE SET
  template_name = EXCLUDED.template_name,
  subject_template = EXCLUDED.subject_template,
  body_template_text = EXCLUDED.body_template_text,
  body_template_html = EXCLUDED.body_template_html,
  required_variables = EXCLUDED.required_variables,
  description = EXCLUDED.description,
  updated_at = NOW();

-- Template 4: TEMPLATE_INTERVIEW_RESCHEDULED
-- Thông báo đổi lịch phỏng vấn
-- ============================================================================

INSERT INTO email_templates (
  template_code,
  template_name,
  subject_template,
  body_template_text,
  body_template_html,
  category,
  is_active,
  required_variables,
  description,
  created_at,
  updated_at
) VALUES (
  'TEMPLATE_INTERVIEW_RESCHEDULED',
  'Thông báo đổi lịch phỏng vấn',
  '[Đổi lịch] Phỏng vấn {{candidateName}} - {{interviewRound}}',

  -- Plain text body
  'Kính gửi: {{recipientTitle}} {{recipientName}},

Phòng Nhân sự trân trọng thông báo có sự thay đổi về lịch phỏng vấn:

❌ LỊCH CŨ (Đã hủy):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Ngày: {{oldInterviewDate}}
• Giờ: {{oldInterviewTime}}
• Địa điểm: {{oldInterviewLocation}}

✅ LỊCH MỚI:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Ứng viên: {{candidateName}}
• Vị trí: {{position}}
• Vòng: {{interviewRound}}
• Ngày: {{newInterviewDate}}
• Giờ: {{newInterviewTime}}
• Địa điểm: {{newInterviewLocation}}
• Thời lượng: {{duration}} phút

{{newMeetingLink}}

{{rescheduleReason}}

Chúng tôi chân thành xin lỗi vì sự bất tiện này.
Nếu có thắc mắc, vui lòng liên hệ: {{hrContactPerson}} - {{hrContactPhone}}

Trân trọng,

---
Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

Email: nhansu@kienthanhtin.com
Điện thoại: 0919 534 349
Website: www.kienthanhtin.com',

  -- HTML body
  '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
    <p>Kính gửi: {{recipientTitle}} {{recipientName}},</p>

    <p>Phòng Nhân sự trân trọng thông báo có sự thay đổi về lịch phỏng vấn:</p>

    <div style="background-color: #fee2e2; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
      <h3 style="color: #dc2626; margin-top: 0;">❌ LỊCH CŨ (Đã hủy)</h3>
      <ul style="list-style: none; padding: 0;">
        <li>• Ngày: {{oldInterviewDate}}</li>
        <li>• Giờ: {{oldInterviewTime}}</li>
        <li>• Địa điểm: {{oldInterviewLocation}}</li>
      </ul>
    </div>

    <div style="background-color: #dcfce7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #16a34a;">
      <h3 style="color: #16a34a; margin-top: 0;">✅ LỊCH MỚI</h3>
      <ul style="list-style: none; padding: 0;">
        <li>• Ứng viên: <strong>{{candidateName}}</strong></li>
        <li>• Vị trí: {{position}}</li>
        <li>• Vòng: {{interviewRound}}</li>
        <li>• Ngày: <strong>{{newInterviewDate}}</strong></li>
        <li>• Giờ: <strong>{{newInterviewTime}}</strong></li>
        <li>• Địa điểm: {{newInterviewLocation}}</li>
        <li>• Thời lượng: {{duration}} phút</li>
      </ul>
      {{newMeetingLink}}
    </div>

    {{rescheduleReason}}

    <p style="color: #6b7280; font-style: italic;">Chúng tôi chân thành xin lỗi vì sự bất tiện này.</p>
    <p>Nếu có thắc mắc, vui lòng liên hệ: {{hrContactPerson}} - {{hrContactPhone}}</p>

    <p>Trân trọng,</p>

    <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;"/>

    <div style="font-size: 12px; color: #6b7280;">
      <p style="margin: 5px 0;"><strong>Phòng Nhân sự</strong></p>
      <p style="margin: 5px 0;">Bộ phận Hành chính – Nhân sự</p>
      <p style="margin: 5px 0;">CÔNG TY TNHH KIÊN THÀNH TÍN</p>
      <p style="margin: 5px 0;">Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349</p>
      <p style="margin: 5px 0;">Website: www.kienthanhtin.com</p>
    </div>
  </div>',

  'INTERVIEW',
  true,
  ARRAY['recipientName', 'recipientTitle', 'candidateName', 'position', 'interviewRound',
        'oldInterviewDate', 'oldInterviewTime', 'oldInterviewLocation',
        'newInterviewDate', 'newInterviewTime', 'newInterviewLocation', 'duration',
        'newMeetingLink', 'rescheduleReason', 'hrContactPerson', 'hrContactPhone'],
  'Email thông báo khi lịch phỏng vấn thay đổi',
  NOW(),
  NOW()
) ON CONFLICT (template_code) DO UPDATE SET
  template_name = EXCLUDED.template_name,
  subject_template = EXCLUDED.subject_template,
  body_template_text = EXCLUDED.body_template_text,
  body_template_html = EXCLUDED.body_template_html,
  required_variables = EXCLUDED.required_variables,
  description = EXCLUDED.description,
  updated_at = NOW();

-- ============================================================================
-- Verification
-- ============================================================================

DO $$
DECLARE
  template_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO template_count
  FROM email_templates
  WHERE template_code IN (
    'TEMPLATE_INTERVIEWER_ASSIGNMENT',
    'TEMPLATE_INTERVIEWER_REMINDER',
    'TEMPLATE_EVALUATION_COMPLETED_NOTIFY',
    'TEMPLATE_INTERVIEW_RESCHEDULED'
  );

  IF template_count = 4 THEN
    RAISE NOTICE '✅ Successfully added/updated 4 interview email templates';
  ELSE
    RAISE WARNING '⚠️  Expected 4 templates but found %', template_count;
  END IF;
END $$;

-- ============================================================================
-- Migration complete
-- ============================================================================
