# 🚀 Hướng dẫn Deploy Fix Email Kích hoạt

## 📋 Tổng quan

Branch này fix các vấn đề:
- ✅ Email kích hoạt không gửi được (template mismatch)
- ✅ Số điện thoại fake → số thật (0919 534 349)
- ✅ Email thiếu chữ ký người gửi

---

## 🔗 TẠO PULL REQUEST

### Link tạo PR:
👉 **[Click vào đây để tạo Pull Request](https://github.com/AnDang268/email-automator-candidate-flow/compare/main...claude/fix-activation-email-01W5u1Jvj6TGWGzWMfbitkwL)**

### Hoặc tạo thủ công:
1. Vào repository: https://github.com/AnDang268/email-automator-candidate-flow
2. Click tab **"Pull requests"**
3. Click nút **"New pull request"**
4. Chọn:
   - Base branch: `main`
   - Compare branch: `claude/fix-activation-email-01W5u1Jvj6TGWGzWMfbitkwL`
5. Copy nội dung từ file `PR_DESCRIPTION.md` vào description
6. Click **"Create pull request"**

---

## 💻 CHẠY SQL SCRIPTS

### Cách 1: Chạy script tự động (Khuyên dùng)

```bash
# Set DATABASE_URL
export DATABASE_URL='postgresql://user:pass@host:5432/dbname'

# Chạy script deploy tự động
./deploy-email-fix.sh
```

**Script này sẽ:**
1. ✅ Thêm System Admin config vào `app_config`
2. ✅ Update template activation với chữ ký System Admin
3. ✅ Update template interviewer với chữ ký động

---

### Cách 2: Chạy từng script thủ công

```bash
# Set DATABASE_URL
export DATABASE_URL='postgresql://user:pass@host:5432/dbname'

# Script 1: Thêm System Admin config
psql $DATABASE_URL -f insert-system-admin-config.sql

# Script 2: Update activation template
psql $DATABASE_URL -f update-activation-template-system-admin-signature.sql

# Script 3: Update interviewer templates
psql $DATABASE_URL -f update-interviewer-template-signature.sql
```

---

## ✅ KIỂM TRA SAU KHI CHẠY

### 1. Verify System Admin config

```sql
SELECT
    config_key,
    config_value,
    description
FROM app_config
WHERE config_key LIKE 'system.admin.%'
ORDER BY config_key;
```

**Kết quả mong đợi:**
```
system.admin.email | andang0376435133@gmail.com
system.admin.name  | System Administrator
system.admin.phone | 0919 534 349
system.admin.title | System Administrator
```

### 2. Verify template activation

```sql
SELECT
    template_code,
    template_name,
    CASE
        WHEN body_template LIKE '%{{senderName}}%' THEN '✅ Có senderName'
        ELSE '❌ Thiếu senderName'
    END as has_sender,
    CASE
        WHEN body_template LIKE '%Trân trọng%' THEN '✅ Có chữ ký'
        ELSE '❌ Thiếu chữ ký'
    END as has_signature
FROM email_templates
WHERE template_code = 'TEMPLATE_ACCOUNT_ACTIVATION';
```

### 3. Verify template interviewer

```sql
SELECT
    template_code,
    template_name,
    CASE
        WHEN body_template LIKE '%{{senderName}}%' THEN '✅ Có senderName'
        ELSE '❌ Thiếu senderName'
    END as has_sender
FROM email_templates
WHERE template_code IN ('TEMPLATE_INTERVIEWER_ASSIGNMENT', 'TEMPLATE_INTERVIEWER_NOTIFICATION');
```

---

## 🧪 TEST PLAN

### Test 1: Email kích hoạt tài khoản
1. Vào **"Quản lý người dùng & Phân quyền"**
2. Tạo user mới hoặc click icon gửi email kích hoạt
3. Kiểm tra email nhận được:
   - ✅ Subject: "Chào mừng [Tên] - Kích hoạt tài khoản của bạn"
   - ✅ Nội dung có link kích hoạt
   - ✅ Có chữ ký:
     ```
     Trân trọng,

     System Administrator
     System Administrator
     📧 andang0376435133@gmail.com | 📞 0919 534 349
     ```

### Test 2: Email gửi cho interviewer
1. Tạo lịch phỏng vấn mới
2. Chọn interviewer
3. Kiểm tra email interviewer nhận được:
   - ✅ Có chữ ký của người tạo lịch (VD: Trần Thùy Ngọc)
   - ✅ Hiển thị email và phone của người tạo lịch

---

## 📞 Support

Nếu gặp vấn đề trong quá trình deploy, liên hệ:
- **System Administrator**
- 📧 andang0376435133@gmail.com
- 📞 0919 534 349

---

## 📝 Checklist Deploy

- [ ] Đã tạo Pull Request
- [ ] PR đã được review và approve
- [ ] Đã merge PR vào main
- [ ] Đã deploy code lên production
- [ ] Đã chạy script `deploy-email-fix.sh` hoặc chạy thủ công
- [ ] Đã verify System Admin config trong database
- [ ] Đã verify email templates có chữ ký
- [ ] Đã test gửi email kích hoạt
- [ ] Đã test email gửi cho interviewer
- [ ] Email nhận được có đúng format và chữ ký

---

## 🎯 Files quan trọng

| File | Mô tả |
|------|-------|
| `deploy-email-fix.sh` | ⭐ Script tự động chạy tất cả SQL |
| `insert-system-admin-config.sql` | Thêm System Admin config |
| `update-activation-template-system-admin-signature.sql` | Update template activation |
| `update-interviewer-template-signature.sql` | Update template interviewer |
| `PR_DESCRIPTION.md` | Mô tả PR chi tiết |

---

**Branch:** `claude/fix-activation-email-01W5u1Jvj6TGWGzWMfbitkwL`
