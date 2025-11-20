# Fix: Email kích hoạt tài khoản - Sửa template code, số điện thoại và thêm System Admin config

## 📧 Tổng quan

Fix toàn bộ hệ thống email kích hoạt tài khoản và email hệ thống:
- ✅ Sửa template code mismatch
- ✅ Thay số điện thoại fake bằng số thật
- ✅ Thêm System Admin config vào app_config
- ✅ Email có chữ ký người gửi động

---

## 🔧 Các vấn đề đã sửa

### 1. **Email kích hoạt không gửi được**
**Nguyên nhân:**
- Code tìm template `TEMPLATE_ACCOUNT_ACTIVATION`
- Database có template `TEMPLATE_USER_ACTIVATION`
- Template variables không khớp: `{{full_name}}` vs `{{userName}}`

**Giải pháp:**
- Sửa code dùng đúng `TEMPLATE_ACCOUNT_ACTIVATION`
- Update template database dùng biến mới: `{{userName}}`, `{{userEmail}}`, `{{activationLink}}`

### 2. **Số điện thoại fake trong email**
**Nguyên nhân:**
- Hardcode `supportPhone: '0123456789'` (số fake)

**Giải pháp:**
- Thay bằng `0919 534 349` (Trần Thùy Ngọc - HR)
- Sửa trong `authEmailService.ts` và `unifiedEmailService.ts`

### 3. **Email thiếu chữ ký người gửi**
**Nguyên nhân:**
- Email kích hoạt chỉ có footer công ty, không biết ai gửi
- Email cho interviewer có chữ ký cố định "Phòng Nhân sự"

**Giải pháp:**
- Email kích hoạt: Thêm chữ ký System Administrator từ config
- Email interviewer: Chữ ký động theo người tạo lịch phỏng vấn

---

## 📝 Chi tiết thay đổi

### **Code Changes**

#### \`src/services/configService.ts\`
- Thêm method \`getSystemAdminInfo()\` để lấy thông tin System Admin từ \`app_config\`
- Có caching và fallback values

#### \`src/services/unifiedEmailService.ts\`
- \`sendUserActivationEmail()\`: Lấy System Admin info từ config
- \`sendPasswordResetEmail()\`: Lấy System Admin info từ config
- Thêm biến \`senderName\`, \`senderTitle\` cho template

#### \`src/services/interviewNotificationService.ts\`
- Thêm biến \`senderName\`, \`senderEmail\`, \`senderPhone\`, \`senderTitle\`
- Email gửi cho interviewer có chữ ký người tạo lịch phỏng vấn

#### \`src/services/authEmailService.ts\`
- Sửa \`supportPhone\` từ \`'0123456789'\` → \`'0919 534 349'\`
- 4 methods: activation, password reset, forgot password, 2FA

---

### **Database Changes**

#### Migration: \`20251121000000_add_system_admin_contact_config.sql\`
Thêm System Admin config vào \`app_config\`:
\`\`\`sql
system.admin.name = 'System Administrator'
system.admin.email = 'andang0376435133@gmail.com'
system.admin.phone = '0919 534 349'
system.admin.title = 'System Administrator'
\`\`\`

---

### **SQL Scripts cần chạy trên Production**

#### 1. **Thêm System Admin config**
\`\`\`bash
psql $DATABASE_URL -f insert-system-admin-config.sql
\`\`\`
Kết quả: Thêm 4 config vào \`app_config\` table

#### 2. **Update template activation với chữ ký System Admin**
\`\`\`bash
psql $DATABASE_URL -f update-activation-template-system-admin-signature.sql
\`\`\`
Kết quả: Template \`TEMPLATE_ACCOUNT_ACTIVATION\` có chữ ký System Admin

#### 3. **Update template interviewer với chữ ký người gửi**
\`\`\`bash
psql $DATABASE_URL -f update-interviewer-template-signature.sql
\`\`\`
Kết quả: Template interviewer có chữ ký động

---

## ✅ Test Plan

### **Test 1: Email kích hoạt tài khoản**
1. Vào "Quản lý người dùng & Phân quyền"
2. Tạo user mới hoặc click icon gửi email kích hoạt
3. Kiểm tra email nhận được:
   - ✅ Subject: "Chào mừng [Tên] - Kích hoạt tài khoản của bạn"
   - ✅ Nội dung có link kích hoạt
   - ✅ Có chữ ký: "System Administrator" với email và phone đúng
   - ✅ Click link kích hoạt được

### **Test 2: Email gửi cho interviewer**
1. Tạo lịch phỏng vấn mới
2. Chọn interviewer
3. Kiểm tra email interviewer nhận được:
   - ✅ Có chữ ký của người tạo lịch (không phải "Phòng Nhân sự" chung chung)
   - ✅ Hiển thị tên, email, phone của người tạo lịch

### **Test 3: Email reset password**
1. Chọn "Quên mật khẩu"
2. Nhập email
3. Kiểm tra email:
   - ✅ Có chữ ký System Administrator
   - ✅ Số điện thoại đúng: 0919 534 349

---

## 📊 Kết quả sau khi fix

### **Trước đây:**
\`\`\`
❌ Email kích hoạt không gửi được (template not found)
❌ Số điện thoại fake: 0123456789
❌ Không biết ai gửi email
\`\`\`

### **Bây giờ:**
\`\`\`
✅ Email kích hoạt gửi thành công
✅ Số điện thoại thật: 0919 534 349 (Trần Thùy Ngọc)
✅ Có chữ ký System Administrator với thông tin từ config
✅ Email interviewer có chữ ký người gửi thực tế
\`\`\`

---

## 📁 Files Changed

**Services:**
- \`src/services/configService.ts\` (+39 lines)
- \`src/services/unifiedEmailService.ts\` (+14 lines)
- \`src/services/interviewNotificationService.ts\` (+6 lines)
- \`src/services/authEmailService.ts\` (+8 lines)

**Database:**
- \`supabase/migrations/20251121000000_add_system_admin_contact_config.sql\` (new)

**SQL Scripts:**
- \`insert-system-admin-config.sql\` (new)
- \`update-activation-template-system-admin-signature.sql\` (new)
- \`update-interviewer-template-signature.sql\` (new)
- \`insert-activation-email-template.sql\` (new)
- \`check-activation-email-setup.sql\` (new)

**Total:** 17 files changed, 836 insertions(+), 12 deletions(-)

---

## ⚠️ Breaking Changes

Không có breaking changes. Tất cả thay đổi backward compatible với fallback values.

---

## 🔐 Security Notes

- System Admin email/phone được lưu trong \`app_config\` với \`is_public = false\`
- Chỉ admin mới xem/sửa được qua System Admin UI

---

## 🚀 Deployment Steps

1. **Merge PR này**
2. **Deploy code lên production**
3. **Chạy SQL scripts theo thứ tự:**
   \`\`\`bash
   # Script 1: Thêm System Admin config
   psql $DATABASE_URL -f insert-system-admin-config.sql

   # Script 2: Update activation template
   psql $DATABASE_URL -f update-activation-template-system-admin-signature.sql

   # Script 3: Update interviewer templates
   psql $DATABASE_URL -f update-interviewer-template-signature.sql
   \`\`\`
4. **Test gửi email kích hoạt**
5. **Verify email nhận được có đúng format**

---

## 📞 Contact

Nếu có vấn đề, liên hệ:
- System Administrator
- 📧 andang0376435133@gmail.com
- 📞 0919 534 349
