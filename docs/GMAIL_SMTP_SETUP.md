# 📧 Hướng dẫn chuyển từ N8N sang Gmail SMTP Direct

## 🎯 Tổng quan

Khi N8N host gặp lỗi, bạn có thể chuyển sang gửi email trực tiếp qua Gmail SMTP để đảm bảo hệ thống hoạt động liên tục.

## 🚀 Các bước thực hiện

### Bước 1: Tạo App Password cho Gmail

1. Đăng nhập Gmail với tài khoản `it@kienthanhtin.com`
2. Vào **Google Account Settings** → **Security**
3. Bật **2-Step Verification** (nếu chưa bật)
4. Tìm mục **App passwords** 
5. Tạo App Password mới cho "Mail"
6. **Lưu lại App Password** (16 ký tự không có khoảng trắng)

### Bước 2: Cấu hình trong ứng dụng

#### Option A: Sử dụng EmailMethodSwitcher Component (Khuyến nghị)

```tsx
import EmailMethodSwitcher from '@/components/EmailMethodSwitcher';

// Thêm vào trang Dashboard hoặc EmailConfig
<EmailMethodSwitcher 
  onMethodChanged={(method) => {
    console.log('Switched to:', method);
  }}
/>
```

**Ưu điểm:**
- ✅ UI thân thiện với dialog để nhập email người gửi
- ✅ Tự động phát hiện SMTP settings theo domain
- ✅ Hỗ trợ cả App Password và mật khẩu cá nhân
- ✅ Validation form và test kết nối tích hợp

#### Option B: Sử dụng SenderConfigForm Component (Linh hoạt)

```tsx
import SenderConfigForm from '@/components/email-config/SenderConfigForm';

<SenderConfigForm 
  showAdvanced={true}
  onSave={(data) => {
    // Tạo email config với thông tin sender
  }}
  onTest={async (data) => {
    // Test SMTP connection
    return { success: true, message: "Connection successful" };
  }}
/>
```

**Ưu điểm:**
- 🎯 **Email linh hoạt**: Cho phép nhập bất kỳ email nào (không chỉ it@kienthanhtin.com)
- 🔐 **Password options**: App Password (khuyến nghị) hoặc mật khẩu cá nhân
- 🏗️ **Auto-detect SMTP**: Tự động detect cài đặt SMTP cho Gmail, Outlook, Yahoo
- ⚙️ **Advanced settings**: Cấu hình SMTP host, port, TLS tùy chỉnh

#### Option C: Tạo config manual từ Email Config page

1. Vào trang **Email Configuration**
2. Nhấn **Thêm cấu hình mới**
3. Điền thông tin:

```
Tên cấu hình: SMTP-[TÊN_EMAIL]
Phương thức: DIRECT
Email người gửi: [BẤT_KỲ_EMAIL_NÀO]@gmail.com
Tên hiển thị: [TÊN_HIỂN_THỊ_TÙY_CHỌN]
Password: [APP_PASSWORD_HOẶC_MẬT_KHẨU_CÁ_NHÂN]

SMTP Settings (tự động):
- Gmail: smtp.gmail.com:587
- Outlook: smtp-mail.outlook.com:587  
- Yahoo: smtp.mail.yahoo.com:587
- Custom: Nhập thủ công
```

4. Chọn **App Password** (khuyến nghị) hoặc **Mật khẩu cá nhân**
5. Nhấn **Test SMTP** để kiểm tra
6. Nhấn **Save & Activate**

### Bước 3: Kiểm tra hoạt động

1. Vào **Smart Email Composer**
2. Chọn template bất kỳ
3. Điền thông tin và gửi thử
4. Kiểm tra email logs để xác nhận

## 🔧 Troubleshooting

### Lỗi "Authentication failed"
- Kiểm tra App Password đã đúng chưa
- Đảm bảo 2FA đã được bật cho Gmail
- Thử tạo App Password mới

### Lỗi "Connection timeout"
- Kiểm tra kết nối mạng
- Thử port 465 với SSL thay vì 587 với TLS

### Email không gửi được
- Kiểm tra email logs trong database
- Xem Supabase Edge Function logs
- Đảm bảo cấu hình đã được set active

## 📁 Files được thay đổi

```
✅ supabase/functions/send-direct-email/index.ts - Updated SMTP logic
✅ src/components/EmailMethodSwitcher.tsx - Quick switch component với sender dialog
✅ src/components/email-config/SenderConfigForm.tsx - Advanced sender form
✅ scripts/setup-gmail-smtp.js - Setup script
✅ GMAIL_SMTP_SETUP.md - This documentation
```

## 🔧 Thông tin mật khẩu

### App Password (Khuyến nghị - Bảo mật cao)
- **Dùng cho**: Tất cả email @gmail.com và Google Workspace
- **Ưu điểm**: Bảo mật cao, không bị chặn, rate limit cao (500 emails/day)
- **Cách tạo**: Google Account → Security → 2-Step Verification → App passwords
- **Format**: 16 ký tự, ví dụ: `abcd efgh ijkl mnop`

### Mật khẩu cá nhân (Ít khuyến nghị)
- **Dùng cho**: Email cá nhân khi không thể tạo App Password
- **Nhược điểm**: Có thể bị chặn "Less secure app", rate limit thấp
- **Lưu ý**: Cần bật "Less secure app access" trong Gmail

## 🎯 Email người gửi linh hoạt

Hệ thống hiện hỗ trợ **bất kỳ email nào**, không chỉ `it@kienthanhtin.com`:

```typescript
// Các email được hỗ trợ
✅ personal.email@gmail.com
✅ hr@company.com  
✅ it@kienthanhtin.com
✅ support@yourcompany.com
✅ Bất kỳ email nào có SMTP access
```

**Auto-detect SMTP theo domain:**
- `@gmail.com` → `smtp.gmail.com:587`
- `@outlook.com/@hotmail.com` → `smtp-mail.outlook.com:587`
- `@yahoo.com` → `smtp.mail.yahoo.com:587`
- Custom domain → Nhập thủ công

## 🔄 Chuyển đổi nhanh

Nếu cần chuyển đổi nhanh do N8N lỗi:

```bash
# Trong ứng dụng
1. Vào Dashboard
2. Tìm EmailMethodSwitcher widget
3. Nhấn "Chuyển sang SMTP Trực tiếp"
4. Điền App Password nếu cần
5. Test send ngay lập tức
```

## 📊 So sánh phương thức

| Feature | N8N | SMTP Direct |
|---------|-----|-------------|
| Setup complexity | Medium | Easy |
| Reliability | Host dependent | High |
| Speed | Variable | Fast |
| Cost | Free | Free (Gmail) |
| Monitoring | N8N dashboard | App logs |
| Customization | High | Medium |

## 🚨 Lưu ý quan trọng

1. **App Password**: Không share, lưu trữ an toàn
2. **Rate limits**: Gmail có giới hạn gửi (500/day cho free account)
3. **Backup**: Luôn có config N8N làm backup
4. **Monitoring**: Theo dõi email logs để phát hiện lỗi sớm

## 📞 Support

Nếu gặp vấn đề:
1. Check logs trong Supabase Dashboard
2. Kiểm tra email_configs table
3. Test từ Email Configuration page
4. Liên hệ IT support với error details