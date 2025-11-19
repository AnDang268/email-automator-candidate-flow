# 📅 Hướng dẫn cấu hình Google Calendar Integration

## ❌ Lỗi phổ biến: "Error 401: invalid_client"

Lỗi này xảy ra khi:
- OAuth Client chưa được tạo trong Google Cloud Console
- Client ID hoặc Client Secret không đúng
- Redirect URI không khớp với cấu hình trong Google Cloud Console

---

## ✅ Hướng dẫn cấu hình từ đầu

### Bước 1: Truy cập Google Cloud Console

1. Vào https://console.cloud.google.com
2. Đăng nhập bằng Google Account của bạn
3. Tạo project mới hoặc chọn project hiện có

### Bước 2: Enable Google Calendar API

1. Trong Google Cloud Console, vào menu **APIs & Services** → **Library**
2. Tìm kiếm "**Google Calendar API**"
3. Click vào **Google Calendar API**
4. Click nút **ENABLE** để kích hoạt API

### Bước 3: Tạo OAuth 2.0 Credentials

#### 3.1. Cấu hình OAuth Consent Screen (Lần đầu)

1. Vào **APIs & Services** → **OAuth consent screen**
2. Chọn **External** (hoặc **Internal** nếu dùng Google Workspace)
3. Điền thông tin:
   - **App name**: Tên ứng dụng của bạn (VD: "Email Automator")
   - **User support email**: Email hỗ trợ
   - **Developer contact information**: Email liên hệ
4. Click **SAVE AND CONTINUE**
5. **Scopes**: Click **ADD OR REMOVE SCOPES**
   - Tìm và thêm:
     - `https://www.googleapis.com/auth/calendar`
     - `https://www.googleapis.com/auth/calendar.events`
6. Click **UPDATE** → **SAVE AND CONTINUE**
7. **Test users** (nếu app ở chế độ Testing):
   - Thêm email của người dùng test
8. Click **SAVE AND CONTINUE**

#### 3.2. Tạo OAuth Client ID

1. Vào **APIs & Services** → **Credentials**
2. Click **+ CREATE CREDENTIALS** → **OAuth client ID**
3. Chọn **Application type**: **Web application**
4. Điền thông tin:

   **Name**: Tên credential (VD: "Email Automator Web Client")

   **Authorized redirect URIs**: Click **+ ADD URI** và thêm:
   ```
   http://localhost:5173/calendar/callback
   ```

   **⚠️ QUAN TRỌNG**: Nếu deploy lên production, thêm cả:
   ```
   https://your-domain.com/calendar/callback
   ```

   VD: Nếu domain là `https://hr.company.com` thì redirect URI là:
   ```
   https://hr.company.com/calendar/callback
   ```

5. Click **CREATE**

6. **QUAN TRỌNG**: Copy **Client ID** và **Client Secret**
   ```
   Client ID: xxxxx-yyyyy.apps.googleusercontent.com
   Client Secret: GOCSPX-xxxxxxxxxxxxxxxxxxxx
   ```

### Bước 4: Cấu hình trong hệ thống

1. Đăng nhập vào hệ thống với tài khoản **System Admin**
2. Vào **System Admin** → **Cấu hình** → **Google Calendar Integration**
3. Bật switch **"Bật Google Calendar"**
4. Điền thông tin:
   - **Client ID**: Paste Client ID từ bước 3.2
   - **Client Secret**: Paste Client Secret từ bước 3.2
   - **Redirect URI**: Kiểm tra đúng với URI đã thêm trong Google Cloud Console
     - Development: `http://localhost:5173/calendar/callback`
     - Production: `https://your-domain.com/calendar/callback`
5. Click **Lưu cấu hình**

### Bước 5: Test kết nối

1. Vào trang **Calendar**
2. Click **Kết nối với Google Calendar** trong Settings
3. Sẽ mở Google OAuth screen
4. Chọn tài khoản Google
5. Click **Allow** để cấp quyền
6. Nếu thành công → redirect về trang Calendar với thông báo "Kết nối thành công"

---

## 🔧 Troubleshooting

### Lỗi: "Error 401: invalid_client"

**Nguyên nhân**:
- Client ID hoặc Client Secret không đúng
- OAuth client chưa được tạo hoặc đã bị xóa

**Giải pháp**:
1. Kiểm tra lại Client ID và Client Secret trong Google Cloud Console
2. Copy lại chính xác (không có khoảng trắng thừa)
3. Paste lại vào **System Admin** → **Google Calendar Integration**

### Lỗi: "redirect_uri_mismatch"

**Nguyên nhân**:
- Redirect URI trong hệ thống không khớp với Authorized redirect URIs trong Google Cloud Console

**Giải pháp**:
1. Vào Google Cloud Console → **Credentials** → chọn OAuth Client
2. Kiểm tra **Authorized redirect URIs**
3. Đảm bảo có URI: `http://localhost:5173/calendar/callback` (development)
4. Hoặc `https://your-domain.com/calendar/callback` (production)
5. URI phải khớp **chính xác** (bao gồm cả http/https, port, path)

### Lỗi: "Access blocked: This app's request is invalid"

**Nguyên nhân**:
- OAuth Consent Screen chưa được cấu hình
- Scopes chưa được thêm

**Giải pháp**:
1. Vào **OAuth consent screen** trong Google Cloud Console
2. Kiểm tra đã thêm scopes:
   - `https://www.googleapis.com/auth/calendar`
   - `https://www.googleapis.com/auth/calendar.events`
3. Lưu lại và thử kết nối lại

### Lỗi: "This app is blocked" (App ở chế độ Testing)

**Nguyên nhân**:
- OAuth app đang ở chế độ Testing
- Email người dùng chưa được thêm vào Test users

**Giải pháp**:
1. Vào **OAuth consent screen** → **Test users**
2. Thêm email của người dùng cần test
3. Hoặc publish app sang Production (nếu đã sẵn sàng)

---

## 📋 Checklist trước khi test

- [ ] ✅ Google Calendar API đã được enable
- [ ] ✅ OAuth Consent Screen đã được cấu hình
- [ ] ✅ Scopes đã được thêm (calendar + calendar.events)
- [ ] ✅ OAuth Client ID đã được tạo (Web application)
- [ ] ✅ Authorized redirect URIs đã được thêm đúng
- [ ] ✅ Client ID và Client Secret đã được copy chính xác
- [ ] ✅ Đã cấu hình trong System Admin → Google Calendar Integration
- [ ] ✅ Google Calendar đã được bật (enabled)

---

## 🔐 Bảo mật

- **Client Secret** được mã hóa khi lưu vào database (`encrypted_value` column)
- OAuth tokens (access_token, refresh_token) được lưu per-user trong `app_config`
- Chỉ System Admin mới có quyền cấu hình Google Calendar Integration
- Người dùng thường chỉ có thể kết nối/ngắt kết nối tài khoản Google của họ

---

## 📞 Hỗ trợ

Nếu vẫn gặp lỗi sau khi làm theo hướng dẫn:
1. Kiểm tra browser console (F12) để xem log chi tiết
2. Kiểm tra Network tab để xem request/response từ Google OAuth
3. Đảm bảo đang sử dụng browser không bị block cookies/third-party requests
