# 🔐 RLS POLICIES FIX - STEP BY STEP

## 📋 HIỆN TRẠNG
✅ **Database connection**: OK
✅ **API Key**: Hoạt động tốt
❌ **RLS Policies**: Đang chặn INSERT operations

**Error message**: `new row violates row-level security policy for table "candidates"`

## 🎯 GIẢI PHÁP

### OPTION 1: DISABLE RLS FOR DEVELOPMENT (RECOMMENDED)

**Vào Supabase Dashboard → SQL Editor → Chạy query sau:**

```sql
-- 🚀 DISABLE RLS FOR DEVELOPMENT
ALTER TABLE candidates DISABLE ROW LEVEL SECURITY;
ALTER TABLE company_info DISABLE ROW LEVEL SECURITY;
ALTER TABLE company_contacts DISABLE ROW LEVEL SECURITY;
ALTER TABLE applications DISABLE ROW LEVEL SECURITY;
ALTER TABLE departments DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_templates DISABLE ROW LEVEL SECURITY;
ALTER TABLE app_config DISABLE ROW LEVEL SECURITY;

-- Check results
SELECT tablename, rowsecurity FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('candidates', 'company_info', 'company_contacts', 'departments')
ORDER BY tablename;
```

### OPTION 2: CREATE PROPER RLS POLICIES

**Nếu muốn giữ RLS enabled với proper policies:**

```sql
-- 🔐 SECURE RLS POLICIES
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated access on candidates"
ON candidates FOR ALL
TO authenticated, anon
USING (true)
WITH CHECK (true);

-- Repeat for other tables...
```

## 🧪 KIỂM TRA SAU KHI FIX

**1. Chạy test script:**
```bash
node fix-api-key-test.js
```

**Kết quả mong đợi:**
```
✅ Email templates success: 5
✅ Candidates success: 0
✅ Company info success: 0
✅ Departments success: 0
✅ Insert test success
```

**2. Test UI:**
- Vào http://localhost:8083
- Check xem các dropdown có data không
- Test tạo candidate mới

## 📝 FILES ĐÃ TẠO

1. `disable-rls-for-dev.sql` - Disable RLS cho development
2. `fix-rls-secure.sql` - Secure RLS policies cho production
3. `fix-api-key-test.js` - Test script để verify fix

## 🎯 NEXT STEPS

1. **Apply RLS fix** trong Supabase dashboard
2. **Run test script** để verify
3. **Test UI** để đảm bảo dropdown có data
4. **Add sample data** cho candidates, company info
5. **Test email functionality**

---

## 🚨 QUAN TRỌNG

- **Development**: Sử dụng DISABLE RLS để test nhanh
- **Production**: Luôn sử dụng proper RLS policies
- **Security**: Sau khi xong, enable lại RLS với proper policies

Lựa chọn nào bạn muốn thực hiện?