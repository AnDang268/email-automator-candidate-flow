# 📧 Hướng dẫn cấu hình Gmail để gửi email

## ❌ **Vấn đề hiện tại**

Gmail App Password đã hết hạn hoặc không đúng. Lỗi: `535-5.7.8 Username and Password not accepted`

## 🔧 **Cách khắc phục**

### 1. **Tạo Gmail App Password mới**

1. Đăng nhập vào Gmail: `nhansu@kienthanhtin.com`
2. Vào **Google Account Settings** → **Security**
3. Bật **2-Step Verification** (nếu chưa có)
4. Vào **App passwords** (Mật khẩu ứng dụng)
5. Chọn **Mail** và **Other (custom name)**
6. Nhập tên: `HR System NodeMailer`
7. Copy app password 16 ký tự (ví dụ: `abcd efgh ijkl mnop`)

### 2. **Cập nhật credentials trong code**

Cập nhật ở các file sau:

#### `api/email.js` (dòng 28-29):
```javascript
auth: {
  user: 'nhansu@kienthanhtin.com',
  pass: 'NEW_APP_PASSWORD_HERE' // Thay thế app password mới
}
```

#### `email-server.js` (dòng 20-21):
```javascript
let GMAIL_USER = process.env.GMAIL_EMAIL || 'nhansu@kienthanhtin.com';
let GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD || 'NEW_APP_PASSWORD_HERE';
```

### 3. **Hoặc sử dụng Environment Variables**

Tạo file `.env` với:
```env
GMAIL_EMAIL=nhansu@kienthanhtin.com
GMAIL_APP_PASSWORD=NEW_APP_PASSWORD_HERE
```

## 🧪 **Test sau khi cập nhật**

```bash
# Test direct email
node test-simple-email.js

# Test qua API
node test-email.js

# Hoặc test qua web interface
```

## 🔍 **Kiểm tra Gmail Settings**

1. **Less secure app access**: Phải TẮT (deprecated)
2. **2-Step Verification**: Phải BẬT
3. **App passwords**: Phải có password cho NodeMailer
4. **IMAP/POP**: Có thể bật để test

## 🚨 **Lưu ý bảo mật**

- ⚠️ **KHÔNG** commit app password vào Git
- ✅ Sử dụng environment variables
- ✅ Rotate app password định kỳ
- ✅ Chỉ tạo app password cho ứng dụng tin cậy

## 📧 **Alternative Email Providers**

Nếu Gmail không hoạt động, có thể sử dụng:

### **Outlook/Hotmail**
```javascript
{
  host: 'smtp-mail.outlook.com',
  port: 587,
  secure: false,
  auth: {
    user: 'your-email@outlook.com',
    pass: 'your-password'
  }
}
```

### **SMTP2GO/SendGrid** (Recommended)
```javascript
{
  host: 'mail.smtp2go.com',
  port: 587,
  secure: false,
  auth: {
    user: 'smtp-username',
    pass: 'smtp-password'
  }
}
```

## ✅ **Sau khi sửa xong**

1. Restart email server: `node email-server.js`
2. Test email từ web interface
3. Kiểm tra email đã nhận được
4. Commit code nếu working

---

**Cần hỗ trợ thêm? Liên hệ IT để setup SMTP server chuyên nghiệp.**