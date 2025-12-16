# 📋 Hướng Dẫn Sử Dụng Employee Import System

## ✅ Đã Hoàn Thành

### 1. Database UPSERT Function
- ✅ Function `upsert_employee_bulk()` đã được tạo và test thành công
- ✅ Không còn lỗi 409 Conflict khi import email trùng
- ✅ Tự động UPDATE nếu email đã tồn tại, INSERT nếu mới
- ✅ Hỗ trợ 10 cột employee: phone, department, position, employee_code, office_location, manager_id, job_title, team, hire_date, employment_status

### 2. Frontend Components
- ✅ Tạo `EmployeeImportButton.tsx` - Component import CSV với progress bar
- ✅ Tạo `employeeUpsertService.ts` - Service layer gọi UPSERT function
- ✅ Tích hợp vào `/master-data-management` → tab "Interviewers/Công ty"
- ✅ Build thành công sau khi fix csvUtils dependency

### 3. Sample Data
- ✅ File `employee_import_sample.csv` sẵn sàng để test

---

## 🚀 Cách Sử Dụng

### Bước 1: Truy cập trang quản lý
1. Mở trình duyệt và đến: **https://hrflow.kienthanhtin.com/master-data-management**
2. Click tab **"Interviewers"** hoặc **"Công ty"**
3. Bạn sẽ thấy button **"📁 Import Employees"** bên cạnh button "Thêm"

### Bước 2: Chuẩn bị file CSV
Format CSV chuẩn (10 cột):

```csv
email,full_name,phone,employee_code,position,department,team,office_location,hire_date,employment_status
nguyenvana@company.com,Nguyễn Văn A,0901234567,EMP001,Developer,IT,Backend,Hà Nội,2024-01-15,ACTIVE
tranthib@company.com,Trần Thị B,0912345678,EMP002,HR Manager,HR,Recruitment,TP.HCM,2023-06-01,ACTIVE
```

**LƯU Ý QUAN TRỌNG:**
- `employment_status` CHỈ nhận 4 giá trị (UPPERCASE): 
  - `ACTIVE` (Đang làm việc)
  - `INACTIVE` (Tạm nghỉ)
  - `ON_LEAVE` (Nghỉ phép)
  - `TERMINATED` (Đã thôi việc)
- `email` là UNIQUE - nếu trùng sẽ UPDATE thông tin, không báo lỗi
- `hire_date` format: `YYYY-MM-DD` (VD: 2024-01-15)

### Bước 3: Import file
1. Click **"📁 Import Employees"**
2. Chọn file CSV (max 5MB, max 10,000 records)
3. System tự động:
   - Parse CSV (0-30% progress)
   - Validate dữ liệu (30-50%)
   - Import batch 100 records/lần (50-100%)
4. Xem kết quả chi tiết:
   - ✅ **Inserted**: Số employees mới được thêm
   - 🔄 **Updated**: Số employees được cập nhật (email trùng)
   - ❌ **Errors**: Danh sách lỗi (nếu có) với row number

### Bước 4: Kiểm tra dữ liệu
- Table sẽ tự động refresh sau khi import thành công
- Kiểm tra employees mới xuất hiện trong danh sách

---

## 🐛 Nếu Vẫn Thấy Lỗi 400 Bad Request

### Nguyên nhân
Lỗi 400 với URL `?columns=...&select=...` là do **browser cache** - bạn đang xem code cũ.

### Giải pháp
1. **Hard Refresh Browser** (Windows):
   - Chrome/Edge: `Ctrl + Shift + R`
   - Firefox: `Ctrl + F5`
   
2. **Hoặc Clear Cache thủ công**:
   - Chrome → F12 → Network tab → checkbox "Disable cache"
   - Reload lại trang (F5)

3. **Test với Incognito Mode**:
   - Chrome: `Ctrl + Shift + N`
   - Truy cập lại https://hrflow.kienthanhtin.com/master-data-management
   - Import thử → Nếu OK = cache issue

---

## 📊 Feature Đã Request (Chưa Triển Khai)

### 1. Phân trang (Pagination)
**Status**: ❌ Chưa làm  
**Mô tả**: Hiện tại table hiển thị tất cả 39 nhân viên cùng lúc. Cần chia thành pages (VD: 10/page).  
**Priority**: MEDIUM

### 2. Xóa hàng loạt (Bulk Delete)
**Status**: ❌ Chưa làm  
**Mô tả**: Thêm checkbox cho từng row + button "Xóa đã chọn" để xóa nhiều employees cùng lúc.  
**Priority**: MEDIUM

**Cần triển khai 2 tính năng trên?** → Gửi request tiếp.

---

## 📝 Migration Files Applied

1. `20251215000000_add_employee_columns_to_profiles.sql` - Thêm 10 cột employee
2. `COMPLETE_EMPLOYEE_IMPORT_FIX.sql` - UPSERT function + RLS policies + test data

**Kiểm tra database:**
```sql
-- Check function exists
SELECT proname FROM pg_proc WHERE proname = 'upsert_employee_bulk';

-- Test với 2 employees
SELECT * FROM upsert_employee_bulk('[
  {"email":"test@example.com","full_name":"Test User","employment_status":"ACTIVE"},
  {"email":"andang@kienthanhtin.com","full_name":"An Dang Updated","employment_status":"ACTIVE"}
]'::jsonb);
```

---

## 🎯 Next Steps

1. **User test import với sample CSV** → Feedback kết quả
2. **Nếu cần pagination + bulk delete** → Báo để triển khai
3. **Nếu cần thêm cột khác** → List ra để add migration

---

**Last Updated**: 2024-12-15  
**Contact**: GitHub Copilot
