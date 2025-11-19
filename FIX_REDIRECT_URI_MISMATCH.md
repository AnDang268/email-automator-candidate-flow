# 🔧 Hướng dẫn sửa lỗi redirect_uri_mismatch

## ❌ Lỗi hiện tại

```
Error 400: redirect_uri_mismatch
Access blocked: This app's request is invalid
```

## 🎯 Nguyên nhân

Redirect URI trong OAuth request không khớp với cấu hình trong Google Cloud Console.

## ✅ Giải pháp

### Bước 1: Kiểm tra Redirect URI hiện tại của hệ thống

Domain hiện tại của bạn: **https://hrflow.kienthanhtin.com**

Redirect URI được sử dụng: **https://hrflow.kienthanhtin.com/calendar/callback**

### Bước 2: Cấu hình trong Google Cloud Console

1. **Truy cập Google Cloud Console**
   - Mở: https://console.cloud.google.com
   - Chọn project: `gen-lang-client-0675605371`

2. **Vào Credentials**
   - Menu bên trái → **APIs & Services** → **Credentials**
   - Tìm OAuth 2.0 Client ID: `1082262622429-5v65vb4bj28jvsutd4r4gpaiudsqeael`
   - Click vào tên để chỉnh sửa

3. **Kiểm tra Authorized redirect URIs**

   Phải có **CHÍNH XÁC** URI sau:
   ```
   https://hrflow.kienthanhtin.com/calendar/callback
   ```

   ⚠️ **Lưu ý quan trọng**:
   - ✅ Phải là `https` (không phải `http`)
   - ✅ Không có dấu `/` cuối cùng
   - ✅ Không có khoảng trắng thừa
   - ✅ Phân biệt hoa thường
   - ✅ Không có query params (`?abc=xyz`)

4. **Thêm hoặc sửa Redirect URI**

   Nếu chưa có hoặc sai:
   - Click **+ ADD URI** (nếu chưa có)
   - Hoặc click **✏️ Edit** (nếu URI sai)
   - Paste chính xác: `https://hrflow.kienthanhtin.com/calendar/callback`
   - Click **SAVE**

5. **Đợi Google propagate changes**

   ⏰ **Đợi 5-10 phút** sau khi lưu để Google cập nhật hệ thống

### Bước 3: Cấu hình trong Admin Panel

1. **Đăng nhập vào hệ thống**
   - Truy cập: https://hrflow.kienthanhtin.com
   - Đăng nhập với tài khoản Admin

2. **Vào trang Admin > Cấu hình Google Calendar**
   - Menu → **Admin** → **Cấu hình hệ thống**
   - Tab: **Google Calendar**

3. **Điền thông tin**
   ```
   Client ID: 1082262622429-5v65vb4bj28jvsutd4r4gpaiudsqeael.apps.googleusercontent.com
   Client Secret: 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
   Redirect URI: https://hrflow.kienthanhtin.com/calendar/callback
   ```

4. **Bật Google Calendar**
   - Toggle switch: **Enabled** = ON ✅
   - Click **Lưu cấu hình**

### Bước 4: Test kết nối

1. **Vào trang Calendar**
   - Truy cập: https://hrflow.kienthanhtin.com/calendar
   - Click nút **Cài đặt** (⚙️)

2. **Kết nối Google Calendar**
   - Click **Kết nối với Google Calendar**
   - Popup mở ra → **QUAN TRỌNG**: Bây giờ bạn sẽ thấy màn hình chọn tài khoản!

3. **Chọn tài khoản đúng**
   - Chọn tài khoản: **it01.ktt@gmail.com** (hoặc tài khoản bạn muốn)
   - Cho phép quyền truy cập Calendar
   - Popup tự động đóng
   - Thấy thông báo: "Đã kết nối Google Calendar thành công" ✅

## 🔍 Troubleshooting

### Vẫn gặp lỗi redirect_uri_mismatch?

**Kiểm tra kỹ lại:**

1. ✅ Redirect URI trong Google Console có **chính xác 100%** không?
   ```
   https://hrflow.kienthanhtin.com/calendar/callback
   ```

2. ✅ Đã **SAVE** trong Google Console chưa?

3. ✅ Đã đợi **5-10 phút** sau khi save chưa?

4. ✅ Redirect URI trong Admin Panel có **khớp 100%** không?

5. ✅ Thử **Incognito/Private mode** để tránh cache

6. ✅ Clear browser cache và cookies

### Debug bằng Browser DevTools

1. Mở Calendar page
2. Nhấn **F12** → Tab **Network**
3. Click "Kết nối với Google Calendar"
4. Xem request đến Google OAuth
5. Kiểm tra URL có chứa:
   ```
   redirect_uri=https%3A%2F%2Fhrflow.kienthanhtin.com%2Fcalendar%2Fcallback
   ```
6. Screenshot và gửi lại nếu sai

### Vẫn lỗi sau 10 phút?

**Giải pháp cuối cùng: Tạo lại OAuth Client**

1. **Xóa OAuth Client cũ**
   - Google Console → Credentials
   - Click vào Client ID
   - Click **DELETE** → Confirm

2. **Tạo OAuth Client mới**
   - Click **+ CREATE CREDENTIALS** → **OAuth client ID**
   - Application type: **Web application**
   - Name: `Email Automator - HRFlow`
   - Authorized redirect URIs:
     ```
     https://hrflow.kienthanhtin.com/calendar/callback
     ```
   - Click **CREATE**

3. **Copy credentials mới**
   - Copy **Client ID**
   - Copy **Client Secret**

4. **Update vào Admin Panel**
   - Paste Client ID và Client Secret mới
   - Lưu cấu hình
   - **Đợi 5-10 phút**
   - Test lại

## 🎉 Kết quả mong đợi

Sau khi sửa xong:

1. ✅ Click "Kết nối với Google Calendar"
2. ✅ **Màn hình chọn tài khoản Google hiển thị**
3. ✅ Chọn tài khoản: `it01.ktt@gmail.com`
4. ✅ Cho phép quyền truy cập
5. ✅ Kết nối thành công
6. ✅ Events tự động sync với Google Calendar

## 📞 Liên hệ support

Nếu vẫn gặp vấn đề, cung cấp:

1. Screenshot Google Cloud Console → Credentials (che Client Secret)
2. Screenshot Authorized redirect URIs section
3. Screenshot browser DevTools → Network tab
4. Screenshot Admin Panel → Google Calendar config (che Client Secret)
5. Thời gian chính xác đã tạo/sửa OAuth Client
