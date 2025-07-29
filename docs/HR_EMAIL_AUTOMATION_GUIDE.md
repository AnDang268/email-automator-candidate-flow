# 📧 HỆ THỐNG EMAIL TỰ ĐỘNG HÓA HR - HƯỚNG DẪN ĐẦY ĐỦ

## 🎯 TỔNG QUAN HỆ THỐNG

Hệ thống Email Tự Động Hóa HR được nâng cấp để hỗ trợ:
- **Phỏng vấn nhiều vòng** (Vòng 1, 2, 3)
- **Email tạo tài khoản** cho nhân viên mới
- **Email reset mật khẩu** hệ thống
- **Tự động phát hiện** và xử lý các loại email khác nhau

## 📊 CẤU TRÚC DATABASE MỚI

### 🔹 Bảng `interview_rounds`
```sql
- id: UUID (Primary Key)
- application_id: UUID (Foreign Key → applications.id)
- round_number: INTEGER (1-3)
- round_type: VARCHAR ('SCREENING', 'TECHNICAL', 'FINAL', 'HR')
- status: VARCHAR ('PENDING', 'SCHEDULED', 'COMPLETED', 'PASSED', 'FAILED', 'CANCELLED')
- interviewer: VARCHAR
- interview_date: TIMESTAMPTZ
- interview_location: TEXT
- interview_type: VARCHAR ('ONLINE', 'OFFLINE', 'PHONE')
- duration_minutes: INTEGER (default 60)
- feedback: TEXT
- score: INTEGER (1-10)
- notes: TEXT
- scheduled_at: TIMESTAMPTZ
- completed_at: TIMESTAMPTZ
```

### 🔹 Cập nhật bảng `applications`
```sql
+ current_interview_round: INTEGER (0-3)
  # 0 = chưa bắt đầu phỏng vấn
  # 1-3 = đang/đã ở vòng phỏng vấn nào
```

### 🔹 Email Templates mới
- `TEMPLATE_INTERVIEW_ROUND_1`: Thư mời phỏng vấn vòng 1
- `TEMPLATE_INTERVIEW_ROUND_2`: Thư mời phỏng vấn vòng 2  
- `TEMPLATE_INTERVIEW_ROUND_3`: Thư mời phỏng vấn vòng 3
- `TEMPLATE_ACCOUNT_CREATION`: Email tạo tài khoản
- `TEMPLATE_PASSWORD_RESET`: Email reset mật khẩu

## 🔄 QUY TRÌNH PHỎNG VẤN NHIỀU VÒNG

### Luồng xử lý tự động:

1. **Khởi tạo**: Khi `applications.status = 'INTERVIEW'`
   - Tự động tạo record trong `interview_rounds` với `round_number = 1`
   - Cập nhật `current_interview_round = 1`

2. **Chuyển vòng**: Khi `interview_rounds.status = 'PASSED'`  
   - Tự động tạo vòng phỏng vấn tiếp theo
   - Cập nhật `current_interview_round` tương ứng

3. **Hoàn thành**: Sau khi pass vòng 3
   - Tự động cập nhật `applications.status = 'ACCEPT'`

### Mapping Status → Template:
```javascript
INTERVIEW_ROUND_1 → TEMPLATE_INTERVIEW_ROUND_1
INTERVIEW_ROUND_2 → TEMPLATE_INTERVIEW_ROUND_2  
INTERVIEW_ROUND_3 → TEMPLATE_INTERVIEW_ROUND_3
ACCEPT → TEMPLATE_JOB_OFFER
REJECT → TEMPLATE_POLITE_REJECTION
```

## 🚀 N8N WORKFLOW MỚI

### 📍 Webhook Endpoint
```
POST https://n8n.kienthanhtin.com/webhook/hr-automation-enhanced
```

### 📝 Payload Structure

#### 1. Email Phỏng Vấn
```json
{
  "email_type": "INTERVIEW",
  "body": {
    "record": {
      "payload": {
        "new_record": {
          "id": "uuid-application-id",
          "status": "INTERVIEW_ROUND_1",
          "candidate_id": "uuid-candidate-id", 
          "position": "Senior Developer",
          "current_interview_round": 1,
          "interview_date": "2025-01-15T10:00:00Z"
        }
      }
    }
  }
}
```

#### 2. Email Tạo Tài Khoản
```json
{
  "email_type": "ACCOUNT_CREATION",
  "user_id": "uuid-user-id",
  "email": "nhanvien@company.com", 
  "full_name": "Nguyễn Văn A",
  "temporary_password": "TempPass123!",
  "login_url": "https://hrms.kienthanhtin.com",
  "department": "IT Department"
}
```

#### 3. Email Reset Mật Khẩu
```json
{
  "email_type": "PASSWORD_RESET",
  "user_id": "uuid-user-id",
  "email": "user@company.com",
  "full_name": "Nguyễn Văn B", 
  "reset_token": "reset-token-here",
  "reset_code": "123456",
  "reset_url": "https://hrms.kienthanhtin.com/reset-password?token=xyz",
  "expiry_time": "2025-01-15T11:00:00Z"
}
```

## 🎯 LUỒNG XỬ LÝ N8N

### 1. **Webhook Trigger Enhanced**
- Nhận webhook từ Supabase hoặc API calls
- Hỗ trợ nhiều loại email khác nhau

### 2. **Normalize Payload Enhanced** 
- Phát hiện loại email từ `email_type` hoặc `action`
- Chuẩn hóa dữ liệu cho từng loại email
- Validation dữ liệu đầu vào

### 3. **Email Type Router**
- Route dữ liệu dựa trên `email_type`:
  - `INTERVIEW` | `UPDATE_APPLICATION` → Interview flow
  - `ACCOUNT_CREATION` → Account creation flow  
  - `PASSWORD_RESET` → Password reset flow

### 4. **Processing Flows**

#### 🔸 Interview Flow:
```
Validate Interview Status → Get Application → Validate Application 
→ Get Candidate → Validate Candidate → Generate Email Universal
```

#### 🔸 Account Creation Flow:
```
Validate Account Creation → Generate Email Universal
```

#### 🔸 Password Reset Flow:
```  
Validate Password Reset → Generate Email Universal
```

### 5. **Universal Components**
- **Generate Email Universal**: Tạo email data cho tất cả loại
- **Get Email Template Universal**: Lấy template từ database
- **Process Template Universal**: Xử lý biến và render email
- **Send Email Universal**: Gửi email qua SMTP
- **Log Email Universal**: Ghi log vào `email_logs`

## 📧 TEMPLATE VARIABLES

### 🔹 Interview Email Variables
```javascript
{
  candidateName: "Tên ứng viên",
  candidateTitle: "Anh/Chị", 
  position: "Vị trí ứng tuyển",
  interviewDate: "Ngày phỏng vấn",
  interviewTime: "Giờ phỏng vấn", 
  interviewLocation: "Địa điểm phỏng vấn",
  interviewer: "Người phỏng vấn",
  hrManagerName: "Tên HR Manager",
  companyName: "CÔNG TY TNHH KIÊN THÀNH TÍN",
  companyEmail: "nhansu@kienthanhtin.com",
  companyPhone: "0919 534 349",
  contactPerson: "Chị Ngọc",
  contactPhone: "0919 534 349",
  currentRound: 1
}
```

### 🔹 Account Creation Variables
```javascript
{
  candidateName: "Tên nhân viên",
  candidateTitle: "Anh/Chị",
  userEmail: "Email đăng nhập", 
  temporaryPassword: "Mật khẩu tạm thời",
  loginUrl: "Link đăng nhập",
  companyName: "Tên công ty",
  itSupportPhone: "Hotline IT",
  itSupportEmail: "Email hỗ trợ IT"
}
```

### 🔹 Password Reset Variables
```javascript
{
  candidateName: "Tên người dùng",
  userEmail: "Email tài khoản",
  resetUrl: "Link reset mật khẩu", 
  resetCode: "Mã xác thực",
  expiryTime: "Thời gian hết hạn",
  validDuration: "Thời gian hiệu lực",
  companyName: "Tên công ty",
  itSupportPhone: "Hotline IT"
}
```

## 🛠️ CÁCH SỬ DỤNG

### 1. Gửi Email Phỏng Vấn Vòng 1
```bash
curl -X POST https://n8n.kienthanhtin.com/webhook/hr-automation-enhanced \
  -H "Content-Type: application/json" \
  -d '{
    "email_type": "INTERVIEW",
    "body": {
      "record": {
        "payload": {
          "new_record": {
            "id": "6c9a3400-0641-43dd-bbc7-30ca95144211",
            "status": "INTERVIEW_ROUND_1", 
            "candidate_id": "8a608879-a1e6-41ed-bcd2-031be5539fac",
            "position": "Senior Backend Developer",
            "current_interview_round": 1,
            "interview_date": "2025-01-15T10:00:00Z"
          }
        }
      }
    }
  }'
```

### 2. Gửi Email Tạo Tài Khoản
```bash
curl -X POST https://n8n.kienthanhtin.com/webhook/hr-automation-enhanced \
  -H "Content-Type: application/json" \
  -d '{
    "email_type": "ACCOUNT_CREATION",
    "user_id": "new-employee-uuid",
    "email": "nhanvien@kienthanhtin.com",
    "full_name": "Nguyễn Văn An", 
    "temporary_password": "TempPass123!",
    "login_url": "https://hrms.kienthanhtin.com"
  }'
```

### 3. Gửi Email Reset Mật Khẩu
```bash
curl -X POST https://n8n.kienthanhtin.com/webhook/hr-automation-enhanced \
  -H "Content-Type: application/json" \
  -d '{
    "email_type": "PASSWORD_RESET",
    "user_id": "existing-user-uuid",
    "email": "user@kienthanhtin.com",
    "full_name": "Nguyễn Thị B",
    "reset_token": "secure-reset-token-here", 
    "reset_code": "123456",
    "reset_url": "https://hrms.kienthanhtin.com/reset?token=xyz"
  }'
```

## 📊 RESPONSE FORMAT

### ✅ Thành công
```json
{
  "success": true,
  "message": "✅ Enhanced HR email sent successfully",
  "details": {
    "email_sent_to": "recipient@email.com",
    "recipient_name": "Tên người nhận", 
    "template_used": "TEMPLATE_INTERVIEW_ROUND_1",
    "processing_type": "interview",
    "position": "Senior Developer",
    "current_round": 1,
    "execution_id": "n8n-execution-id",
    "timestamp": "2025-01-15T10:30:00Z"
  }
}
```

### ❌ Lỗi
```json
{
  "error": true,
  "message": "Failed to extract valid application ID for interview email",
  "details": {
    "email_type": "INTERVIEW",
    "extraction_method": "webhook_queue_new_record", 
    "timestamp": "2025-01-15T10:30:00Z"
  }
}
```

## 🔧 FUNCTIONS & TRIGGERS

### 1. Auto Interview Round Creation
```sql
-- Tự động tạo vòng phỏng vấn đầu tiên khi status = INTERVIEW
CREATE TRIGGER trigger_create_initial_interview_round
    BEFORE UPDATE ON applications
    FOR EACH ROW
    EXECUTE FUNCTION create_initial_interview_round();
```

### 2. Auto Round Progression  
```sql
-- Tự động chuyển vòng khi interview_rounds.status = PASSED
CREATE TRIGGER trigger_update_current_interview_round
    AFTER UPDATE ON interview_rounds
    FOR EACH ROW
    EXECUTE FUNCTION update_current_interview_round();
```

### 3. Template Code Helper
```sql
-- Function lấy template code dựa trên round number
SELECT get_interview_template_code(1); -- Returns: TEMPLATE_INTERVIEW_ROUND_1
SELECT get_interview_template_code(2); -- Returns: TEMPLATE_INTERVIEW_ROUND_2  
SELECT get_interview_template_code(3); -- Returns: TEMPLATE_INTERVIEW_ROUND_3
```

## 📈 MONITORING & LOGGING

### 1. Email Logs
Tất cả email được log vào bảng `email_logs`:
```sql
SELECT * FROM email_logs 
WHERE template_used LIKE '%ROUND%' 
ORDER BY sent_at DESC;
```

### 2. Interview Rounds Tracking
```sql
-- Xem tiến độ phỏng vấn  
SELECT * FROM interview_rounds_detailed 
WHERE application_id = 'uuid-here'
ORDER BY round_number;
```

### 3. N8N Execution Monitoring
- Truy cập N8N UI để xem execution history
- Kiểm tra logs của từng node
- Monitor success/error rates

## 🚨 TROUBLESHOOTING

### Lỗi thường gặp:

#### 1. "Failed to extract valid application ID"
- **Nguyên nhân**: Payload không đúng format hoặc thiếu `id`
- **Giải pháp**: Kiểm tra structure của webhook payload

#### 2. "No template found in database"  
- **Nguyên nhân**: Template code không tồn tại hoặc `is_active = false`
- **Giải pháp**: Kiểm tra bảng `email_templates`

#### 3. "Candidate not found"
- **Nguyên nhân**: `candidate_id` không hợp lệ
- **Giải pháp**: Verify `candidate_id` trong database

#### 4. "Generated subject/body too short"
- **Nguyên nhân**: Template variables không được thay thế đúng
- **Giải pháp**: Kiểm tra mapping variables trong template

### Debug Commands:
```sql
-- Kiểm tra templates
SELECT template_code, template_name, is_active FROM email_templates;

-- Kiểm tra application
SELECT id, candidate_id, status, current_interview_round FROM applications WHERE id = 'uuid';

-- Kiểm tra interview rounds
SELECT * FROM interview_rounds WHERE application_id = 'uuid' ORDER BY round_number;

-- Kiểm tra email logs gần nhất
SELECT * FROM email_logs ORDER BY sent_at DESC LIMIT 10;
```

## 📋 CHECKLIST TRIỂN KHAI

### 1. Database Setup
- [ ] Chạy script `database_schema_interview_rounds.sql`
- [ ] Verify các bảng và triggers được tạo
- [ ] Test các functions helper

### 2. N8N Configuration  
- [ ] Import workflow `n8n_hr_automation_enhanced.json`
- [ ] Cấu hình Supabase credentials
- [ ] Cấu hình SMTP settings
- [ ] Test webhook endpoint

### 3. Email Templates
- [ ] Verify templates trong database
- [ ] Test template rendering với sample data
- [ ] Kiểm tra variables mapping

### 4. Testing
- [ ] Test email phỏng vấn vòng 1, 2, 3
- [ ] Test email tạo tài khoản  
- [ ] Test email reset mật khẩu
- [ ] Verify logging functionality

### 5. Production Deployment
- [ ] Update webhook URLs trong Supabase
- [ ] Configure monitoring alerts
- [ ] Document for team
- [ ] Train users

## 📞 HỖ TRỢ KỸ THUẬT

- **Email**: it@kienthanhtin.com
- **Phone**: 0919 534 349  
- **Documentation**: `/docs/HR_EMAIL_AUTOMATION_GUIDE.md`
- **N8N Admin**: https://n8n.kienthanhtin.com

---

*Tài liệu được cập nhật lần cuối: {{ new Date().toLocaleDateString('vi-VN') }}*
*Phiên bản: 2.0 - Enhanced with Multi-Round Interviews*