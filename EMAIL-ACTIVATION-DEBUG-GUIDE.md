# 🔧 HƯỚNG DẪN DEBUG & FIX EMAIL ACTIVATION

## ⚠️ VẤN ĐỀ

Không nhận được email khi:
- Bấm nút **Mail icon** ở danh sách User Management
- Bấm nút **"Gửi email kích hoạt"**

---

## 🔍 BƯỚC 1: KIỂM TRA SỨC KHỎE HỆ THỐNG

```bash
psql $DATABASE_URL -f check-email-system-health.sql
```

Script này kiểm tra **7 thành phần**:

1. ✅ SMTP Config (trong `app_config`)
2. ✅ System Admin Config (4 configs: name, email, phone, title)
3. ✅ Template `TEMPLATE_ACCOUNT_ACTIVATION` có tồn tại không
4. ✅ Email Config có active không (bảng `email_configs`)
5. ✅ Email Logs gần nhất
6. ✅ Thống kê email theo status
7. ✅ Tóm tắt tổng quan

### 📋 Xem kết quả và xác định vấn đề:

| Kết quả | Nguyên nhân | Giải pháp |
|---------|-------------|-----------|
| ❌ Không có SMTP Config | Chưa cấu hình SMTP | Thêm SMTP vào `email_configs` |
| ❌ Thiếu System Admin Config | Chưa chạy script insert | Chạy BƯỚC 2 |
| ❌ Template không tồn tại | Template chưa được tạo | Tạo template trong `email_templates` |
| ❌ Không có Email Config active | Chưa active config | Set `is_active=true` cho một config |
| Email logs có lỗi | SMTP sai hoặc template sai | Xem `error_message` để debug |

---

## 🔧 BƯỚC 2: CHẠY TẤT CẢ FIXES

**Option A: Chạy tất cả một lần** (Khuyên dùng)
```bash
./run-all-email-fixes.sh
```

Script này sẽ:
1. Kiểm tra health system
2. Thêm System Admin config
3. Update activation template (thêm chữ ký System Admin)
4. Update interviewer templates (thêm chữ ký động)

**Option B: Chạy từng script riêng**
```bash
# 1. Thêm System Admin config
psql $DATABASE_URL -f insert-system-admin-config.sql

# 2. Update activation template
psql $DATABASE_URL -f update-activation-template-system-admin-signature.sql

# 3. Update interviewer templates
psql $DATABASE_URL -f update-interviewer-template-signature.sql
```

---

## 🧪 BƯỚC 3: DEBUG LOGS

Sau khi chạy fixes, test gửi email và xem logs:

```bash
psql $DATABASE_URL -f debug-email-logs.sql
```

Script này hiển thị:
- 10 email logs gần nhất
- Thống kê email theo status
- Email kích hoạt tài khoản
- Email bị lỗi gần đây
- SMTP config
- System Admin config

---

## 📊 BƯỚC 4: XEM TEMPLATE FOOTER

Nếu vẫn lỗi, xem footer thực tế của template:

```bash
psql $DATABASE_URL -f debug-template-footer.sql
```

Kiểm tra xem template có các biến sau chưa:
- `{{senderName}}`
- `{{senderTitle}}`
- `{{supportEmail}}`
- `{{supportPhone}}`

---

## 🚀 BƯỚC 5: DEPLOY CODE MỚI

### Trên local:
```bash
git pull origin claude/fix-activation-email-01W5u1Jvj6TGWGzWMfbitkwL
npm run build
npm run dev
```

### Trên production server:
```bash
cd /path/to/email-automator-candidate-flow
git pull origin claude/fix-activation-email-01W5u1Jvj6TGWGzWMfbitkwL
npm install
npm run build
pm2 restart all  # hoặc restart service của bạn
```

---

## 🔍 CÁC VẤN ĐỀ THƯỜNG GẶP

### 1. ❌ "Không có cấu hình email nào được kích hoạt"

**Nguyên nhân**: Không có record nào trong `email_configs` với `is_active=true`

**Fix**:
```sql
-- Xem tất cả configs
SELECT id, config_name, email_method, is_active FROM email_configs;

-- Active một config
UPDATE email_configs SET is_active = true WHERE id = '<config_id>';
```

### 2. ❌ Template không tồn tại

**Nguyên nhân**: Bảng `email_templates` không có `TEMPLATE_ACCOUNT_ACTIVATION`

**Fix**: Tạo template mới hoặc import từ migration:
```bash
psql $DATABASE_URL -f supabase/migrations/<migration_file_with_templates>.sql
```

### 3. ❌ Email gửi nhưng status = FAILED

**Nguyên nhân**: SMTP config sai (host, port, username, password)

**Fix**: Kiểm tra lại SMTP credentials trong `email_configs`

### 4. ❌ Template có biến nhưng email không hiển thị

**Nguyên nhân**: Code không truyền giá trị cho biến

**Check**: Xem code `src/services/unifiedEmailService.ts:580-608`
- Line 588: Lấy System Admin info
- Line 601-604: Truyền các biến

---

## 📝 CHECKLIST CUỐI CÙNG

Trước khi test, confirm tất cả:

- [ ] ✅ SMTP config đã có và active
- [ ] ✅ System Admin config đã có đủ 4 configs
- [ ] ✅ Template `TEMPLATE_ACCOUNT_ACTIVATION` tồn tại
- [ ] ✅ Email Config có ít nhất 1 config active
- [ ] ✅ Code mới đã được deploy
- [ ] ✅ Ứng dụng đã restart

**Sau đó test:**
1. Vào User Management
2. Bấm nút Mail icon ở một user
3. Check email inbox (và spam folder)
4. Check email logs: `psql $DATABASE_URL -f debug-email-logs.sql`

---

## 🆘 NẾU VẪN KHÔNG ĐƯỢC

Gửi cho tôi kết quả của:

1. Health check:
```bash
psql $DATABASE_URL -f check-email-system-health.sql
```

2. Debug logs:
```bash
psql $DATABASE_URL -f debug-email-logs.sql
```

3. Browser console logs (F12 → Console tab) khi bấm nút Mail

Tôi sẽ debug tiếp! 🔍
