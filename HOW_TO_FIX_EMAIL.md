# 🔧 Hướng dẫn Fix Email và Duplicate Calendar Events

## 📋 Vấn đề đang gặp

1. ✅ **Calendar events đã tạo được** (fix bằng trigger trước đó)
2. ❌ **Calendar events bị trùng** khi lên lịch nhiều lần
3. ❌ **Email không gửi được cho người phỏng vấn** khi lên lịch
4. ❌ **Chưa có nút gửi lại email** từ màn hình người phỏng vấn

## 🛠️ Cách Fix

### Bước 1: Apply Migration Fix Duplicate và Email Templates

```bash
# 1. Mở Supabase Dashboard
https://gfsokdunlgahmjdarwaf.supabase.co

# 2. Vào SQL Editor
Dashboard → SQL Editor → + New query

# 3. Copy toàn bộ nội dung file FIX_DUPLICATE_AND_EMAIL.sql
# 4. Paste vào SQL Editor
# 5. Click RUN
```

**File này sẽ:**
- ✅ Fix duplicate calendar events (thêm check trước khi tạo)
- ✅ Tạo/update email template cho interviewer
- ✅ Tạo/update email template cho candidate
- ✅ Show báo cáo verification

### Bước 2: Kiểm tra Email Setup

```bash
# Chạy script kiểm tra
npx tsx scripts/check-email-setup.ts
```

**Script sẽ check:**
- Email config trong app_config (7 keys SMTP)
- Email templates có tồn tại và active không
- Calendar trigger có hoạt động không
- Có duplicate calendar events không
- Email logs gần đây

### Bước 3: Test gửi email cho interviewer

1. **Vào trang Schedule Interview**
2. **Chọn một candidate để lên lịch phỏng vấn**
3. **Điền đầy đủ thông tin:**
   - Vòng phỏng vấn: interview_r1
   - Ngày giờ: Chọn ngày trong tương lai
   - Người phỏng vấn: Chọn từ dropdown
   - Địa điểm: Nhập địa điểm hoặc link meeting

4. **CHECK email config trước khi gửi:**
   - Mở Console (F12)
   - Paste lệnh sau:
   ```javascript
   const { data } = await supabase
     .from('app_config')
     .select('key, value')
     .in('key', ['smtp_host', 'smtp_port', 'smtp_username', 'smtp_from_email']);
   console.table(data);
   ```

5. **Click "Lưu và Gửi Email"**
6. **Check Console logs:**
   ```
   📧 Sending interview notifications for schedule: <id>
   → Sending INTERVIEWER_ASSIGNMENT to <email>
   ✅ Interviewer assignment email sent successfully
   ```

7. **Check email_logs table:**
   ```sql
   SELECT *
   FROM email_logs
   WHERE template_code = 'TEMPLATE_INTERVIEWER_ASSIGNMENT'
   ORDER BY sent_at DESC
   LIMIT 5;
   ```

### Bước 4: Test nút "Gửi lại" ở Interviewer Dashboard

1. **Login với tài khoản interviewer**
2. **Vào trang Interviewer Dashboard**
3. **Tìm một interview đã được assign**
4. **Click nút "Gửi lại Email"** (mới thêm)
5. **Check console và email_logs**

## 🐛 Troubleshooting

### Email không gửi được

**Nguyên nhân 1: Thiếu SMTP config**
```bash
# Check trong Supabase
SELECT * FROM app_config WHERE key LIKE 'smtp_%';

# Nếu thiếu, thêm vào:
INSERT INTO app_config (key, value) VALUES
  ('smtp_host', 'smtp.gmail.com'),
  ('smtp_port', '587'),
  ('smtp_secure', 'false'),
  ('smtp_username', 'your-email@gmail.com'),
  ('smtp_password', 'your-app-password'),
  ('smtp_from_email', 'your-email@gmail.com'),
  ('smtp_from_name', 'Kiên Thành Tín HR');
```

**Nguyên nhân 2: Template không active**
```sql
-- Check templates
SELECT template_code, template_name, is_active
FROM email_templates
WHERE template_code IN ('TEMPLATE_INTERVIEWER_ASSIGNMENT', 'TEMPLATE_INTERVIEW_INVITATION');

-- Activate nếu cần
UPDATE email_templates
SET is_active = true
WHERE template_code IN ('TEMPLATE_INTERVIEWER_ASSIGNMENT', 'TEMPLATE_INTERVIEW_INVITATION');
```

**Nguyên nhân 3: Email service bị lỗi**
```javascript
// Test trong Console
const result = await window.UnifiedEmailService.sendUnifiedEmail({
  to: 'your-test-email@gmail.com',
  candidateName: 'Test Candidate',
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
    interviewLocation: '66 An Dương Vương, P. An Lạc, TP. HCM',
    duration: '60',
    meetingLink: '',
    notes: 'Test',
    candidateProfileLink: '/candidates/123',
    evaluationFormLink: '/evaluations',
    hrContactPerson: 'HR Manager',
    hrContactPhone: '0919 534 349',
    hrContactEmail: 'hr@kienthanhtin.com'
  }
});
console.log('Result:', result);
```

### Calendar events bị duplicate

**Check duplicates:**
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
```

**Clean up duplicates (giữ lại event đầu tiên):**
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

## 📊 Verification

Sau khi apply fix, chạy các query sau để verify:

```sql
-- 1. Check trigger exists
SELECT tgname, tgenabled
FROM pg_trigger
WHERE tgname = 'trigger_auto_create_calendar_event_for_interview';

-- 2. Check templates
SELECT template_code, template_name, is_active
FROM email_templates
WHERE template_code LIKE '%INTERVIEW%';

-- 3. Check SMTP config
SELECT key, LENGTH(value) as value_length
FROM app_config
WHERE key LIKE 'smtp_%';

-- 4. Check recent emails
SELECT status, recipient_email, template_code, sent_at, error_message
FROM email_logs
ORDER BY sent_at DESC
LIMIT 10;

-- 5. Check duplicates
SELECT
  COUNT(DISTINCT interview_schedule_id) as unique_schedules,
  COUNT(*) as total_events,
  COUNT(*) - COUNT(DISTINCT interview_schedule_id) as duplicates
FROM calendar_events
WHERE interview_schedule_id IS NOT NULL;
```

## ✅ Success Criteria

Sau khi fix xong, bạn sẽ thấy:

1. ✅ Tạo lịch phỏng vấn → Calendar event tự động được tạo (KHÔNG bị duplicate)
2. ✅ Email gửi đến người phỏng vấn với template đúng format
3. ✅ Email logs có status = 'SENT'
4. ✅ Interviewer Dashboard có nút "Gửi lại Email"
5. ✅ Click "Gửi lại" → Email được gửi lại thành công

## 🔗 Related Files

- `FIX_DUPLICATE_AND_EMAIL.sql` - Migration fix
- `scripts/check-email-setup.ts` - Check script
- `src/services/interviewSchedulingService.ts` - Email sending logic
- `src/services/unifiedEmailService.ts` - Unified email service
- `src/pages/InterviewerDashboard.tsx` - Interviewer dashboard (đã thêm nút gửi lại)
