# 🔧 Hướng Dẫn Sửa Lỗi Email Kích Hoạt Tài Khoản

## 🎯 Vấn Đề

Khi gửi email kích hoạt tài khoản từ trang **Quản lý người dùng & Phân quyền**, không nhận được email nào.

## ✅ Đã Sửa

**Code đã được cập nhật** để sửa lỗi template code không khớp:
- Đổi template code: `TEMPLATE_USER_ACTIVATION` → `TEMPLATE_ACCOUNT_ACTIVATION`
- Cập nhật template variables để khớp với database schema
- Commit: `c3fc8c3`

## 📋 Kiểm Tra Hệ Thống

Để đảm bảo email có thể gửi được, hãy chạy script kiểm tra:

### 1. Chạy Script Kiểm Tra

```bash
# Trong Supabase Dashboard hoặc psql
psql -h <your-db-host> -U postgres -d postgres -f check-activation-email-setup.sql
```

Hoặc copy nội dung file `check-activation-email-setup.sql` và chạy trong Supabase SQL Editor.

### 2. Xem Kết Quả

Script sẽ kiểm tra:

1. ✅ **Email Template** - Template `TEMPLATE_ACCOUNT_ACTIVATION` có tồn tại không?
2. ✅ **SMTP Config** - Cấu hình SMTP trong `app_config` đã đầy đủ chưa?
3. ✅ **Email Logs** - Có email nào được gửi gần đây không?
4. ✅ **Summary** - Hệ thống có sẵn sàng gửi email không?

## 🛠️ Cách Sửa Nếu Vẫn Lỗi

### Lỗi 1: "❌ Template KHÔNG tồn tại"

**Nguyên nhân:** Migration chưa được chạy

**Giải pháp:**
```bash
# Chạy migration tạo email templates
cd supabase
npx supabase migration up --db-url "<your-db-url>"
```

Hoặc chạy trực tiếp file migration:
```sql
-- File: supabase/migrations/20250915030000_add_auth_email_templates.sql
-- Copy và chạy trong Supabase SQL Editor
```

### Lỗi 2: "❌ Thiếu config"

**Nguyên nhân:** Chưa cấu hình SMTP trong app_config

**Giải pháp:**
1. Vào ứng dụng → **Cấu hình Email**
2. Điền đầy đủ thông tin SMTP:
   - **SMTP Host:** `smtp.gmail.com` (hoặc SMTP server khác)
   - **SMTP Port:** `587` (TLS) hoặc `465` (SSL)
   - **SMTP Username:** Email của bạn
   - **SMTP Password:**
     - **Gmail:** Cần tạo [App Password](https://myaccount.google.com/apppasswords) (16 ký tự)
     - **Email khác:** Password bình thường
   - **From Email:** Email người gửi
   - **From Name:** Tên hiển thị (vd: "HR KIÊN THÀNH TÍN")
3. Nhấn **Lưu cấu hình**

### Lỗi 3: "Email không gửi được"

**Kiểm tra:**

1. **Console Log:**
   - Mở Developer Tools (F12)
   - Tab Console
   - Xem log khi nhấn nút gửi email

2. **Email Logs Table:**
   ```sql
   SELECT * FROM email_logs
   ORDER BY sent_at DESC
   LIMIT 10;
   ```
   - Xem `status` và `error_message`

3. **SMTP Credentials:**
   - **Gmail:** Phải dùng App Password (16 ký tự), không được dùng password thường
   - **Port:** 587 cho TLS, 465 cho SSL
   - **Security:** Bật "Less secure app access" nếu cần (Gmail)

## 🔍 Flow Gửi Email

```
UserManagement.tsx (Nhấn nút mail)
    ↓
AuthEmailService.sendActivationEmail()
    ↓
UnifiedEmailService.sendUserActivationEmail()
    ↓
UnifiedEmailService.sendEmail()
    ↓
EmailConfigService.getActiveConfig()
    ↓ (Đọc từ app_config table)
    ↓
RealSMTPService.sendRealEmail()
    ↓
✉️ Email gửi đi
```

## 📊 Cấu Trúc Database

### Bảng `email_templates`
```sql
-- Template TEMPLATE_ACCOUNT_ACTIVATION phải có
SELECT code, name, is_active
FROM email_templates
WHERE code = 'TEMPLATE_ACCOUNT_ACTIVATION';
```

### Bảng `app_config`
```sql
-- Các key SMTP bắt buộc
SELECT key, value
FROM app_config
WHERE key IN (
    'smtp_host',
    'smtp_port',
    'smtp_username',
    'smtp_password',
    'smtp_from_email'
);
```

### Bảng `email_logs`
```sql
-- Xem email đã gửi
SELECT
    recipient_email,
    status,
    error_message,
    sent_at
FROM email_logs
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION'
ORDER BY sent_at DESC;
```

## 🧪 Test Gửi Email

### Cách 1: Từ UI
1. Vào **Quản lý người dùng & Phân quyền**
2. Chọn 1 user (không phải chính mình)
3. Nhấn nút 📧 (Mail icon)
4. Kiểm tra console log
5. Kiểm tra email inbox

### Cách 2: Test SMTP Config
1. Vào **Cấu hình Email**
2. Nhấn **Test Connection** để kiểm tra kết nối SMTP
3. Nhấn **Send Test Email** để gửi email thử

## 📝 Template Variables

Template `TEMPLATE_ACCOUNT_ACTIVATION` cần các biến sau:

```typescript
{
  userName: "Tên người dùng",
  userEmail: "email@example.com",
  activationLink: "https://hrflow.kienthanhtin.com/auth/activate?token=...",
  companyName: "CÔNG TY TNHH KIÊN THÀNH TÍN",
  expirationTime: "24 giờ",
  supportEmail: "nhansu@kienthanhtin.com",
  supportPhone: "0123456789",
  companyAddress: "66 An Dương Vương, P. An Lạc, TP. HCM"
}
```

## 🚀 Files Thay Đổi

- `src/services/unifiedEmailService.ts` - Sửa template code và variables
- `check-activation-email-setup.sql` - Script kiểm tra hệ thống
- `ACTIVATION_EMAIL_FIX.md` - Tài liệu này

## ❓ Hỗ Trợ Thêm

Nếu vẫn không gửi được email sau khi làm theo hướng dẫn:

1. Chạy script kiểm tra: `check-activation-email-setup.sql`
2. Copy kết quả và gửi cho dev team
3. Kiểm tra `email_logs` table để xem error message chi tiết
4. Đảm bảo SMTP credentials chính xác (Gmail cần App Password)

---

**Last Updated:** 2025-01-19
**Issue:** Activation email not sending from User Management page
**Status:** ✅ Fixed
