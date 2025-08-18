# Email Automation Flow Review

## Tổng quan hệ thống gửi email

Hệ thống email automation của ứng dụng sử dụng kiến trúc webhook-based với N8N để xử lý việc gửi email tự động. Luồng hoạt động chính bao gồm:

1. **Database Triggers** → 2. **Webhook Queue** → 3. **N8N Processing** → 4. **SMTP Delivery** → 5. **Status Tracking**

## Kiến trúc hệ thống

### 1. Database Layer
- **applications**: Bảng chính chứa thông tin ứng tuyển
- **webhook_queue**: Hàng đợi webhook cho email automation
- **email_logs**: Lưu trữ lịch sử gửi email
- **email_templates**: Quản lý template email

### 2. Trigger System
- **fn_candidate_status_webhook()**: Function chính xử lý thay đổi trạng thái
- **trigger_candidate_status_webhook**: Trigger tự động khi status thay đổi

### 3. N8N Integration
- **Webhook URL**: `https://n8n.kienthanhtin.com/webhook/hr-automation`
- **Edge Function**: `process-email-automation` xử lý webhook queue

## Luồng gửi email chi tiết

### Bước 1: Trigger Database
```sql
-- Khi status của application thay đổi
UPDATE applications SET status = 'INTERVIEW' WHERE id = 'xxx';
```

**Điều kiện trigger:**
- Status thay đổi từ giá trị cũ sang giá trị mới
- Status mới thuộc: `INTERVIEW`, `ACCEPT`, `REJECT`
- Có thông tin candidate và email hợp lệ

### Bước 2: Template Selection
```sql
template_code := CASE NEW.status
    WHEN 'INTERVIEW' THEN 'TEMPLATE_INTERVIEW_INVITATION'
    WHEN 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'
    WHEN 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
    ELSE NULL
END;
```

### Bước 3: Webhook Queue Creation
```sql
INSERT INTO webhook_queue (
    table_name, 
    operation, 
    payload, 
    created_at, 
    processed, 
    attempts, 
    max_attempts
) VALUES (
    'applications',
    'SEND_EMAIL',
    webhook_payload,
    now(),
    false,
    0,
    3
);
```

**Payload structure:**
```json
{
  "application_id": "uuid",
  "candidate_id": "uuid", 
  "candidate_email": "email@domain.com",
  "candidate_name": "Họ và tên",
  "position": "Vị trí ứng tuyển",
  "department": "Phòng ban",
  "new_status": "INTERVIEW",
  "old_status": "PENDING",
  "template_code": "TEMPLATE_INTERVIEW_INVITATION",
  "webhook_type": "candidate_status_email",
  "email_purpose": "status_change_notification"
}
```

### Bước 4: N8N Webhook Processing
**Edge Function**: `process-email-automation`
- Lấy pending webhooks từ `webhook_queue`
- Forward payload đến N8N webhook
- Cập nhật trạng thái processed

**N8N Workflow:**
1. Nhận webhook từ Supabase
2. Lấy email template từ database
3. Populate template với data từ payload
4. Gửi email qua SMTP
5. Log kết quả vào `email_logs`
6. Gọi `mark_email_sent()` function

### Bước 5: Email Delivery & Tracking
**SMTP Configuration** (trong N8N):
- SMTP server settings
- Authentication credentials
- Email formatting

**Status tracking:**
- `email_logs` table ghi lại chi tiết email
- `applications.email_sent` = true khi thành công
- Retry mechanism cho failed emails

## Các loại email được hỗ trợ

### 1. Candidate Status Emails
- **Interview Invitation** (`TEMPLATE_INTERVIEW_INVITATION`)
- **Job Offer** (`TEMPLATE_JOB_OFFER`) 
- **Polite Rejection** (`TEMPLATE_POLITE_REJECTION`)

### 2. Authentication Emails
- **Activation Email** (`SEND_ACTIVATION_EMAIL`)
- **Password Reset** (`SEND_PASSWORD_RESET`)
- **Welcome Email** (`SEND_WELCOME`)

### 3. Voting System Emails
- **Judge Invitation** (VoteEmailService)
- **Completion Notification** (Admin emails)

## Email Templates

### Template Structure
```typescript
interface EmailTemplate {
  id: string;
  template_code: string;
  subject_template: string;
  body_template: string;
  variables: Record<string, unknown>;
  is_active: boolean;
}
```

### Template Variables
```typescript
interface EmailData {
  candidateTitle: string;    // "Anh/Chị"
  candidateName: string;     // Họ tên
  position: string;          // Vị trí ứng tuyển
  department: string;        // Phòng ban
  interviewDate?: string;    // Ngày phỏng vấn
  interviewTime?: string;    // Giờ phỏng vấn
  interviewLocation?: string; // Địa điểm
  companyName: string;       // Tên công ty
}
```

## Monitoring & Health Check

### 1. Email Queue Monitor
**Component**: `EmailQueueMonitor.tsx`
- Hiển thị trạng thái hàng đợi email
- Thống kê: Total, Pending, Sent, Failed
- Real-time updates qua Supabase subscription

### 2. Email Logs
**Component**: `EmailLogsTable.tsx`
- Lịch sử gửi email chi tiết
- Tracking: sent_at, opened_at, clicked_at
- Error logging và debugging

### 3. Health Check Views
- `v_email_automation_health`: Tổng quan sức khỏe hệ thống
- `v_email_stats`: Thống kê email theo template

## Error Handling & Retry

### Retry Mechanism
```sql
-- Webhook queue retry logic
attempts < max_attempts (default: 3)
```

### Error Scenarios
1. **N8N webhook timeout**: Retry với exponential backoff
2. **SMTP delivery failure**: Log error, mark as failed
3. **Template missing**: Skip processing, log warning
4. **Invalid email address**: Mark as failed immediately

## Security & Configuration

### Environment Variables
```env
N8N_WEBHOOK_URL=https://n8n.kienthanhtin.com/webhook/hr-automation
N8N_WEBHOOK_SECRET=ZZw9OmAzyTHRPygz!mmtWHk?OSk8Wbp7mygdtUrhUIhchtPEtdmYuk/Z=SFqri!S
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-key
```

### Authentication
- N8N webhook secret validation
- Supabase RLS policies
- Service role permissions

## Performance Considerations

### Database Optimization
- Indexes on `webhook_queue.processed`, `webhook_queue.created_at`
- Cleanup old processed webhooks
- Batch processing for high volume

### N8N Optimization  
- Connection pooling
- Rate limiting
- Queue management

## Troubleshooting Common Issues

### 1. Email không được gửi
- Kiểm tra `webhook_queue` có pending entries
- Verify N8N webhook URL và secret
- Check SMTP configuration trong N8N

### 2. Duplicate emails
- Function `fn_candidate_status_webhook()` có logic prevent duplicates
- Check `email_sent` flag trong applications table

### 3. Template errors
- Verify template exists trong `email_templates`
- Check template variables mapping
- Review `email_logs` cho error details

## Future Improvements

### 1. Enhanced Monitoring
- Real-time dashboard cho email metrics
- Alert system cho failed emails
- Performance analytics

### 2. Template Management
- Visual template editor
- A/B testing capabilities
- Multi-language support

### 3. Advanced Features
- Email scheduling
- Bulk email campaigns
- Email analytics (open rates, click rates)
