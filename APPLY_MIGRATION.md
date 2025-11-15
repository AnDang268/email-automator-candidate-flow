# Hướng dẫn áp dụng Migration Calendar Sharing

## 🔍 Vấn đề hiện tại

Events đã được lưu vào database nhưng **không hiển thị trên UI** vì migration `20251115120000_add_calendar_sharing.sql` chưa được áp dụng.

Migration này tạo:
- ✅ Bảng `calendar_shares` - quản lý chia sẻ lịch
- ✅ Views `my_shared_calendars` và `calendars_shared_with_me`
- ✅ Function `get_accessible_calendar_events` - **QUAN TRỌNG** để load events
- ✅ RLS policies mới cho calendar sharing

## 📋 Các bước áp dụng migration

### Cách 1: Qua Supabase Dashboard (Khuyến nghị)

1. **Mở Supabase Dashboard**
   - Truy cập: https://supabase.com/dashboard
   - Đăng nhập vào tài khoản của bạn
   - Chọn project: `gfsokdunlgahmjdarwaf`

2. **Mở SQL Editor**
   - Click vào **SQL Editor** ở menu bên trái
   - Click **New Query**

3. **Copy migration SQL**
   - Mở file: `supabase/migrations/20251115120000_add_calendar_sharing.sql`
   - Copy toàn bộ nội dung (315 dòng)
   - Paste vào SQL Editor

4. **Chạy migration**
   - Click nút **Run** (hoặc nhấn Ctrl/Cmd + Enter)
   - Chờ cho đến khi thấy thông báo thành công

5. **Kiểm tra kết quả**
   - Bạn sẽ thấy các thông báo:
     ```
     ✅ Table: calendar_shares
     ✅ Functions: can_view_user_calendar, get_accessible_calendar_events
     ✅ Updated RLS policies for shared calendar access
     ✅ Views: my_shared_calendars, calendars_shared_with_me
     ```

### Cách 2: Kiểm tra qua Web Interface

Sau khi dev server đang chạy:

1. Mở trình duyệt và truy cập:
   ```
   http://localhost:8080/check-migration.html
   ```

2. Click nút **"Chạy kiểm tra"**

3. Công cụ sẽ kiểm tra:
   - ✅ Bảng calendar_shares có tồn tại không
   - ✅ View my_shared_calendars có tồn tại không
   - ✅ View calendars_shared_with_me có tồn tại không
   - ✅ Function get_accessible_calendar_events có hoạt động không
   - ✅ Bảng calendar_events có bao nhiêu records

4. Nếu có lỗi, công cụ sẽ hiển thị hướng dẫn áp dụng migration

## 🧪 Xác nhận migration đã được áp dụng

Sau khi áp dụng migration, làm theo các bước sau để xác nhận:

### 1. Kiểm tra function đã tồn tại

Chạy query sau trong SQL Editor:

```sql
SELECT
  routine_name,
  routine_type
FROM information_schema.routines
WHERE routine_name = 'get_accessible_calendar_events'
AND routine_schema = 'public';
```

Kết quả phải trả về 1 row với `routine_type = 'FUNCTION'`

### 2. Kiểm tra tables và views

```sql
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN (
  'calendar_shares',
  'my_shared_calendars',
  'calendars_shared_with_me'
);
```

Kết quả phải trả về 3 rows

### 3. Test function với user hiện tại

```sql
SELECT * FROM get_accessible_calendar_events(
  auth.uid(),
  '2025-01-01',
  '2025-12-31'
);
```

Kết quả sẽ hiển thị tất cả events mà user có quyền truy cập

## 🎉 Sau khi áp dụng migration thành công

1. **Reload trang Calendar**
   - Truy cập: http://localhost:8080/calendar
   - Nhấn F5 hoặc Ctrl+R để reload
   - Events sẽ hiển thị trên tất cả views: Tháng, Tuần, Ngày, Danh sách

2. **Thử tính năng chia sẻ**
   - Click nút **"Chia sẻ"** trên trang Calendar
   - Chọn người dùng để chia sẻ lịch
   - Cấp quyền (Xem, Sửa, Xóa)
   - Click **"Chia sẻ lịch"**

3. **Xem lịch được chia sẻ**
   - Tab **"Đã chia sẻ"**: Xem danh sách người bạn đã chia sẻ lịch
   - Tab **"Nhận chia sẻ"**: Xem lịch của người khác chia sẻ cho bạn

## ❓ Nếu vẫn còn lỗi

### Lỗi: "function get_accessible_calendar_events does not exist"

✅ **Giải pháp**: Migration chưa được áp dụng hoặc áp dụng không thành công
- Làm lại Cách 1 ở trên
- Kiểm tra SQL Editor có báo lỗi gì không
- Nếu có lỗi, copy lỗi và liên hệ support

### Lỗi: "permission denied for function get_accessible_calendar_events"

✅ **Giải pháp**: Chạy câu lệnh grant permissions:
```sql
GRANT EXECUTE ON FUNCTION get_accessible_calendar_events TO authenticated;
```

### Events vẫn không hiển thị sau khi áp dụng migration

1. Mở **Browser Console** (F12 → Console tab)
2. Reload trang Calendar
3. Tìm lỗi có chứa "get_accessible_calendar_events"
4. Copy lỗi và kiểm tra

## 📞 Hỗ trợ

Nếu gặp vấn đề, cung cấp thông tin sau:
- Screenshot lỗi từ Browser Console
- Screenshot từ Supabase SQL Editor
- Kết quả từ công cụ check-migration.html
