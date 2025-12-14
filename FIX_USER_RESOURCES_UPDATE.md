# 🔧 Hướng dẫn Fix Lỗi Cập Nhật Tài Nguyên

## ❌ Vấn đề
Không thể cập nhật thông tin tài nguyên trong phân hệ tài sản, gặp lỗi 400.

## 🔍 Nguyên nhân
1. **Trigger logic không xử lý NULL expiry_date đúng cách**: Trigger `calculate_resource_days_until_expiry()` không set `alert_status = 'NONE'` khi `expiry_date` là NULL, có thể gây lỗi constraint.

2. **Dữ liệu gửi lên không đúng format**: 
   - Field `access_level` trong database là chữ HOA ('READ', 'WRITE') nhưng frontend gửi chữ thường
   - Field `created_by` được gửi lên khi update (không nên)
   - Thiếu validation các trường bắt buộc

## ✅ Giải pháp

### Bước 1: Chạy SQL Fix Trigger
1. Mở Supabase Dashboard: https://supabase.com/dashboard
2. Chọn project
3. Vào **SQL Editor**
4. Copy nội dung file `fix_user_resources_trigger.sql` và run
5. Verify bằng cách chạy:
```sql
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_name = 'calculate_resource_days_until_expiry';
```

### Bước 2: Các Thay Đổi Code Đã Áp Dụng

#### 1. Validation đầu vào (UserResourcesManager.tsx)
- Kiểm tra các trường bắt buộc: `employee_id`, `employee_name`, `department`, `resource_name`
- Trim whitespace từ tất cả input string
- Hiển thị thông báo lỗi cụ thể cho từng trường

#### 2. Xử lý dữ liệu đúng format
- Convert `access_level` từ chữ thường → chữ HOA (read → READ)
- Chỉ gửi `created_by` khi INSERT, gửi `updated_by` khi UPDATE
- Convert empty string thành NULL cho các trường optional
- Convert cost fields từ string → number

#### 3. Error logging chi tiết hơn
- Log cả error object và data được gửi lên
- Hiển thị error message thực từ Supabase thay vì message chung

## 🧪 Cách Test

1. **Khởi động ứng dụng:**
```powershell
npm run dev
```

2. **Vào phân hệ Tài sản → Tài nguyên người dùng**

3. **Test case 1: Cập nhật tài nguyên có expiry_date**
   - Chọn một resource có ngày hết hạn
   - Click Edit
   - Thay đổi thông tin (vd: tên, phòng ban)
   - Click Cập nhật
   - ✅ Phải lưu thành công

4. **Test case 2: Cập nhật tài nguyên KHÔNG có expiry_date**
   - Chọn resource không có ngày hết hạn
   - Click Edit
   - Thay đổi thông tin
   - Click Cập nhật
   - ✅ Phải lưu thành công

5. **Test case 3: Validation lỗi**
   - Click Edit resource
   - Xóa trống trường "Tên nhân viên"
   - Click Cập nhật
   - ✅ Phải hiện toast error: "Tên nhân viên là bắt buộc"

6. **Test case 4: Tạo mới resource**
   - Click "Cấp phát Tài nguyên mới"
   - Điền đầy đủ thông tin
   - Click Cập nhật
   - ✅ Phải tạo thành công

## 📋 Checklist Hoàn Thành

- [x] Fix trigger `calculate_resource_days_until_expiry()` để xử lý NULL expiry_date
- [x] Add validation cho các trường bắt buộc
- [x] Convert `access_level` sang chữ HOA
- [x] Tách logic `created_by` (INSERT) vs `updated_by` (UPDATE)
- [x] Trim whitespace từ tất cả string inputs
- [x] Convert empty strings thành NULL
- [x] Improve error logging
- [ ] **CHẠY SQL FIX TRIGGER TRÊN DATABASE** ← CẦN LÀM

## 🔍 Debug Checklist (Nếu vẫn lỗi)

1. **Mở DevTools Console**
   - F12 → Console tab
   - Xem error log chi tiết: "Error saving user resource:"
   - Xem data được gửi: "Resource data being saved:"

2. **Kiểm tra Supabase Logs**
   - Supabase Dashboard → Logs → Postgres Logs
   - Tìm error messages liên quan đến `user_resources`

3. **Verify trigger đã được cập nhật**
```sql
SELECT prosrc FROM pg_proc 
WHERE proname = 'calculate_resource_days_until_expiry';
```
Phải thấy logic mới với `ELSE NEW.alert_status := 'NONE';`

4. **Test direct SQL update**
```sql
UPDATE user_resources 
SET employee_name = 'Test Update',
    updated_by = 'your-user-uuid'
WHERE id = 'some-resource-id';
```
Nếu SQL update trực tiếp thành công → vấn đề ở frontend
Nếu SQL update cũng lỗi → vấn đề ở trigger/constraint

## 📞 Liên hệ
Nếu vẫn gặp vấn đề sau khi làm theo hướng dẫn, vui lòng cung cấp:
1. Screenshot error từ DevTools Console
2. Error log từ Supabase Dashboard
3. Data đang cố gắng update (từ console log "Resource data being saved:")
