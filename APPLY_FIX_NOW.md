# 🚀 Apply Fix cho Calendar Events & Email - HƯỚNG DẪN ĐƠN GIẢN

## ⚡ Bước 1: Apply Migration (BẮT BUỘC)

### Cách 1: Qua Supabase Dashboard (KHUY human ÊN NGHỊ)

1. **Mở Supabase Dashboard**: https://gfsokdunlgahmjdarwaf.supabase.co
2. **Click**: SQL Editor (menu bên trái)
3. **Click**: "+ New query"
4. **Copy toàn bộ nội dung** file: `supabase/migrations/20251118000000_fix_calendar_and_email_for_interviews.sql`
5. **Paste** vào SQL Editor
6. **Click**: RUN (hoặc Ctrl+Enter)

### ✅ Verify Migration Applied

Run SQL này để kiểm tra:

```sql
-- 1. Check trigger tồn tại
SELECT trigger_name, event_manipulation, action_timing
FROM information_schema.triggers
WHERE trigger_name = 'trigger_auto_create_calendar_event_for_interview';

-- Expected: 1 row với trigger_name = trigger_auto_create_calendar_event_for_interview

-- 2. Count calendar events vs interview schedules
SELECT
  (SELECT COUNT(*) FROM calendar_events WHERE event_type = 'interview') as calendar_events,
  (SELECT COUNT(*) FROM interview_schedules WHERE status NOT IN ('cancelled')) as interview_schedules;

-- Expected: Số lượng gần bằng nhau
```

## 🔄 Bước 2: Rebuild Frontend (để áp dụng error handling mới)

```bash
# Stop dev server (Ctrl+C nếu đang chạy)
# Then restart:
npm run dev
```

## 🧪 Bước 3: Test Lên Lịch Phỏng Vấn

1. **Login** vào hệ thống
2. **Mở** trang Candidate Evaluations
3. **Đánh giá** 1 ứng viên → chọn "Accepted"
4. **Click** "Schedule Interview"
5. **Điền form**:
   - Chọn người phỏng vấn
   - Chọn ngày, giờ (ngày mai hoặc sau)
   - Chọn location type
   - ✅ Check "Gửi email cho người phỏng vấn"
6. **Click** "Lên lịch và gửi mail"

### ✅ Expected Results:

**Toasts hiển thị:**
```
✅ "Đã lên lịch phỏng vấn Vòng 1"
✅ "Đã tạo sự kiện trên Calendar"
✅ "Email mời đã được gửi đến: [Tên người phỏng vấn]"
```

**Nếu gặp lỗi, sẽ thấy:**
```
⚠️ "Lịch đã tạo nhưng không thể thêm vào Calendar: [lý do]"
hoặc
❌ "Lịch phỏng vấn đã tạo nhưng gửi email thất bại..."
```

**Check Calendar page:**
- Vào Calendar
- Thấy event mới: "Phỏng vấn: [Tên ứng viên] - [Vị trí]"

**Check Email:**
- Người phỏng vấn nhận email từ `nhansu@kienthanhtin.com`
- Subject: Thông báo phân công phỏng vấn

## 🐛 Troubleshooting

### Vấn đề: Calendar event vẫn không được tạo

**Kiểm tra browser console (F12):**

```javascript
// Tìm log này:
"📅 Creating calendar event for interview schedule: [id]"

// Nếu thấy lỗi:
"❌ Calendar event creation failed: [error message]"
```

**Lỗi thường gặp:**

1. **"Lịch đã tồn tại"**
   - ✅ OK - Migration đã backfill, không cần tạo lại
   - Verify trong database:
   ```sql
   SELECT * FROM calendar_events
   WHERE interview_schedule_id = '[schedule_id]';
   ```

2. **RLS policy error**
   - Migration chưa apply đúng
   - Re-run migration SQL

3. **"record 'new' has no field 'candidate_name'"**
   - Migration chưa apply
   - Trigger cũ vẫn đang dùng

### Vấn đề: Email không gửi được

**Check browser console (F12):**

```
// Tìm log:
"[InterviewScheduling] Sending email notifications..."

// Nếu thấy:
"❌ Error sending email notifications: [error]"
```

**Debug steps:**

1. **Verify email config:**
```sql
SELECT key, value FROM app_config
WHERE key IN ('smtp_host', 'smtp_port', 'smtp_username', 'smtp_password')
ORDER BY key;
```

2. **Check email_logs table:**
```sql
SELECT * FROM email_logs
ORDER BY sent_at DESC
LIMIT 5;
```

Nếu table không tồn tại, tạo nó:

```sql
CREATE TABLE IF NOT EXISTS email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_email TEXT NOT NULL,
  subject TEXT,
  email_body TEXT,
  status TEXT DEFAULT 'PENDING',
  sent_at TIMESTAMPTZ DEFAULT NOW(),
  template_used TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated to view logs" ON email_logs
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated to insert logs" ON email_logs
  FOR INSERT TO authenticated WITH CHECK (true);
```

3. **Test email service trực tiếp:**

Vào Email Configuration page → Test Connection

### Vấn đề: Migration lỗi khi run

**Lỗi: "trigger already exists"**
```
→ OK, trigger đã có rồi, bỏ qua
```

**Lỗi: "policy already exists"**
```
→ Migration đã apply rồi, bỏ qua
```

**Lỗi: RLS permission denied**
```sql
-- Grant quyền:
GRANT INSERT ON calendar_events TO postgres;
GRANT SELECT ON candidates TO postgres;
```

## 📊 Verify Everything Working

Run SQL này để check toàn bộ:

```sql
-- 1. Trigger exists?
SELECT COUNT(*) as trigger_count
FROM information_schema.triggers
WHERE trigger_name = 'trigger_auto_create_calendar_event_for_interview';
-- Expected: 1

-- 2. Recent interview schedules with calendar events
SELECT
  s.id as schedule_id,
  s.interview_round,
  s.scheduled_date,
  s.interviewer_name,
  s.invitation_sent_at,
  ce.id as calendar_event_id,
  ce.title as calendar_title
FROM interview_schedules s
LEFT JOIN calendar_events ce ON ce.interview_schedule_id = s.id
WHERE s.status NOT IN ('cancelled')
ORDER BY s.created_at DESC
LIMIT 5;

-- Expected: calendar_event_id NOT NULL for recent schedules

-- 3. Email logs
SELECT
  recipient_email,
  subject,
  status,
  sent_at
FROM email_logs
ORDER BY sent_at DESC
LIMIT 5;

-- Expected: Recent emails with status 'SENT' or 'SENT_REAL'
```

## ✅ Checklist hoàn thành

- [ ] Migration applied (verify trigger exists)
- [ ] Frontend rebuilt (npm run dev)
- [ ] Test lên lịch phỏng vấn mới
- [ ] Thấy toast "Đã tạo sự kiện trên Calendar"
- [ ] Thấy event trên Calendar page
- [ ] Người phỏng vấn nhận được email
- [ ] Verify trong database: calendar_events có record mới

## 🎉 Done!

Nếu tất cả các bước trên pass → Hệ thống đã hoạt động đúng!

Nếu vẫn gặp vấn đề → Gửi:
1. Screenshot browser console (F12)
2. Error message từ toast
3. SQL query result từ verification steps
