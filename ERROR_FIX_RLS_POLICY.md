# 🔧 ERROR FIX LOG - RLS Policy Column Name

**Date:** October 16, 2025  
**Error:** `column user_roles.role_name does not exist`  
**Status:** ✅ FIXED

---

## ❌ LỖI GỐC

### Error Message:
```
ERROR:  42703: column user_roles.role_name does not exist
HINT:  Perhaps you meant to reference the column "user_roles.role_code".
```

### Nguyên nhân:
- RLS policy trong file `create-ai-prompts-config.sql` dùng `user_roles.role_name`
- Nhưng trong database schema, column thực tế là `user_roles.role_code`

### Code gây lỗi:
```sql
CREATE POLICY "Admin full access to ai_extraction_prompts"
  ON ai_extraction_prompts
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role_name IN ('admin', 'senior_manager')  -- ❌ SAI
    )
  );
```

---

## ✅ GIẢI PHÁP

### Code đã sửa:
```sql
CREATE POLICY "Admin full access to ai_extraction_prompts"
  ON ai_extraction_prompts
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role_code IN ('admin', 'senior_manager')  -- ✅ ĐÚNG
    )
  );
```

### Thay đổi:
- ❌ `user_roles.role_name` → ✅ `user_roles.role_code`

---

## 📋 FILES ĐÃ CẬP NHẬT

| File | Change | Commit |
|------|--------|--------|
| `database/migrations/create-ai-prompts-config.sql` | Fixed RLS policy column | 3a652d5 |
| `database/migrations/drop-ai-prompts-table.sql` | Added drop script | 97d1a01 |

---

## 🎯 CÁCH CHẠY SQL (SAU KHI FIX)

### SCENARIO 1: Chạy lần đầu tiên

```sql
-- Copy toàn bộ file: database/migrations/create-ai-prompts-config.sql
-- Paste vào Supabase SQL Editor
-- Click RUN

-- Verify:
SELECT COUNT(*) FROM ai_extraction_prompts;
-- Expected: 8
```

### SCENARIO 2: Đã chạy SQL cũ (có lỗi)

```sql
-- BƯỚC 1: Xóa table cũ
DROP TABLE IF EXISTS ai_extraction_prompts CASCADE;

-- BƯỚC 2: Chạy lại SQL đã sửa
-- Copy file: database/migrations/create-ai-prompts-config.sql
-- Paste và RUN

-- Verify:
SELECT COUNT(*) FROM ai_extraction_prompts;
-- Expected: 8
```

---

## ✅ VERIFICATION

### Check table exists:
```sql
SELECT COUNT(*) FROM ai_extraction_prompts;
```
**Expected:** `8`

### Check RLS policies:
```sql
SELECT * FROM ai_extraction_prompts WHERE is_active = true;
```
**Expected:** 8 rows hiển thị (nếu user có quyền)

### Check policies working:
```sql
-- Nếu không thấy data, check user role:
SELECT * FROM user_roles WHERE user_id = auth.uid();

-- Verify column name:
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'user_roles' AND column_name LIKE '%role%';
```
**Expected:** Thấy `role_code` trong kết quả

---

## 📊 DATABASE SCHEMA REFERENCE

### Table: `user_roles`
```sql
CREATE TABLE user_roles (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  role_code TEXT NOT NULL,  -- ✅ Đây là column đúng
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### Valid role_code values:
- `admin`
- `senior_manager`
- `hr_manager`
- `interviewer`

---

## 🔍 ROOT CAUSE ANALYSIS

### Tại sao xảy ra lỗi này?

1. **Schema evolution:** Database schema đã thay đổi từ `role_name` sang `role_code`
2. **Migration mismatch:** Migration SQL được viết dựa trên old schema
3. **No validation:** Không có test case để verify RLS policies trước khi deploy

### Lessons learned:

- ✅ Always check actual database schema before writing RLS policies
- ✅ Use `information_schema.columns` to verify column names
- ✅ Test RLS policies with different user roles
- ✅ Create schema documentation with column references

---

## 🎉 FINAL STATUS

- ✅ Error fixed in SQL migration file
- ✅ Drop table script created for clean reinstall
- ✅ All changes committed and pushed to GitHub
- ✅ Documentation updated
- ⏳ Waiting for user to run SQL migration in Supabase

---

## 📞 NEXT ACTIONS

**User must:**
1. ✅ Copy file `database/migrations/create-ai-prompts-config.sql` (FIXED version)
2. ✅ Paste into Supabase SQL Editor
3. ✅ Click RUN
4. ✅ Verify: `SELECT COUNT(*) FROM ai_extraction_prompts;` = 8
5. ✅ Test CV import: "Châu Văn Lên Ác" → Must be correct name (not "Trần Việt Tân Điện")

---

**Commit History:**
```
97d1a01 feat: add drop table script for clean reinstall
3a652d5 fix: use role_code instead of role_name in RLS policy
b6f9da5 feat: add AI prompts migration scripts and instructions
35d4ec1 refactor: cleanup SystemAdmin UI - remove debug, security, database, migration tabs
```
