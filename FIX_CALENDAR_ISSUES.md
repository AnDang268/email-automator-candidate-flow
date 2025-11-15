# 🔧 Hướng dẫn sửa lỗi Calendar

## 📊 Tóm tắt các vấn đề

| Vấn đề | Nguyên nhân | Trạng thái |
|--------|-------------|------------|
| Events không hiển thị trên UI | Migration chưa áp dụng | ⚠️ Cần fix |
| Không kết nối Google Calendar | Thiếu OAuth credentials | ⚠️ Cần config |
| Date/time picker | HTML5 inputs hoạt động bình thường | ✅ OK |

---

## 🎯 Vấn đề 1: Events không hiển thị trên UI

### Nguyên nhân
Migration `20251115120000_add_calendar_sharing.sql` chưa được áp dụng vào database. Khi tải events, code gọi function `get_accessible_calendar_events` nhưng function này chưa tồn tại nên lỗi bị ẩn và trả về mảng rỗng.

### Cách kiểm tra
1. Mở http://localhost:8080/check-migration.html
2. Click "Chạy kiểm tra"
3. Xem kết quả

### Cách sửa (Chi tiết xem APPLY_MIGRATION.md)

**Bước 1:** Mở Supabase Dashboard
- URL: https://supabase.com/dashboard
- Chọn project: `gfsokdunlgahmjdarwaf`

**Bước 2:** Vào SQL Editor
- Menu bên trái → SQL Editor → New Query

**Bước 3:** Copy & Run migration
```bash
# Copy toàn bộ nội dung file này:
supabase/migrations/20251115120000_add_calendar_sharing.sql

# Paste vào SQL Editor và Run
```

**Bước 4:** Verify
- Reload trang calendar: http://localhost:8080/calendar
- Events sẽ hiển thị trên tất cả views (Tháng, Tuần, Ngày, Danh sách)

---

## 🔗 Vấn đề 2: Không kết nối Google Calendar

### Nguyên nhân
File `.env` thiếu Google Calendar OAuth credentials.

### Cách sửa

**Bước 1:** Tạo Google OAuth Credentials

1. Truy cập Google Cloud Console: https://console.cloud.google.com/
2. Chọn hoặc tạo project mới
3. Enable Google Calendar API:
   - APIs & Services → Library
   - Tìm "Google Calendar API"
   - Click Enable

4. Tạo OAuth 2.0 Credentials:
   - APIs & Services → Credentials
   - Create Credentials → OAuth client ID
   - Application type: **Web application**
   - Name: `Email Automator Calendar`
   - Authorized redirect URIs:
     ```
     http://localhost:8080/calendar/callback
     http://localhost:5173/calendar/callback
     ```
   - Click Create

5. Copy Client ID và Client Secret

**Bước 2:** Thêm vào file .env

Mở file `.env` và thêm vào cuối file:

```bash
# Google Calendar OAuth Configuration
VITE_GOOGLE_CALENDAR_CLIENT_ID=your_client_id_here.apps.googleusercontent.com
VITE_GOOGLE_CALENDAR_CLIENT_SECRET=your_client_secret_here
VITE_GOOGLE_CALENDAR_REDIRECT_URI=http://localhost:8080/calendar/callback
```

**Thay thế:**
- `your_client_id_here` → Client ID từ Google Cloud Console
- `your_client_secret_here` → Client Secret từ Google Cloud Console

**Bước 3:** Restart dev server

```bash
# Dừng server hiện tại (Ctrl+C)
# Chạy lại:
npm run dev
```

**Bước 4:** Test kết nối

1. Truy cập: http://localhost:8080/calendar
2. Click nút "Cài đặt"
3. Click "Kết nối với Google Calendar"
4. Đăng nhập Google và cấp quyền
5. Sẽ redirect về calendar với trạng thái "Đã kết nối"

---

## 📅 Vấn đề 3: Date/Time Picker

### Hiện trạng
Form "Tạo sự kiện" đang dùng HTML5 input types:
- `<input type="date">` cho ngày
- `<input type="time">` cho giờ

Các input này hoạt động bình thường và có giá trị mặc định:
- Ngày: Hôm nay
- Giờ bắt đầu: 09:00
- Giờ kết thúc: 10:00

### Nếu cần cải thiện UX

Nếu muốn dùng date picker đẹp hơn (như react-datepicker hoặc shadcn/ui calendar), có thể nâng cấp sau. Hiện tại HTML5 inputs đủ dùng và tương thích tốt trên mọi trình duyệt hiện đại.

---

## ✅ Checklist sau khi sửa xong

### 1. Migration đã áp dụng
- [ ] Chạy check-migration.html → Tất cả tests PASS
- [ ] Vào trang Calendar → Thấy events hiển thị
- [ ] Thử các views: Tháng, Tuần, Ngày, Danh sách → Đều hiển thị events
- [ ] Tạo event mới → Event xuất hiện ngay lập tức

### 2. Google Calendar kết nối
- [ ] File .env có VITE_GOOGLE_CALENDAR_* configs
- [ ] Click "Kết nối với Google" → Mở popup đăng nhập
- [ ] Sau khi authorize → Thấy "Đã kết nối với Google Calendar"
- [ ] Tạo event mới → Event tự động sync lên Google Calendar

### 3. Calendar Sharing hoạt động
- [ ] Click "Chia sẻ" → Dialog hiển thị
- [ ] Tab "Chia sẻ mới" → Có danh sách users
- [ ] Chọn user, cấp quyền, share → Thành công
- [ ] Tab "Đã chia sẻ" → Hiển thị danh sách đã share
- [ ] User được share → Vào tab "Nhận chia sẻ" thấy lịch
- [ ] User được share → Thấy events của người share trên calendar

---

## 🐛 Debugging

### Kiểm tra Browser Console

1. Mở Calendar page
2. Nhấn F12 → Console tab
3. Reload page
4. Tìm lỗi liên quan đến:
   - `get_accessible_calendar_events`
   - `calendar_shares`
   - Google Calendar

### Các lỗi phổ biến

#### Lỗi: "function get_accessible_calendar_events does not exist"
```
✅ Fix: Áp dụng migration (xem phần Vấn đề 1)
```

#### Lỗi: "relation calendar_shares does not exist"
```
✅ Fix: Áp dụng migration (xem phần Vấn đề 1)
```

#### Lỗi: "redirect_uri_mismatch" khi connect Google
```
✅ Fix: Kiểm tra redirect URI trong Google Console phải khớp với .env
- Console: http://localhost:8080/calendar/callback
- .env: VITE_GOOGLE_CALENDAR_REDIRECT_URI=http://localhost:8080/calendar/callback
```

#### Events vẫn không hiển thị sau khi áp dụng migration
```
1. Clear browser cache & cookies
2. Logout và login lại
3. Check browser console có lỗi gì không
4. Verify migration: SELECT * FROM pg_available_extensions WHERE name = 'get_accessible_calendar_events';
```

---

## 📞 Liên hệ Support

Nếu vẫn gặp vấn đề sau khi làm theo hướng dẫn, cung cấp:

1. **Screenshot browser console** (F12 → Console)
2. **Screenshot Supabase SQL Editor** (nếu có lỗi khi run migration)
3. **Kết quả từ check-migration.html**
4. **File .env** (che mất sensitive info như API keys, secrets)

---

## 🎉 Kết quả mong đợi

Sau khi hoàn thành tất cả các bước:

1. ✅ Trang Calendar load nhanh và hiển thị tất cả events
2. ✅ Các view Tháng/Tuần/Ngày/Danh sách đều hoạt động
3. ✅ Tạo event mới → Event xuất hiện ngay
4. ✅ Kết nối Google Calendar thành công
5. ✅ Events tự động sync với Google Calendar
6. ✅ Chia sẻ lịch với đồng nghiệp
7. ✅ Xem lịch được share từ người khác
8. ✅ Tự động tạo lịch khi đánh giá ứng viên và lên lịch phỏng vấn
