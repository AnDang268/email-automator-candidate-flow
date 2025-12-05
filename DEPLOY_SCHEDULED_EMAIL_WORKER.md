# 🚀 Deploy Server-Side Scheduled Email Worker

## 📋 Tổng quan

Thay thế client-side worker bằng **server-side worker** để gửi email tự động 24/7 không cần browser mở.

### ✅ Sau khi deploy:

- ✅ Emails gửi tự động theo lịch (không cần ai online)
- ✅ Xử lý NULL retry_count bug đã fix
- ✅ Retry logic với max 3 attempts
- ✅ Chạy mỗi 5 phút tự động

---

## 🔧 Bước 1: Deploy Database Migration

### Chạy migration trong Supabase SQL Editor:

**File**: `supabase/migrations/20251205000000_create_scheduled_email_worker.sql`

Migration này tạo:
- ✅ `get_due_scheduled_emails()` - RPC function lấy emails cần gửi
- ✅ `update_email_send_status()` - RPC function cập nhật status
- ✅ Xử lý NULL retry_count bug

```bash
# Copy toàn bộ file migration và chạy trong Supabase SQL Editor
```

**Verification:**

```sql
-- Test get_due_scheduled_emails
SELECT * FROM get_due_scheduled_emails(5);

-- Check due emails count
SELECT COUNT(*) FROM notification_queue
WHERE notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
AND status = 'PENDING'
AND scheduled_send_time <= NOW()
AND (retry_count IS NULL OR retry_count < 3);
```

---

## 🌐 Bước 2: Deploy Supabase Edge Function

### A. Deploy edge function:

```bash
# Navigate to project directory
cd /path/to/email-automator-candidate-flow

# Deploy the edge function
npx supabase functions deploy process-scheduled-emails
```

### B. Set environment variables trong Supabase Dashboard:

**Vào**: Dashboard → Project Settings → Edge Functions → Secrets

Thêm các biến môi trường sau:

```bash
SMTP_HOST=smtp.gmail.com           # Hoặc SMTP server của bạn
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password    # Gmail App Password, không phải password thường
SMTP_FROM_EMAIL=your-email@gmail.com
SMTP_FROM_NAME=HR Management
```

**Lưu ý Gmail**:
- Bật 2-step verification
- Tạo App Password tại: https://myaccount.google.com/apppasswords
- Dùng App Password, không dùng password Gmail thường

### C. Test edge function manually:

```bash
# Get your project URL and service_role key from Supabase Dashboard
curl -X POST https://[project-ref].supabase.co/functions/v1/process-scheduled-emails \
  -H "Authorization: Bearer [your-anon-key]" \
  -H "Content-Type: application/json"
```

Expected response:
```json
{
  "success": true,
  "processed_count": 3,
  "failed_count": 0,
  "total_emails": 3,
  "duration_ms": 1234,
  "timestamp": "2025-12-05T..."
}
```

---

## ⏰ Bước 3: Setup Cron Job (External)

### Tại sao cần external cron?

- pg_cron requires superuser permissions (không có trong Supabase free/pro plan)
- External cron service gọi edge function mỗi 5 phút

### Option A: Sử dụng cron-job.org (FREE & Recommended) ⭐

1. **Đăng ký tài khoản**: https://cron-job.org/en/signup.php

2. **Tạo cron job mới**:
   - **Title**: Process Scheduled Emails
   - **URL**: `https://[project-ref].supabase.co/functions/v1/process-scheduled-emails`
   - **Schedule**: `*/5 * * * *` (every 5 minutes)
   - **Request Method**: POST
   - **Headers**:
     - `Authorization`: `Bearer [your-anon-key]`
     - `Content-Type`: `application/json`

3. **Save & Enable**

### Option B: Sử dụng GitHub Actions (FREE)

Tạo file `.github/workflows/scheduled-email-worker.yml`:

```yaml
name: Scheduled Email Worker

on:
  schedule:
    - cron: '*/5 * * * *'  # Every 5 minutes
  workflow_dispatch:  # Manual trigger

jobs:
  process-emails:
    runs-on: ubuntu-latest
    steps:
      - name: Call Supabase Edge Function
        run: |
          curl -X POST "${{ secrets.SUPABASE_URL }}/functions/v1/process-scheduled-emails" \
            -H "Authorization: Bearer ${{ secrets.SUPABASE_ANON_KEY }}" \
            -H "Content-Type: application/json"
```

**Add secrets**:
- SUPABASE_URL
- SUPABASE_ANON_KEY

### Option C: Supabase pg_cron (Nếu có quyền)

Nếu có superuser access:

```sql
-- Enable extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create cron job
SELECT cron.schedule(
    'process-scheduled-emails-every-5-min',
    '*/5 * * * *',
    $$
    SELECT net.http_post(
        url := 'https://[project-ref].supabase.co/functions/v1/process-scheduled-emails',
        headers := '{"Authorization": "Bearer [service-role-key]", "Content-Type": "application/json"}'::jsonb
    ) as request_id;
    $$
);
```

---

## 🧪 Bước 4: Test & Verify

### 1. Tạo test scheduled email:

```sql
-- Insert test email (scheduled for now + 1 minute)
INSERT INTO notification_queue (
    user_id,
    notification_type,
    subject,
    message,
    metadata,
    scheduled_send_time,
    status,
    priority
)
VALUES (
    (SELECT id FROM auth.users LIMIT 1),
    'SCHEDULED_CANDIDATE_EMAIL',
    'Test Scheduled Email',
    '<h1>This is a test</h1><p>Sent via server-side worker</p>',
    jsonb_build_object(
        'to_email', 'your-test-email@example.com',
        'candidate_name', 'Test Candidate'
    ),
    NOW() + INTERVAL '1 minute',
    'PENDING',
    5
);
```

### 2. Check trong 5 phút:

```sql
-- Kiểm tra email đã được gửi chưa
SELECT
    id,
    subject,
    status,
    scheduled_send_time,
    sent_at,
    retry_count
FROM notification_queue
WHERE subject = 'Test Scheduled Email'
ORDER BY created_at DESC
LIMIT 1;
```

**Kết quả mong đợi**:
- `status` = `'SENT'`
- `sent_at` có giá trị (không NULL)
- `retry_count` = 1

### 3. Check logs trong Supabase:

**Dashboard → Edge Functions → process-scheduled-emails → Logs**

Sẽ thấy:
```
[process-scheduled-emails] Starting...
[process-scheduled-emails] Found 1 emails to send
[process-scheduled-emails] Sending email [...] to your-test-email@example.com
[process-scheduled-emails] Successfully sent email [...]
[process-scheduled-emails] Completed: 1 sent, 0 failed in 1234ms
```

---

## 📊 Monitor Worker

### Check cron job status:

**cron-job.org**: Dashboard → Executions → View logs

**GitHub Actions**: Actions tab → See workflow runs

### Check database:

```sql
-- Emails sent in last 24 hours
SELECT
    COUNT(*) FILTER (WHERE status = 'SENT') as sent_count,
    COUNT(*) FILTER (WHERE status = 'FAILED') as failed_count,
    COUNT(*) FILTER (WHERE status = 'PENDING') as pending_count
FROM notification_queue
WHERE notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
AND created_at > NOW() - INTERVAL '24 hours';

-- Recent activity
SELECT
    subject,
    status,
    scheduled_send_time,
    sent_at,
    retry_count,
    error_message
FROM notification_queue
WHERE notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
ORDER BY created_at DESC
LIMIT 20;
```

---

## 🔧 Troubleshooting

### Worker không gửi emails?

1. **Check cron job đang chạy**:
   - cron-job.org: Status = "Enabled"
   - GitHub Actions: Workflow enabled

2. **Check edge function logs**:
   - Dashboard → Edge Functions → Logs
   - Tìm errors

3. **Check SMTP config**:
   ```bash
   # Test SMTP manually
   curl -X POST https://[project-ref].supabase.co/functions/v1/send-email \
     -H "Authorization: Bearer [anon-key]" \
     -d '{"to":"test@example.com","subject":"Test","htmlContent":"<p>Test</p>"}'
   ```

4. **Check RPC functions**:
   ```sql
   -- Test manually
   SELECT * FROM get_due_scheduled_emails(5);
   ```

### Emails stuck in PENDING?

```sql
-- Check why emails are stuck
SELECT
    id,
    subject,
    scheduled_send_time,
    retry_count,
    error_message,
    NOW() as current_time,
    scheduled_send_time <= NOW() as is_due,
    COALESCE(retry_count, 0) < 3 as can_retry
FROM notification_queue
WHERE status = 'PENDING'
AND notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
ORDER BY scheduled_send_time;
```

### Reset failed email:

```sql
-- Reset email to retry
UPDATE notification_queue
SET
    status = 'PENDING',
    retry_count = 0,
    error_message = NULL
WHERE id = '[email-id]';
```

---

## ✅ Checklist

- [ ] Migration deployed (2 RPC functions created)
- [ ] Edge function deployed
- [ ] SMTP env variables set
- [ ] Edge function tested manually
- [ ] Cron job created and enabled
- [ ] Test email sent successfully
- [ ] Logs show successful execution
- [ ] Client-side worker disabled (optional)

---

## 🎯 Next Steps

1. **Disable client-side worker** (optional):
   - Comment out `scheduledEmailWorkerService.ts` imports
   - Or remove from SystemAdmin.tsx

2. **Monitor for 24 hours**:
   - Check logs daily
   - Verify all scheduled emails sending

3. **Adjust batch size** if needed:
   - Default: 10 emails per run
   - Increase if you have high volume

4. **Add alerting** (optional):
   - Set up alerts for failed emails
   - Monitor worker downtime

---

**Done!** 🎉 Server-side worker đang chạy 24/7!
