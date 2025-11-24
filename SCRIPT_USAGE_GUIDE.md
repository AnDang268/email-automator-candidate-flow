# HƯỚNG DẪN SỬ DỤNG CÁC SCRIPT

## 🔄 MIGRATION FILES (Chạy tự động)

**Vị trí:** `supabase/migrations/*.sql`

**Cách chạy:**
```bash
npx supabase migration up
```

**Danh sách migrations quan trọng:**
- ✅ `20251124000003_create_and_grant_email_automation.sql` - Tạo permissions email automation
- ✅ `20251124000004_create_dynamic_permission_structure.sql` - RPC function động
- ✅ `20251124000005_remove_jsonb_use_pure_relational.sql` - Pure relational architecture

**LƯU Ý:**
- Migration files tự động chạy theo thứ tự version
- Chỉ chạy migrations chưa được apply
- KHÔNG BAO GIỜ chứa `\echo` commands (đó là lệnh psql CLI)

---

## 🔍 AUDIT SCRIPTS (Chạy thủ công)

### 1. `audit_full_permission_system.sql`
**MỤC ĐÍCH:** Kiểm tra toàn bộ hệ thống phân quyền

**CÁCH CHẠY:**
- **Option 1:** Dùng psql CLI
  ```bash
  psql <connection-string> -f audit_full_permission_system.sql
  ```

- **Option 2:** Copy/paste vào Supabase SQL Editor (bỏ qua các dòng `\echo`)

**NỘI DUNG:**
- ✅ Part 1: Kiểm tra schema (tables, columns)
- ✅ Part 2: Kiểm tra data (permissions, roles, grants)
- ✅ Part 3: Kiểm tra RPC functions
- ✅ Part 4: Kiểm tra triggers
- ✅ Part 5: Kiểm tra JSONB permissions (legacy)
- ✅ Part 6: Migration status
- ✅ Part 7: Phát hiện vấn đề (missing grants, duplicates)

**KẾT QUẢ:**
- Báo cáo 17 mục kiểm tra
- Highlight các vấn đề cần fix

---

### 2. `verify_migrations.sql`
**MỤC ĐÍCH:** Kiểm tra nhanh migrations đã chạy thành công

**CÁCH CHẠY:** Supabase SQL Editor hoặc psql

**NỘI DUNG:**
- Liệt kê 15 migrations gần nhất
- Đếm permissions email automation
- Kiểm tra RPC functions tồn tại

---

### 3. `debug_permissions.sql`
**MỤC ĐÍCH:** Debug chi tiết quyền của user/role

**CÁCH CHẠY:** Supabase SQL Editor

**NỘI DUNG:**
- Kiểm tra quyền của specific user
- So sánh JSONB vs Relational
- Tìm missing permissions

---

### 4. `test_rpc_function.sql`
**MỤC ĐÍCH:** Test RPC function `get_role_permissions_relational`

**CÁCH CHẠY:** Supabase SQL Editor

**NỘI DUNG:**
- Test với role super_admin
- Kiểm tra format JSONB trả về
- Verify email automation permissions

---

### 5. `final_test.sql`
**MỤC ĐÍCH:** Test cuối cùng toàn bộ hệ thống

**CÁCH CHẠY:** Supabase SQL Editor

**NỘI DUNG:**
- Integration test
- Verify all components work together

---

## ⚠️ LƯU Ý QUAN TRỌNG

### KHÔNG ĐƯỢC DI CHUYỂN VÀO `supabase/migrations/`:
- ❌ `audit_full_permission_system.sql` (có `\echo` commands)
- ❌ `debug_permissions.sql` (script debug thủ công)
- ❌ `test_rpc_function.sql` (script test)
- ❌ `verify_migrations.sql` (script verify)

### CÁC FILE NÀY CHỈ DÙNG ĐỂ:
- Kiểm tra hệ thống
- Debug khi có vấn đề
- Verify migrations chạy thành công
- Training/Documentation

---

## 📖 WORKFLOW KHUYẾN NGHỊ

### Khi deploy changes:

1. **Chạy migrations:**
   ```bash
   npx supabase migration up
   ```

2. **Verify migrations thành công:**
   ```bash
   # Run verify_migrations.sql in SQL Editor
   ```

3. **Nếu có vấn đề, chạy audit:**
   ```bash
   # Run audit_full_permission_system.sql
   # (Skip \echo lines if using SQL Editor)
   ```

4. **Fix issues nếu phát hiện:**
   - Tạo migration mới để fix
   - KHÔNG sửa trực tiếp trong database

---

## 🎯 TÓM TẮT

| File | Loại | Chạy như thế nào | Mục đích |
|------|------|------------------|----------|
| `supabase/migrations/*.sql` | Migration | `npx supabase migration up` | Thay đổi schema/data |
| `audit_full_permission_system.sql` | Audit | psql CLI hoặc SQL Editor (manual) | Kiểm tra toàn bộ hệ thống |
| `verify_migrations.sql` | Verify | SQL Editor | Kiểm tra nhanh migrations |
| `debug_permissions.sql` | Debug | SQL Editor | Debug chi tiết permissions |
| `test_rpc_function.sql` | Test | SQL Editor | Test RPC functions |
| `final_test.sql` | Test | SQL Editor | Integration test |
