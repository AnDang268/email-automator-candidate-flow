# ✅ GIẢI PHÁP HOÀN CHỈNH: Employee Import với UPSERT (Không còn 409!)

## 🎯 Vấn đề đã giải quyết

- ❌ **Trước đây**: Import CSV → 409 Conflict khi email trùng → Failed
- ✅ **Bây giờ**: Import CSV → Tự động INSERT mới hoặc UPDATE cũ → Success!

## 📋 Các file đã tạo

1. **FIX_EMPLOYEE_IMPORT_UPSERT.sql** - Database function UPSERT
2. **src/services/employeeUpsertService.ts** - TypeScript service gọi function
3. **src/components/EmployeeImportButton.tsx** - React component UI

---

## 🚀 Hướng dẫn cài đặt (3 bước)

### Bước 1: Chạy SQL tạo UPSERT function

1. Mở file `FIX_EMPLOYEE_IMPORT_UPSERT.sql`
2. Copy toàn bộ nội dung
3. Vào Supabase SQL Editor: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql/new
4. Paste và click **RUN**
5. Kiểm tra kết quả test:
   ```
   ✅ Should see: An Dang (Updated) và Test New Employee
   ```

### Bước 2: Thêm component vào trang Employee Management

Mở file nơi bạn quản lý employees (có thể là `ImprovedMasterDataManagement.tsx`):

```tsx
// Import component mới
import { EmployeeImportButton } from '@/components/EmployeeImportButton';

// Thêm vào UI (thay thế ImportButton cũ nếu có):
<EmployeeImportButton />
```

### Bước 3: Test import

1. Tạo file CSV test:
   ```csv
   email,full_name,phone,employee_code,position,department,team,office_location,hire_date,employment_status
   ancldt@gmail.com,An Dang Updated,0901234567,NV01,Senior Dev,IT,Dev Team,HCM,2025-01-01,ACTIVE
   test@kienthanhtin.com,New Employee,0987654321,NV10,Tester,QA,QA Team,HN,2025-12-15,ACTIVE
   ```

2. Upload file CSV qua `EmployeeImportButton`

3. Kết quả mong đợi:
   ```
   ✅ Total: 2
   ✅ New Employees: 1 (test@kienthanhtin.com)
   ✅ Updated: 1 (ancldt@gmail.com)
   ✅ Errors: 0
   ```

---

## 🔧 Cách hoạt động

### UPSERT Logic:

```sql
INSERT INTO profiles (email, full_name, ...)
VALUES (...)
ON CONFLICT (email) DO UPDATE
SET full_name = EXCLUDED.full_name,
    phone = EXCLUDED.phone,
    ...
```

**Nghĩa là:**
- Nếu email **chưa tồn tại** → INSERT mới
- Nếu email **đã tồn tại** → UPDATE thông tin
- Không bao giờ báo lỗi 409 Conflict!

### Frontend Flow:

```
CSV File → Parse → Validate → 
Call upsert_employee_bulk(JSON) → 
Database UPSERT → Return results (inserted/updated)
```

---

## 📊 CSV Format mẫu

**Required columns:**
- `email` (REQUIRED, UNIQUE)
- `full_name` (REQUIRED)

**Optional columns:**
- `phone`
- `employee_code`
- `position`
- `department`
- `team`
- `office_location`
- `hire_date` (format: YYYY-MM-DD)
- `employment_status` (**UPPERCASE**: ACTIVE/INACTIVE/ON_LEAVE/TERMINATED)

**Ví dụ:**
```csv
email,full_name,phone,employee_code,position,department,employment_status
nhansu@kienthanhtin.com,Trần Thúy Ngọc,0909123456,NV02,HR Manager,HR,ACTIVE
it@kienthanhtin.com,Nguyễn Văn A,0912345678,NV05,Developer,IT,INACTIVE
```

---

## ✨ Tính năng của component mới

### EmployeeImportButton:

1. **Validate CSV format** trước khi import
   - Email format check
   - Required fields check
   - Date format check (hire_date)
   - Employment status check

2. **Progress tracking**
   - 0-30%: Parse CSV
   - 30-50%: Validate data
   - 50-100%: Import to database

3. **Detailed results dialog**
   - Total rows processed
   - New employees count (green)
   - Updated employees count (yellow)
   - Error count (red)
   - Error details table (row number + message)

4. **No more conflicts!**
   - Tự động INSERT hoặc UPDATE
   - Không fail khi email trùng
   - Preserves existing auth.users

---

## 🎯 Test Cases

### Test 1: Import mới 100%
```csv
email,full_name,employee_code
new1@test.com,New Employee 1,NV100
new2@test.com,New Employee 2,NV101
```
**Expected:** 2 inserted, 0 updated

### Test 2: Update 100%
```csv
email,full_name,phone
ancldt@gmail.com,An Dang Updated,0999999999
nhansu@kienthanhtin.com,Ngọc Updated,0888888888
```
**Expected:** 0 inserted, 2 updated

### Test 3: Mix insert + update
```csv
email,full_name
ancldt@gmail.com,An Dang (Keep)
newuser@test.com,New User
```
**Expected:** 1 inserted, 1 updated

### Test 4: Validation errors
```csv
email,full_name,employment_status
,Missing Email Name,ACTIVE
invalid-email,Invalid Format,ACTIVE
test@valid.com,Valid User,ACTIVE
badstatus@test.com,Bad Status,invalid_status
```
**Expected:** 3 errors (missing email, invalid format, bad status), 1 inserted

---

## 🔍 Troubleshooting

### Lỗi: "function upsert_employee_bulk does not exist"
**Fix:** Chạy lại `FIX_EMPLOYEE_IMPORT_UPSERT.sql`

### Lỗi: "permission denied for function"
**Fix:** Đảm bảo đã có dòng:
```sql
GRANT EXECUTE ON FUNCTION upsert_employee_bulk TO authenticated, anon;
```

### Import không update mặc dù email trùng
**Fix:** Check database có unique constraint trên email không:
```sql
SELECT constraint_name 
FROM information_schema.table_constraints 
WHERE table_name = 'profiles' AND constraint_type = 'UNIQUE';
```

### Cần xem log chi tiết
**Fix:** Mở browser console → Network tab → Filter "upsert_employee_bulk"

---

## 📞 Hỗ trợ

Nếu còn vấn đề:
1. Check browser console errors
2. Check Supabase logs
3. Run `CHECK_EMPLOYEE_DUPLICATES.sql` để kiểm tra data
4. Share screenshots + error messages

---

## 🎉 Hoàn thành!

Sau khi setup xong, bạn có thể:
- ✅ Import employee CSV không lo 409 Conflict
- ✅ Tự động update thông tin employee cũ
- ✅ Thêm employee mới dễ dàng
- ✅ Xem báo cáo chi tiết sau import
- ✅ Validate data trước khi insert

**Enjoy your UPSERT-powered employee import! 🚀**
