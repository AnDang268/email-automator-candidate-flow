# Hướng dẫn thiết lập N8N Webhook cho Email Automation

## ⚠️ LƯU Ý QUAN TRỌNG

**KHÔNG THAY ĐỔI GÌ VỚI HỆ THỐNG EMAIL ỨNG VIÊN:**

- Function `auto_email_trigger()` cho ứng viên (Interview, Accept, Reject) GIỮ NGUYÊN 100%
- Template codes cho ứng viên không thay đổi
- Payload và logic xử lý ứng viên giữ nguyên
- Chỉ THÊM MỚI phần email automation cho người dùng

## Tổng quan

Hệ thống webhook đã được thiết lập để gửi email tự động qua n8n khi:

1. **Thay đổi trạng thái ứng viên**: INTERVIEW, ACCEPT, REJECT (GIỮ NGUYÊN - không thay đổi)
2. **Tạo người dùng mới**: gửi email activation, password, welcome (THÊM MỚI)

## Cấu trúc Webhook Queue

Tất cả webhook được lưu trong bảng `webhook_queue` với các operation:

### Operations cho ứng viên (GIỮ NGUYÊN):

- `SEND_EMAIL` - Gửi email khi thay đổi trạng thái ứng viên (không thay đổi gì)

### Operations cho người dùng (THÊM MỚI):

- `SEND_ACTIVATION_EMAIL` - Email kích hoạt tài khoản
- `SEND_PASSWORD` - Email gửi mật khẩu tạm thời
- `SEND_WELCOME` - Email chào mừng
- `SEND_PASSWORD_RESET` - Email reset mật khẩu (đã có sẵn)
- `SEND_FORGOT_PASSWORD` - Email quên mật khẩu (đã có sẵn)

## Payload Structure

### 1. Email ứng viên (SEND_EMAIL) - GIỮ NGUYÊN HOÀN TOÀN

**Lưu ý: Payload này đã hoạt động và không được thay đổi. Template codes và logic xử lý giữ nguyên.**

```json
{
  "application_id": "uuid",
  "candidate_email": "email@example.com",
  "template_code": "TEMPLATE_INTERVIEW_INVITATION|TEMPLATE_JOB_OFFER|TEMPLATE_POLITE_REJECTION",
  "status": "INTERVIEW|ACCEPT|REJECT",
  "position": "Tên vị trí",
  "candidate_name": "Tên ứng viên",
  "webhook_type": "sendmail",
  "n8n_webhook_trigger": true,
  "interview_date": "2025-01-31T10:00:00Z",
  "interview_location": "Địa điểm phỏng vấn",
  "interviewer": "Tên người phỏng vấn",
  "salary_offer": 15000000
}
```

### 2. Email người dùng (SEND_ACTIVATION_EMAIL, SEND_PASSWORD, SEND_WELCOME) - MỚI THÊM

```json
{
  "email": "user@example.com",
  "full_name": "Tên người dùng",
  "activation_token": "token123",
  "temp_password": "TempPass123",
  "redirect_url": "https://your-app.com/auth",
  "template_code": "TEMPLATE_USER_ACTIVATION",
  "user_role": "user|admin",
  "webhook_type": "sendmail",
  "n8n_webhook_trigger": true
}
```

## N8N Workflow Setup

### 1. Tạo Webhook Trigger Node

```
- URL: https://your-n8n-instance.com/webhook/sendmail
- Method: POST
- Authentication: Bearer Token (optional)
```

### 2. Function Node để xử lý payload

```javascript
// Lấy data từ webhook
const payload = $json.payload;
const operation = $json.operation;
const webhookId = $json.id;

// Xử lý theo loại operation
let emailData = {
  to: payload.candidate_email || payload.email,
  template: payload.template_code,
  variables: {},
};

// Mapping variables cho từng loại email
if (operation === "SEND_EMAIL") {
  // Email ứng viên
  emailData.variables = {
    candidate_name: payload.candidate_name,
    position: payload.position,
    status: payload.status,
    interview_date: payload.interview_date,
    interview_location: payload.interview_location,
    interviewer: payload.interviewer,
    salary_offer: payload.salary_offer,
  };
} else {
  // Email người dùng
  emailData.variables = {
    full_name: payload.full_name,
    email: payload.email,
    activation_token: payload.activation_token,
    temp_password: payload.temp_password,
    redirect_url: payload.redirect_url,
    user_role: payload.user_role,
  };
}

return {
  emailData,
  webhookId,
  operation,
};
```

### 3. Email Send Node

Sử dụng Email node hoặc HTTP Request node để gửi email qua service của bạn.

### 4. Database Update Node

```javascript
// Đánh dấu webhook đã xử lý
const webhookId = $json.webhookId;
const success = $json.emailSuccess; // true/false từ email node

return {
  query: `SELECT public.mark_webhook_processed('${webhookId}', ${success});`,
};
```

## Database Functions để N8N sử dụng

### 1. Lấy pending webhooks

```sql
SELECT * FROM public.get_pending_webhooks('SEND_EMAIL', 10);
```

### 2. Đánh dấu webhook đã xử lý

```sql
SELECT public.mark_webhook_processed('webhook-id', true);
-- hoặc nếu thất bại:
SELECT public.mark_webhook_processed('webhook-id', false, 'Error message');
```

### 3. Monitor webhook status

```sql
SELECT * FROM public.webhook_queue_status;
```

## Polling Strategy cho N8N

### Option 1: Schedule Trigger (Recommended)

```
- Cron: */1 * * * * (mỗi phút)
- Query pending webhooks
- Process từng webhook
- Mark as processed
```

### Option 2: Database Trigger (Advanced)

```
- Sử dụng PostgreSQL NOTIFY/LISTEN
- Trigger real-time khi có webhook mới
- Requires custom n8n node
```

## Test webhook system

### 1. Test email ứng viên

```sql
-- Tạo ứng viên test
INSERT INTO candidates (email, full_name) VALUES ('test@example.com', 'Test Candidate');

-- Tạo application và thay đổi status
UPDATE applications SET status = 'INTERVIEW' WHERE candidate_id = 'candidate-id';
```

### 2. Test email người dùng

```sql
-- Gửi activation email
SELECT public.trigger_user_activation_email(
  'newuser@example.com',
  'New User',
  'activation-token-123',
  'https://your-app.com/auth',
  'TEMPLATE_USER_ACTIVATION'
);
```

### 3. Kiểm tra webhook queue

```sql
SELECT * FROM webhook_queue WHERE processed = false ORDER BY created_at DESC;
```

## Security Notes

1. **API Authentication**: Thêm authentication cho n8n webhook endpoint
2. **Rate Limiting**: Giới hạn số request từ database
3. **Error Handling**: Xử lý lỗi và retry logic
4. **Monitoring**: Set up alerting cho failed webhooks

## Cleanup

Chạy định kỳ để xóa webhook cũ đã xử lý:

```sql
SELECT public.cleanup_old_webhook_entries(30); -- Xóa entries > 30 ngày
```
