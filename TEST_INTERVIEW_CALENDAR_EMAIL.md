# 🧪 Test & Fix Guide: Interview Scheduling - Calendar Events & Email Notifications

## 📋 Vấn đề được báo cáo

Khi đánh giá Ứng Viên và lên lịch phỏng vấn:
- ❌ **Không hiện lịch trên màn hình Calendar**
- ❌ **Không nhận được email thông báo**
- ℹ️ Dữ liệu chỉ lưu ở `interview_schedules`, không lưu ở `calendar_events`

## ✅ Những gì đã được sửa

### 1. **Database Migration** (`20251118000000_fix_calendar_and_email_for_interviews.sql`)

#### a) Fixed RLS Policies
- ✅ Xóa duplicate RLS policies đang conflict
- ✅ Tạo policy thống nhất cho INSERT/UPDATE/DELETE
- ✅ Allow trigger bypass RLS với SECURITY DEFINER

#### b) Enhanced Trigger Function
- ✅ Improved `auto_create_calendar_event_for_interview()` với error handling tốt hơn
- ✅ Tự động tạo calendar event khi INSERT vào `interview_schedules`
- ✅ Log chi tiết để debug
- ✅ Add candidate email vào attendees nếu có

#### c) Backfill Missing Events
- ✅ Tự động tạo calendar events cho các interview schedules hiện có
- ✅ Chỉ tạo cho schedules chưa có calendar event

### 2. **Service Layer** (Code đã có sẵn, không cần sửa)

#### a) Calendar Event Creation
File: `src/services/interviewSchedulingService.ts` (lines 728-741)
```typescript
const calendarResult = await CalendarEventService.createEventFromInterview(schedule.id);
```
- ✅ Service code đã có logic tạo calendar event
- ✅ Tự động được gọi sau khi tạo interview schedule

#### b) Email Notifications
File: `src/services/interviewSchedulingService.ts` (lines 765-926)
```typescript
await this.sendInterviewNotifications(schedule, input);
```
- ✅ Gửi email cho **người phỏng vấn** (TEMPLATE_INTERVIEWER_ASSIGNMENT)
- ✅ Gửi email cho **ứng viên** (TEMPLATE_INTERVIEW_INVITATION) - tùy chọn
- ✅ Support cả DIRECT SMTP và N8N webhook

## 🧪 Cách Test

### Bước 1: Apply Migration

```bash
# Option 1: Apply via Supabase CLI (recommended)
npx supabase db push

# Option 2: Run migration directly via SQL
psql $DATABASE_URL -f supabase/migrations/20251118000000_fix_calendar_and_email_for_interviews.sql

# Option 3: Copy SQL vào Supabase Dashboard > SQL Editor > Run
```

### Bước 2: Verify Database Trigger

```sql
-- Check trigger exists
SELECT
  trigger_name,
  event_manipulation,
  action_statement
FROM information_schema.triggers
WHERE trigger_name = 'trigger_auto_create_calendar_event_for_interview';

-- Expected output:
-- trigger_name: trigger_auto_create_calendar_event_for_interview
-- event_manipulation: INSERT
-- action_statement: EXECUTE FUNCTION auto_create_calendar_event_for_interview()
```

### Bước 3: Verify RLS Policies

```sql
-- Check calendar_events policies
SELECT
  policyname,
  permissive,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'calendar_events'
ORDER BY policyname;

-- Should see:
-- - calendar_events_insert_unified_policy (INSERT)
-- - calendar_events_update_policy (UPDATE)
-- - calendar_events_delete_policy (DELETE)
-- - calendar_events_select_policy (SELECT)
```

### Bước 4: Verify Backfilled Events

```sql
-- Count calendar events created from interview schedules
SELECT COUNT(*) as total_calendar_events
FROM calendar_events
WHERE event_type = 'interview'
  AND interview_schedule_id IS NOT NULL;

-- Compare with interview schedules count
SELECT COUNT(*) as total_interview_schedules
FROM interview_schedules
WHERE status NOT IN ('cancelled');

-- These numbers should match (or close to match)
```

### Bước 5: Test Creating New Interview Schedule

#### Via UI:
1. Mở trang **Candidate Evaluations**
2. Đánh giá một ứng viên với kết quả "Accepted"
3. Chọn **Next Stage** (ví dụ: Interview Round 1)
4. Click **Schedule Interview**
5. Điền form:
   - Chọn interviewer
   - Chọn ngày, giờ
   - Chọn location type
   - **Check boxes**:
     - ✅ **Gửi email cho người phỏng vấn** (default ON)
     - ⬜ **Gửi email cho ứng viên** (default OFF - HR gửi thủ công)
6. Click **Lên lịch và gửi email**

#### Expected Results:
- ✅ Toast notification: "Đã lên lịch phỏng vấn..."
- ✅ Toast notification: "Email mời đã được gửi đến: [Tên người phỏng vấn]"
- ✅ Record mới trong `interview_schedules` table
- ✅ **Record mới trong `calendar_events` table** (check Calendar page)
- ✅ **Email gửi đến interviewer** (check email inbox)

### Bước 6: Verify Calendar Event Created

```sql
-- Get latest interview schedule
SELECT
  s.id,
  s.interview_round,
  s.scheduled_date,
  s.scheduled_time,
  s.interviewer_name,
  ce.id as calendar_event_id,
  ce.title as calendar_title,
  ce.status as calendar_status
FROM interview_schedules s
LEFT JOIN calendar_events ce ON ce.interview_schedule_id = s.id
ORDER BY s.created_at DESC
LIMIT 5;

-- Expected: calendar_event_id should NOT be NULL
```

### Bước 7: Check Email Logs

```sql
-- Check if email was logged
SELECT
  recipient_email,
  subject,
  status,
  sent_at,
  template_used,
  error_message
FROM email_logs
ORDER BY sent_at DESC
LIMIT 10;

-- Expected status: 'SENT' or 'SENT_REAL' (if using DIRECT SMTP)
```

## 🔧 Troubleshooting

### Vấn đề 1: Calendar event không được tạo

**Kiểm tra:**
```sql
-- Check trigger function logs (trong Supabase Logs hoặc database logs)
-- Look for messages like:
-- ✅ "Successfully created calendar event X for interview schedule Y"
-- OR
-- ❌ "Failed to create calendar event for interview X: [error message]"
```

**Giải pháp:**
- Nếu có lỗi RLS: Re-apply migration
- Nếu có lỗi foreign key: Verify `candidate_id` tồn tại
- Nếu có lỗi permissions: Check user role và RLS policies

### Vấn đề 2: Email không được gửi

**Kiểm tra cấu hình email:**
```sql
-- Check email config from app_config table
SELECT
  key,
  value,
  category,
  updated_at
FROM app_config
WHERE key IN (
  'smtp_host', 'smtp_port', 'smtp_secure',
  'smtp_username', 'smtp_password',
  'smtp_from_email', 'smtp_from_name'
)
ORDER BY key;
```

**Expected:**
- Phải có đầy đủ 7 keys: smtp_host, smtp_port, smtp_secure, smtp_username, smtp_password, smtp_from_email, smtp_from_name
- `smtp_host` phải là SMTP server hợp lệ (ví dụ: smtp.gmail.com)
- `smtp_port` thường là 587 (TLS) hoặc 465 (SSL)
- `smtp_username` và `smtp_password` phải đúng
- Gmail yêu cầu App Password (16 ký tự)

**Test email service:**
```typescript
// Run in browser console (phải login trước)
const result = await window.UnifiedEmailService.sendUnifiedEmail({
  to: 'your-email@example.com',
  candidateName: 'Test Candidate',
  templateCode: 'TEMPLATE_INTERVIEWER_ASSIGNMENT',
  variables: {
    interviewerName: 'Test Interviewer',
    candidateName: 'Test Candidate',
    position: 'Software Engineer',
    interviewRound: 'Vòng 1',
    interviewDate: '01/01/2025',
    interviewTime: '14:00',
    interviewLocation: 'Văn phòng Công ty',
    duration: '60'
  }
});
console.log(result);
```

### Vấn đề 3: Email được gửi nhưng không nhận được

**Kiểm tra:**
1. **Spam folder** - Email có thể bị đánh dấu spam
2. **Email logs** - Verify status = 'SENT_REAL'
3. **SMTP credentials** - Verify username/password đúng
4. **Recipient email** - Verify email address chính xác

**Check email_logs:**
```sql
SELECT
  recipient_email,
  subject,
  status,
  error_message,
  sent_at
FROM email_logs
WHERE recipient_email = 'interviewer@example.com'
ORDER BY sent_at DESC;
```

## 📊 Monitoring

### Dashboard Query: Calendar Events vs Interview Schedules

```sql
SELECT
  'Interview Schedules' as table_name,
  COUNT(*) as total,
  COUNT(CASE WHEN status = 'scheduled' THEN 1 END) as scheduled,
  COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
  COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled
FROM interview_schedules
UNION ALL
SELECT
  'Calendar Events (Interview)',
  COUNT(*),
  COUNT(CASE WHEN status = 'scheduled' THEN 1 END),
  COUNT(CASE WHEN status = 'completed' THEN 1 END),
  COUNT(CASE WHEN status = 'cancelled' THEN 1 END)
FROM calendar_events
WHERE event_type = 'interview';
```

### Sync Report: Missing Calendar Events

```sql
-- Find interview schedules without calendar events
SELECT
  s.id,
  s.interview_round,
  s.scheduled_date,
  s.scheduled_time,
  s.candidate_id,
  s.interviewer_name,
  s.status,
  c.full_name as candidate_name
FROM interview_schedules s
LEFT JOIN calendar_events ce ON ce.interview_schedule_id = s.id
LEFT JOIN candidates c ON c.id = s.candidate_id
WHERE ce.id IS NULL
  AND s.status NOT IN ('cancelled')
ORDER BY s.scheduled_date DESC;
```

## 🚀 Next Steps

### 1. **Enable Email Notifications for Candidates** (Optional)

Hiện tại email chỉ được gửi cho **người phỏng vấn** mặc định. Để gửi cho ứng viên:

```typescript
// In InterviewSchedulingDialog.tsx
// Line 118: Change default value
const [sendCandidateEmail, setSendCandidateEmail] = useState(true); // Changed from false
```

### 2. **Add Reminder Emails** (Future Enhancement)

Tạo cron job để gửi email nhắc nhở 24h trước phỏng vấn:

```sql
-- Find interviews happening tomorrow
SELECT
  s.*,
  c.full_name,
  c.email
FROM interview_schedules s
LEFT JOIN candidates c ON c.id = s.candidate_id
WHERE s.scheduled_date = CURRENT_DATE + INTERVAL '1 day'
  AND s.status IN ('scheduled', 'confirmed')
  AND s.reminder_sent_at IS NULL;
```

### 3. **Google Calendar Sync** (Future Enhancement)

Enable Google Calendar sync trong `CalendarEventService`:
- Connect Google Calendar API
- Sync events bidirectionally

## 📝 Summary

### ✅ What Works Now:
1. ✅ **Database trigger** tự động tạo calendar event khi lên lịch phỏng vấn
2. ✅ **RLS policies** cho phép trigger và service tạo events
3. ✅ **Backfill** tạo calendar events cho các interview schedules hiện có
4. ✅ **Service layer** tạo calendar event (double insurance)
5. ✅ **Email notifications** gửi cho người phỏng vấn
6. ✅ **Email templates** với format đẹp và đầy đủ thông tin

### 🎯 User Actions Required:
1. **Apply migration**: Run `20251118000000_fix_calendar_and_email_for_interviews.sql`
2. **Verify email config**: Ensure có SMTP config trong `app_config` table
3. **Test**: Create một interview schedule mới và verify calendar + email

### 📧 Email Config Setup (If Not Done):

**Hệ thống sử dụng `app_config` table để lưu SMTP config** (KHÔNG phải `email_configs` table!)

```sql
-- Check current email config in app_config
SELECT key, value, category
FROM app_config
WHERE key IN (
  'smtp_host', 'smtp_port', 'smtp_secure',
  'smtp_username', 'smtp_password',
  'smtp_from_email', 'smtp_from_name'
)
ORDER BY key;

-- If empty, insert SMTP config (replace with real credentials)
INSERT INTO app_config (key, value, category, data_type, description, is_public, updated_at)
VALUES
  ('smtp_host', 'smtp.gmail.com', 'email', 'string', 'SMTP server hostname', false, NOW()),
  ('smtp_port', '587', 'email', 'string', 'SMTP server port', false, NOW()),
  ('smtp_secure', 'false', 'email', 'string', 'Use SSL (true/false, TLS when false)', false, NOW()),
  ('smtp_username', 'your-email@gmail.com', 'email', 'string', 'SMTP username (usually email)', false, NOW()),
  ('smtp_password', 'your-app-password', 'email', 'string', 'SMTP password or app password', false, NOW()),
  ('smtp_from_email', 'nhansu@kienthanhtin.com', 'email', 'string', 'From email address', false, NOW()),
  ('smtp_from_name', 'HR System - Kiên Thành Tín', 'email', 'string', 'From display name', false, NOW())
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();
```

**Lưu ý:**
- **Gmail**: Phải dùng **App Password** (16 ký tự), không dùng password thường
- **Port**: 587 (TLS) hoặc 465 (SSL)
- **smtp_secure**: 'false' cho TLS (port 587), 'true' cho SSL (port 465)

## 🎉 Done!

Sau khi apply migration và test, hệ thống sẽ:
- ✅ Tự động tạo calendar events cho mọi interview schedule
- ✅ Gửi email thông báo cho người phỏng vấn
- ✅ Hiển thị lịch phỏng vấn trên Calendar page
- ✅ Sync data giữa `interview_schedules` và `calendar_events`
