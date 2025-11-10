# 📧 Interview System Email Templates

**Email templates cho hệ thống phỏng vấn đa vòng - Interview Routing System**

---

## 📋 Danh sách Templates

1. ✅ **TEMPLATE_INTERVIEW_INVITATION** - Mời ứng viên phỏng vấn (Đã có)
2. 🆕 **TEMPLATE_INTERVIEWER_ASSIGNMENT** - Thông báo người phỏng vấn được giao việc
3. 🆕 **TEMPLATE_INTERVIEWER_REMINDER** - Nhắc nhở người phỏng vấn trước 24h
4. 🆕 **TEMPLATE_EVALUATION_COMPLETED_NOTIFY** - Thông báo HR khi hoàn thành đánh giá
5. 🆕 **TEMPLATE_INTERVIEW_RESCHEDULED** - Thông báo đổi lịch phỏng vấn

---

## 🆕 Template 1: TEMPLATE_INTERVIEWER_ASSIGNMENT

**Mục đích:** Gửi cho người phỏng vấn khi được giao nhiệm vụ đánh giá ứng viên

**Template Code:** `TEMPLATE_INTERVIEWER_ASSIGNMENT`

**Subject:** `[Phân công] Phỏng vấn ứng viên {{candidateName}} - {{interviewRound}}`

**Nội dung:**

```
Kính gửi: {{interviewerTitle}} {{interviewerName}},

Phòng Nhân sự trân trọng thông báo {{interviewerTitle}} được phân công phỏng vấn ứng viên cho vị trí **{{position}}**.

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

{{#if meetingLink}}
🔗 Link họp online: {{meetingLink}}
{{/if}}

📄 TÀI LIỆU THAM KHẢO:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Hồ sơ ứng viên: {{candidateProfileLink}}
• Form đánh giá: {{evaluationFormLink}}

{{#if previousEvaluations}}
• Đánh giá vòng trước: {{previousEvaluationsLink}}
{{/if}}

✅ YÊU CẦU:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. Vui lòng xem hồ sơ ứng viên trước buổi phỏng vấn
2. Chuẩn bị câu hỏi phù hợp với vị trí và vòng phỏng vấn
3. Hoàn thành form đánh giá ngay sau buổi phỏng vấn
4. Nếu cần thay đổi lịch, vui lòng liên hệ HR trước 24 giờ

{{#if notes}}
📝 GHI CHÚ THÊM:
{{notes}}
{{/if}}

Nếu có bất kỳ thắc mắc nào, vui lòng liên hệ:
{{hrContactPerson}} - {{hrContactPhone}} - {{hrContactEmail}}

Trân trọng cảm ơn sự hỗ trợ của {{interviewerTitle}}!

---
Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

Email: nhansu@kienthanhtin.com
Điện thoại: 0919 534 349
Website: www.kienthanhtin.com
```

---

## 🆕 Template 2: TEMPLATE_INTERVIEWER_REMINDER

**Mục đích:** Nhắc nhở người phỏng vấn trước 24h

**Template Code:** `TEMPLATE_INTERVIEWER_REMINDER`

**Subject:** `[Nhắc nhở] Phỏng vấn {{candidateName}} vào ngày mai lúc {{interviewTime}}`

**Nội dung:**

```
Kính gửi: {{interviewerTitle}} {{interviewerName}},

Đây là email nhắc nhở về buổi phỏng vấn sắp diễn ra:

⏰ LỊCH PHỎNG VẤN NGÀY MAI:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Ứng viên: {{candidateName}}
• Vị trí: {{position}}
• Vòng: {{interviewRound}}
• Thời gian: {{interviewDate}} lúc {{interviewTime}}
• Địa điểm: {{interviewLocation}}
• Thời lượng: {{duration}} phút

{{#if meetingLink}}
🔗 Link họp: {{meetingLink}}
{{/if}}

📄 CHUẨN BỊ:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✓ Xem lại hồ sơ ứng viên: {{candidateProfileLink}}
✓ Chuẩn bị câu hỏi phỏng vấn
✓ Sẵn sàng form đánh giá: {{evaluationFormLink}}

{{#if evaluationCriteria}}
📊 TIÊU CHÍ ĐÁNH GIÁ CHỦ YẾU:
• {{evaluationCriteria}}
{{/if}}

Chúc {{interviewerTitle}} có buổi phỏng vấn hiệu quả!

---
Phòng Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN
```

---

## 🆕 Template 3: TEMPLATE_EVALUATION_COMPLETED_NOTIFY

**Mục đích:** Thông báo HR khi người phỏng vấn hoàn thành đánh giá

**Template Code:** `TEMPLATE_EVALUATION_COMPLETED_NOTIFY`

**Subject:** `[Hoàn thành] {{interviewerName}} đã đánh giá {{candidateName}} - {{interviewRound}}`

**Nội dung:**

```
Kính gửi: Phòng Nhân sự,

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

{{#if decisionReason}}
📝 LÝ DO QUYẾT ĐỊNH:
{{decisionReason}}
{{/if}}

{{#if nextAction}}
⏭️ BƯỚC TIẾP THEO:
{{nextAction}}
{{/if}}

🔗 XEM CHI TIẾT: {{evaluationDetailLink}}

---
Hệ thống quản lý tuyển dụng
CÔNG TY TNHH KIÊN THÀNH TÍN
```

---

## 🆕 Template 4: TEMPLATE_INTERVIEW_RESCHEDULED

**Mục đích:** Thông báo khi lịch phỏng vấn thay đổi (gửi cả ứng viên và interviewer)

**Template Code:** `TEMPLATE_INTERVIEW_RESCHEDULED`

**Subject:** `[Đổi lịch] Phỏng vấn {{candidateName}} - {{interviewRound}}`

**Nội dung:**

```
Kính gửi: {{recipientTitle}} {{recipientName}},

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

{{#if newMeetingLink}}
🔗 Link họp mới: {{newMeetingLink}}
{{/if}}

{{#if rescheduleReason}}
📝 LÝ DO ĐỔI LỊCH:
{{rescheduleReason}}
{{/if}}

{{#if isInterviewer}}
📄 Hồ sơ ứng viên: {{candidateProfileLink}}
📝 Form đánh giá: {{evaluationFormLink}}
{{/if}}

{{#if isCandidate}}
📌 LƯU Ý:
• Vui lòng có mặt trước 15 phút
• Mang theo CV bản gốc và giấy tờ liên quan
• Trang phục lịch sự, chuyên nghiệp
{{/if}}

Chúng tôi chân thành xin lỗi vì sự bất tiện này.
Nếu có thắc mắc, vui lòng liên hệ: {{hrContactPerson}} - {{hrContactPhone}}

Trân trọng,

---
Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
CÔNG TY TNHH KIÊN THÀNH TÍN

Email: nhansu@kienthanhtin.com
Điện thoại: 0919 534 349
Website: www.kienthanhtin.com
```

---

## 🔄 Template Variables Reference

### Common Variables (Dùng cho tất cả templates)

| Variable | Mô tả | Ví dụ |
|----------|-------|-------|
| `{{candidateName}}` | Tên ứng viên | "Nguyễn Văn A" |
| `{{candidateTitle}}` | Danh xưng ứng viên | "Anh", "Chị" |
| `{{candidateEmail}}` | Email ứng viên | "nguyenvana@email.com" |
| `{{candidatePhone}}` | SĐT ứng viên | "0912345678" |
| `{{position}}` | Vị trí ứng tuyển | "Nhân viên IT" |
| `{{interviewRound}}` | Vòng phỏng vấn | "Phỏng vấn vòng 1", "Phỏng vấn vòng 2" |
| `{{interviewDate}}` | Ngày phỏng vấn | "15/11/2025" |
| `{{interviewTime}}` | Giờ phỏng vấn | "14:00" |
| `{{interviewLocation}}` | Địa điểm | "Văn phòng Công ty" |
| `{{duration}}` | Thời lượng (phút) | "60" |

### Interviewer-Specific Variables

| Variable | Mô tả | Ví dụ |
|----------|-------|-------|
| `{{interviewerName}}` | Tên người phỏng vấn | "Trần Văn B" |
| `{{interviewerTitle}}` | Danh xưng | "Anh", "Chị" |
| `{{interviewerEmail}}` | Email | "tranvanb@ktt.com" |
| `{{interviewerRole}}` | Vai trò | "Technical Lead" |

### System Links

| Variable | Mô tả |
|----------|-------|
| `{{candidateProfileLink}}` | Link xem hồ sơ ứng viên |
| `{{evaluationFormLink}}` | Link form đánh giá |
| `{{evaluationDetailLink}}` | Link chi tiết đánh giá |
| `{{previousEvaluationsLink}}` | Link đánh giá vòng trước |
| `{{meetingLink}}` | Link họp online (Zoom/Meet) |

### HR Contact

| Variable | Mô tả |
|----------|-------|
| `{{hrContactPerson}}` | Tên người HR liên hệ |
| `{{hrContactPhone}}` | SĐT HR |
| `{{hrContactEmail}}` | Email HR |

---

## 📝 SQL Script - Insert Templates vào Database

```sql
-- Template 2: Interviewer Assignment
INSERT INTO email_templates (
  template_code,
  template_name,
  subject,
  body_html,
  body_text,
  category,
  is_active,
  variables,
  description
) VALUES (
  'TEMPLATE_INTERVIEWER_ASSIGNMENT',
  'Thông báo phân công phỏng vấn',
  '[Phân công] Phỏng vấn ứng viên {{candidateName}} - {{interviewRound}}',
  -- HTML body (see full template above)
  '<p>Kính gửi: {{interviewerTitle}} {{interviewerName}},</p>...',
  -- Text body
  'Kính gửi: {{interviewerTitle}} {{interviewerName}},...',
  'INTERVIEW',
  true,
  ARRAY['candidateName', 'candidateEmail', 'candidatePhone', 'position', 'interviewRound',
        'interviewDate', 'interviewTime', 'interviewLocation', 'duration', 'meetingLink',
        'interviewerName', 'interviewerTitle', 'candidateProfileLink', 'evaluationFormLink',
        'hrContactPerson', 'hrContactPhone', 'hrContactEmail', 'notes'],
  'Email gửi cho người phỏng vấn khi được giao nhiệm vụ đánh giá ứng viên'
);

-- Template 3: Interviewer Reminder
INSERT INTO email_templates (
  template_code,
  template_name,
  subject,
  body_html,
  body_text,
  category,
  is_active,
  variables,
  description
) VALUES (
  'TEMPLATE_INTERVIEWER_REMINDER',
  'Nhắc nhở phỏng vấn',
  '[Nhắc nhở] Phỏng vấn {{candidateName}} vào ngày mai lúc {{interviewTime}}',
  '<p>Kính gửi: {{interviewerTitle}} {{interviewerName}},</p>...',
  'Kính gửi: {{interviewerTitle}} {{interviewerName}},...',
  'INTERVIEW',
  true,
  ARRAY['candidateName', 'position', 'interviewRound', 'interviewDate', 'interviewTime',
        'interviewLocation', 'duration', 'meetingLink', 'interviewerName', 'interviewerTitle',
        'candidateProfileLink', 'evaluationFormLink', 'evaluationCriteria'],
  'Email nhắc nhở người phỏng vấn trước 24h'
);

-- Template 4: Evaluation Completed Notify
INSERT INTO email_templates (
  template_code,
  template_name,
  subject,
  body_html,
  body_text,
  category,
  is_active,
  variables,
  description
) VALUES (
  'TEMPLATE_EVALUATION_COMPLETED_NOTIFY',
  'Thông báo hoàn thành đánh giá',
  '[Hoàn thành] {{interviewerName}} đã đánh giá {{candidateName}} - {{interviewRound}}',
  '<p>Kính gửi: Phòng Nhân sự,</p>...',
  'Kính gửi: Phòng Nhân sự,...',
  'INTERVIEW',
  true,
  ARRAY['candidateName', 'position', 'interviewRound', 'interviewerName', 'interviewerRole',
        'evaluatedAt', 'evaluationType', 'overallRating', 'technicalRating', 'culturalRating',
        'communicationRating', 'decisionReason', 'nextAction', 'evaluationDetailLink'],
  'Email thông báo HR khi người phỏng vấn hoàn thành đánh giá'
);

-- Template 5: Interview Rescheduled
INSERT INTO email_templates (
  template_code,
  template_name,
  subject,
  body_html,
  body_text,
  category,
  is_active,
  variables,
  description
) VALUES (
  'TEMPLATE_INTERVIEW_RESCHEDULED',
  'Thông báo đổi lịch phỏng vấn',
  '[Đổi lịch] Phỏng vấn {{candidateName}} - {{interviewRound}}',
  '<p>Kính gửi: {{recipientTitle}} {{recipientName}},</p>...',
  'Kính gửi: {{recipientTitle}} {{recipientName}},...',
  'INTERVIEW',
  true,
  ARRAY['recipientName', 'recipientTitle', 'candidateName', 'position', 'interviewRound',
        'oldInterviewDate', 'oldInterviewTime', 'oldInterviewLocation',
        'newInterviewDate', 'newInterviewTime', 'newInterviewLocation', 'duration',
        'newMeetingLink', 'rescheduleReason', 'isInterviewer', 'isCandidate',
        'hrContactPerson', 'hrContactPhone'],
  'Email thông báo khi lịch phỏng vấn thay đổi'
);
```

---

## 🎯 Workflow Email Automation

### Khi tạo lịch phỏng vấn mới:

1. **Gửi TEMPLATE_INTERVIEWER_ASSIGNMENT** → Người phỏng vấn
2. **Gửi TEMPLATE_INTERVIEW_INVITATION** → Ứng viên (template có sẵn)
3. **Schedule TEMPLATE_INTERVIEWER_REMINDER** → 24h trước phỏng vấn

### Khi người phỏng vấn hoàn thành đánh giá:

1. **Gửi TEMPLATE_EVALUATION_COMPLETED_NOTIFY** → HR Team
2. Nếu ACCEPT → Tự động trigger scheduling vòng tiếp theo
3. Nếu REJECT → Gửi TEMPLATE_POLITE_REJECTION cho ứng viên

### Khi đổi lịch:

1. **Gửi TEMPLATE_INTERVIEW_RESCHEDULED** → Người phỏng vấn
2. **Gửi TEMPLATE_INTERVIEW_RESCHEDULED** → Ứng viên (với biến `isCandidate=true`)
3. Hủy reminder cũ, schedule reminder mới

---

**Last Updated:** 2025-11-10
**Status:** Ready for Implementation
**Version:** 1.0
