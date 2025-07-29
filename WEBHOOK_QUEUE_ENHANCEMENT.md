# Enhanced Webhook Queue System for Email Automation

## Tổng quan

Hệ thống webhook queue đã được nâng cấp để hỗ trợ gửi email tự động với logic mới theo yêu cầu:

1. **Insert 1 dòng mới** vào webhook queue cho mỗi email cần gửi
2. **Theo dõi trạng thái email** để không gửi lại email trùng lặp cho cùng trạng thái ứng viên
3. **Chỉ gửi email** cho các trạng thái: INTERVIEW, REJECT, ACCEPT
4. **Bảo toàn 3 template email** hiện tại không thay đổi
5. **Tích hợp với n8n webhook** để gửi email

## Kiến trúc hệ thống

### 1. Database Schema Changes

#### Bảng `applications` - Thêm cột mới:
```sql
ALTER TABLE public.applications 
ADD COLUMN email_status_sent JSONB DEFAULT '{}'::jsonb;
```

Cột này lưu trạng thái email đã gửi theo format:
```json
{
  "INTERVIEW": true,
  "ACCEPT": false,
  "REJECT": true
}
```

#### View mới `v_email_queue_status`:
View này cung cấp thông tin chi tiết về trạng thái hàng đợi email:
- Thông tin ứng viên và email
- Trạng thái chuyển đổi (từ status nào sang status nào)
- Template được sử dụng  
- Trạng thái xử lý (PENDING/SENT/FAILED)
- Số lần thử lại

### 2. Enhanced Functions

#### `enhanced_email_trigger()`
Function trigger chính xử lý logic gửi email:

**Workflow:**
1. Kiểm tra status mới có thuộc INTERVIEW/ACCEPT/REJECT không
2. Kiểm tra status có thực sự thay đổi không
3. Kiểm tra email đã được gửi cho status này chưa
4. Nếu chưa gửi: Insert 1 dòng mới vào `webhook_queue`
5. Payload chứa đầy đủ thông tin cần thiết cho n8n

**Ưu điểm:**
- ✅ Mỗi email tạo 1 row riêng trong webhook_queue
- ✅ Không gửi lại email trùng lặp
- ✅ Tự động chọn template phù hợp
- ✅ Bao gồm đầy đủ thông tin candidate + application

#### `mark_webhook_email_sent()`
Function trigger đánh dấu email đã gửi thành công:
- Chạy khi webhook được đánh dấu `processed = true`
- Cập nhật `email_status_sent` trong applications
- Ngăn gửi lại email cho cùng status

### 3. Template Preservation

3 template email được **GIỮ NGUYÊN HOÀN TOÀN**:
- `TEMPLATE_INTERVIEW_INVITATION` - Mời phỏng vấn
- `TEMPLATE_JOB_OFFER` - Chấp nhận
- `TEMPLATE_POLITE_REJECTION` - Từ chối

Hệ thống chỉ thay đổi **cách trigger** gửi email, không động đến nội dung template.

## Flow hoạt động

### Khi status ứng viên thay đổi:

```
1. User cập nhật status ứng viên qua UI
   ↓
2. CandidateService.updateApplicationStatus() được gọi
   ↓  
3. Cập nhật database applications table
   ↓
4. enhanced_email_trigger() được kích hoạt
   ↓
5. Kiểm tra điều kiện:
   - Status mới thuộc INTERVIEW/ACCEPT/REJECT?
   - Status có thay đổi?
   - Email đã gửi cho status này chưa?
   ↓
6. Nếu OK: Insert 1 dòng mới vào webhook_queue với payload đầy đủ
   ↓
7. process-email-automation function xử lý webhook_queue
   ↓
8. Forward webhook tới n8n với enhanced metadata
   ↓
9. n8n xử lý gửi email với template tương ứng
   ↓
10. Khi thành công: mark_webhook_email_sent() đánh dấu đã gửi
```

### Logic ngăn email trùng lặp:

```sql
-- Kiểm tra email đã gửi cho status này chưa
SELECT COALESCE((email_status_sent->>'INTERVIEW')::boolean, false)
FROM applications WHERE id = app_id;

-- Nếu false hoặc null → Chưa gửi → OK để gửi
-- Nếu true → Đã gửi → Skip
```

## Code Changes Summary

### 1. Database Migration
- File: `supabase/migrations_core/20250201000000_enhanced_webhook_queue_system.sql`
- Thêm email status tracking
- Tạo enhanced trigger functions
- Tạo monitoring view

### 2. Backend Service Updates  
- File: `src/services/candidateService.ts`
- Cập nhật logic email handling để tích hợp với enhanced trigger
- Loại bỏ manual email flag reset (trigger tự động xử lý)

### 3. Edge Function Updates
- File: `supabase/functions/process-email-automation/index.ts` 
- Hỗ trợ operation 'SEND_EMAIL' cho applications table
- Enhanced n8n payload với metadata đầy đủ

### 4. Type Definitions
- File: `src/integrations/supabase/types.ts`
- Thêm `email_status_sent` column
- Thêm `v_email_queue_status` view types

### 5. UI Components
- File: `src/components/EmailQueueMonitor.tsx`
- Component monitoring real-time email queue status
- Hiển thị stats và detailed view

## Monitoring & Debugging

### 1. Email Queue Monitor Component
```tsx
import { EmailQueueMonitor } from '@/components/EmailQueueMonitor';

// Hiển thị real-time:
// - Tổng số email trong queue
// - Số email đang chờ/đã gửi/thất bại  
// - Chi tiết từng email với trạng thái
```

### 2. Database Views
```sql
-- Xem trạng thái email queue
SELECT * FROM v_email_queue_status 
ORDER BY created_at DESC;

-- Kiểm tra email status của application cụ thể
SELECT email_status_sent FROM applications 
WHERE id = 'application-uuid';
```

### 3. Logs và Debug
- Enhanced trigger có RAISE NOTICE cho debugging
- Webhook processing function có detailed logging
- Real-time subscription cho UI updates

## API Usage

### 1. Query Email Queue Status
```typescript
const { data } = await supabase
  .from('v_email_queue_status')
  .select('*')
  .order('created_at', { ascending: false });
```

### 2. Check Email Sent Status
```typescript
const { data } = await supabase
  .rpc('has_email_been_sent_for_status', {
    app_id: 'uuid',
    status_code: 'INTERVIEW'
  });
```

### 3. Manual Status Update (với email trigger)
```typescript
await CandidateService.updateApplicationStatus(candidateId, {
  status: 'INTERVIEW',
  position: 'Developer',
  interview_date: '2025-02-15',
  // ... other fields
});
// Enhanced trigger sẽ tự động tạo webhook queue entry
```

## Benefits

### ✅ Đáp ứng đầy đủ yêu cầu:
1. ✅ **Insert 1 dòng mới** cho mỗi email → Mỗi status change tạo 1 webhook queue entry riêng
2. ✅ **Không gửi lại email trùng** → email_status_sent tracking
3. ✅ **Chỉ gửi cho 3 status** → INTERVIEW/ACCEPT/REJECT
4. ✅ **Giữ nguyên 3 template** → Không thay đổi template content
5. ✅ **Tích hợp n8n** → Enhanced webhook forwarding

### ✅ Improvements thêm:
- Real-time monitoring UI
- Comprehensive error handling  
- Retry mechanism với max attempts
- Detailed logging và debugging
- Type-safe TypeScript integration

## Migration Plan

1. **Chạy migration**: `20250201000000_enhanced_webhook_queue_system.sql`
2. **Deploy code changes**: CandidateService, process-email-automation function
3. **Update frontend**: Thêm EmailQueueMonitor component nếu cần
4. **Testing**: Test flow cập nhật status → kiểm tra webhook queue → xác nhận email gửi
5. **Monitor**: Sử dụng v_email_queue_status view để theo dõi

## Alternative Email Sending Solutions

Ngoài n8n webhook hiện tại, hệ thống có thể dễ dàng tích hợp với:

### 1. Direct SMTP (Nodemailer)
```typescript
// Trong process-email-automation function
import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransporter({
  // SMTP config
});

await transporter.sendMail({
  to: webhook.payload.candidate_email,
  subject: getSubjectByTemplate(webhook.payload.template_code),
  html: await renderTemplate(webhook.payload)
});
```

### 2. Third-party Email Services
- SendGrid
- Amazon SES  
- Mailgun
- Postmark

### 3. Custom Email Microservice
Có thể tách riêng email processing thành microservice độc lập.

## Conclusion

Enhanced webhook queue system đã được thiết kế để đáp ứng chính xác yêu cầu, đồng thời mang lại tính mở rộng và dễ maintain. Hệ thống đảm bảo không có email trùng lặp, có monitoring đầy đủ, và dễ dàng debug khi có vấn đề.