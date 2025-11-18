# 📋 Summary - Đã Fix 3 Vấn đề Calendar và Email

## ✅ Vấn đề đã Fix

### 1. ✅ Duplicate Calendar Events
**Vấn đề**: Khi lên lịch phỏng vấn nhiều lần cho cùng một ứng viên, calendar events bị tạo trùng lặp.

**Fix**:
- Thêm duplicate check trong trigger `auto_create_calendar_event_for_interview()`
- Trigger sẽ kiểm tra xem đã có calendar event nào với `interview_schedule_id` đó chưa
- Nếu đã tồn tại → Skip, không tạo duplicate
- File: `FIX_DUPLICATE_AND_EMAIL.sql` (Part 1)

### 2. ✅ Email Templates Cho Người Phỏng Vấn
**Vấn đề**: Thiếu hoặc chưa active email templates cho interviewer assignment.

**Fix**:
- Tạo/update template `TEMPLATE_INTERVIEWER_ASSIGNMENT` (gửi cho người phỏng vấn)
- Tạo/update template `TEMPLATE_INTERVIEW_INVITATION` (gửi cho ứng viên)
- Ensure templates có status `is_active = true`
- File: `FIX_DUPLICATE_AND_EMAIL.sql` (Part 2)

**Template Variables**:
```
TEMPLATE_INTERVIEWER_ASSIGNMENT:
- {{candidateName}}, {{candidateEmail}}, {{candidatePhone}}
- {{position}}, {{interviewRound}}
- {{interviewDate}}, {{interviewTime}}, {{interviewLocation}}
- {{duration}}, {{meetingLink}}, {{notes}}
- {{candidateProfileLink}}, {{evaluationFormLink}}
- {{hrContactPerson}}, {{hrContactPhone}}, {{hrContactEmail}}
```

### 3. ✅ Nút Gửi Lại Email Ở Interviewer Dashboard
**Vấn đề**: Người phỏng vấn không có cách gửi lại email nếu không nhận được.

**Fix**:
- Thêm nút "Gửi lại" bên cạnh nút "Đánh giá" cho mỗi interview card
- Khi click, gọi `InterviewSchedulingService.resendInterviewNotifications()`
- Options: `sendToInterviewer: true, sendToCandidate: false`
- Toast notification khi thành công/thất bại
- File: `src/pages/InterviewerDashboard.tsx`

## 📂 Files Đã Tạo/Sửa

### Files Mới:
1. **FIX_DUPLICATE_AND_EMAIL.sql** - Migration chính để fix
2. **HOW_TO_FIX_EMAIL.md** - Hướng dẫn troubleshooting chi tiết
3. **scripts/check-email-setup.ts** - Script kiểm tra email system

### Files Đã Sửa:
1. **src/pages/InterviewerDashboard.tsx** - Thêm nút gửi lại email

## 🚀 Cách Apply Fix

### Bước 1: Apply Migration (BẮT BUỘC)
```bash
# 1. Mở Supabase Dashboard
https://gfsokdunlgahmjdarwaf.supabase.co

# 2. Vào SQL Editor
Dashboard → SQL Editor → + New query

# 3. Copy toàn bộ file FIX_DUPLICATE_AND_EMAIL.sql
# 4. Paste vào SQL Editor
# 5. Click RUN

# ✅ Bạn sẽ thấy verification report:
# - Duplicate calendar events count
# - Email templates active count
# - Email config keys count
```

### Bước 2: Check Email Setup (TUỲ CHỌN)
```bash
npx tsx scripts/check-email-setup.ts
```

Sẽ kiểm tra:
- ✅ SMTP config (7 keys trong app_config)
- ✅ Email templates tồn tại và active
- ✅ Trigger function hoạt động
- ✅ Duplicate calendar events
- ✅ Email logs gần đây

### Bước 3: Deploy Frontend
```bash
# Build và deploy frontend
npm run build

# Hoặc restart dev server
npm run dev
```

Sau khi deploy, refresh browser (Ctrl+F5) để thấy nút "Gửi lại" mới.

## 🧪 Test Flow

### Test 1: Calendar không bị duplicate
```bash
# 1. Vào trang Schedule Interview
# 2. Chọn một candidate
# 3. Lên lịch phỏng vấn → Click "Lưu"
# 4. Check calendar_events table
SELECT * FROM calendar_events WHERE interview_schedule_id = '<interview_id>';
# Kết quả: Chỉ có 1 row

# 5. Thử lên lịch lại (edit) cho cùng interview
# 6. Check lại calendar_events
# Kết quả: VẪN chỉ có 1 row (không duplicate)
```

### Test 2: Email gửi đến interviewer
```bash
# 1. Lên lịch phỏng vấn mới
# 2. Check Console (F12)
📧 Sending interview notifications for schedule: <id>
→ Sending INTERVIEWER_ASSIGNMENT to <email>
✅ Interviewer assignment email sent successfully

# 3. Check email_logs table
SELECT * FROM email_logs
WHERE template_code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT'
ORDER BY sent_at DESC
LIMIT 1;

# Kết quả: status = 'SENT'
```

### Test 3: Nút Gửi lại email
```bash
# 1. Login với tài khoản interviewer
# 2. Vào Interviewer Dashboard
# 3. Tìm một interview đang pending (chưa đánh giá)
# 4. Click nút "Gửi lại" (icon Send)
# 5. Đợi toast notification: "Email đã được gửi lại thành công!"
# 6. Check email_logs table → có record mới với status = 'SENT'
```

## 🔍 Verification Queries

### Check duplicate calendar events
```sql
SELECT
  interview_schedule_id,
  COUNT(*) as duplicate_count,
  STRING_AGG(id::text, ', ') as event_ids
FROM calendar_events
WHERE interview_schedule_id IS NOT NULL
GROUP BY interview_schedule_id
HAVING COUNT(*) > 1
ORDER BY COUNT(*) DESC;

-- Kết quả mong muốn: 0 rows (không có duplicate)
```

### Check email templates
```sql
SELECT template_code, template_name, is_active, category
FROM email_templates
WHERE template_code IN ('TEMPLATE_INTERVIEWER_ASSIGNMENT', 'TEMPLATE_INTERVIEW_INVITATION')
ORDER BY template_code;

-- Kết quả mong muốn: 2 rows, cả 2 đều is_active = true
```

### Check recent emails
```sql
SELECT
  status,
  recipient_email,
  template_code,
  subject,
  sent_at,
  error_message
FROM email_logs
ORDER BY sent_at DESC
LIMIT 10;

-- Check xem có email nào với status = 'SENT' không
```

### Check SMTP config
```sql
SELECT key, LENGTH(value) as value_length, created_at
FROM app_config
WHERE key LIKE 'smtp_%'
ORDER BY key;

-- Kết quả mong muốn: 7 rows
-- smtp_host, smtp_port, smtp_secure, smtp_username, smtp_password,
-- smtp_from_email, smtp_from_name
```

## 🐛 Troubleshooting

### Nếu email vẫn không gửi được:

**1. Check SMTP config**
```sql
SELECT key, value FROM app_config WHERE key LIKE 'smtp_%';
```
Nếu thiếu → Thêm config (xem HOW_TO_FIX_EMAIL.md)

**2. Check template active**
```sql
UPDATE email_templates
SET is_active = true
WHERE template_code IN ('TEMPLATE_INTERVIEWER_ASSIGNMENT', 'TEMPLATE_INTERVIEW_INVITATION');
```

**3. Test manual trong Console**
```javascript
const result = await window.UnifiedEmailService.sendUnifiedEmail({
  to: 'your-email@gmail.com',
  candidateName: 'Test',
  templateCode: 'TEMPLATE_INTERVIEWER_ASSIGNMENT',
  variables: {
    interviewerName: 'Test Interviewer',
    candidateName: 'Test Candidate',
    candidateEmail: 'test@example.com',
    candidatePhone: '0123456789',
    position: 'Software Engineer',
    interviewRound: 'Vòng 1',
    interviewDate: 'Thứ Hai, 18/11/2025',
    interviewTime: '10:00',
    interviewLocation: 'HCM Office',
    duration: '60',
    meetingLink: '',
    notes: '',
    candidateProfileLink: '/candidates/123',
    evaluationFormLink: '/evaluations',
    hrContactPerson: 'HR Manager',
    hrContactPhone: '0919 534 349',
    hrContactEmail: 'hr@example.com'
  }
});
console.log('Result:', result);
```

### Nếu vẫn có duplicate:

**Clean up duplicates (giữ lại event đầu tiên)**
```sql
WITH duplicates AS (
  SELECT id,
         interview_schedule_id,
         ROW_NUMBER() OVER (PARTITION BY interview_schedule_id ORDER BY created_at ASC) as rn
  FROM calendar_events
  WHERE interview_schedule_id IS NOT NULL
)
DELETE FROM calendar_events
WHERE id IN (
  SELECT id FROM duplicates WHERE rn > 1
);
```

## 📊 Success Criteria

Sau khi apply fix, bạn sẽ thấy:

- ✅ Lên lịch phỏng vấn → Calendar event tự động tạo (KHÔNG duplicate)
- ✅ Email gửi đến người phỏng vấn ngay lập tức
- ✅ Email logs có status = 'SENT'
- ✅ Interviewer Dashboard có nút "Gửi lại"
- ✅ Click "Gửi lại" → Email được gửi lại thành công
- ✅ Toast notifications rõ ràng (success/error)

## 📖 Tài liệu tham khảo

- **HOW_TO_FIX_EMAIL.md** - Hướng dẫn troubleshooting chi tiết
- **FIX_DUPLICATE_AND_EMAIL.sql** - Migration SQL
- **scripts/check-email-setup.ts** - Script kiểm tra

## 🔗 Flow hoàn chỉnh

```
1. User lên lịch phỏng vấn
   ↓
2. INSERT vào interview_schedules
   ↓
3. Trigger: auto_create_calendar_event_for_interview()
   ↓
4. Check duplicate → Nếu chưa tồn tại → INSERT calendar_events
   ↓
5. InterviewSchedulingService.sendInterviewNotifications()
   ↓
6. UnifiedEmailService.sendUnifiedEmail()
   ↓
7. Email gửi đến interviewer (TEMPLATE_INTERVIEWER_ASSIGNMENT)
   ↓
8. Log vào email_logs với status = 'SENT'
   ↓
9. Toast notification: "Lịch phỏng vấn đã tạo và gửi email thành công"
```

---

✅ **Tất cả đã được commit và push lên branch `claude/schedule-interview-email-01WLArzJmfpPNBMbR9J4xu2h`**

Commit: `9787b5b - fix: Duplicate calendar events + Email notifications for interviewers`
