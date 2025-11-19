# 🔍 Debug Google OAuth 401 Error

## Thông tin hiện tại:
- **Client ID**: `1082262622429-5v65vb4bj28jvsutd4r4gpaiudsqeael.apps.googleusercontent.com`
- **Client Secret**: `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`
- **Redirect URI**: `https://hrflow.kienthanhtin.com/calendar/callback`
- **Error**: `Error 401: invalid_client`
- **Flow**: `GeneralOAuthFlow`

---

## 🎯 Các nguyên nhân phổ biến và cách fix

### 1. ⏰ Google chưa propagate changes (Phổ biến nhất!)

**Nguyên nhân**: Sau khi tạo OAuth client mới, Google cần 5-10 phút để cập nhật hệ thống.

**Giải pháp**:
- ✅ Đợi **5-10 phút** sau khi tạo OAuth client
- ✅ Clear browser cache và cookies
- ✅ Thử lại trong **Incognito/Private mode**

---

### 2. 🔐 OAuth Client bị vô hiệu hóa hoặc bị xóa

**Kiểm tra**:
1. Vào https://console.cloud.google.com
2. Chọn project: `gen-lang-client-0675605371`
3. Vào **APIs & Services** → **Credentials**
4. Tìm OAuth 2.0 Client ID với Client ID: `1082262622429-5v65vb4bj28jvsutd4r4gpaiudsqeael`
5. Kiểm tra xem có hiển thị không?
   - ❌ **Không thấy** → Đã bị xóa → Tạo lại
   - ✅ **Có thấy** → Tiếp tục bước 3

---

### 3. 🌐 Authorized Redirect URIs chưa đúng

**Kiểm tra cực kỳ kỹ**:
1. Click vào OAuth Client ID trong Google Cloud Console
2. Scroll xuống **Authorized redirect URIs**
3. Kiểm tra có URI này CHÍNH XÁC không:
   ```
   https://hrflow.kienthanhtin.com/calendar/callback
   ```

**⚠️ Lưu ý**:
- Phải là `https` (không phải `http`)
- Không có dấu `/` cuối cùng
- Không có khoảng trắng
- Không có query params hoặc fragments
- Phân biệt hoa thường (case-sensitive)

**Nếu sai hoặc chưa có**:
- Click **EDIT**
- Click **+ ADD URI**
- Paste chính xác: `https://hrflow.kienthanhtin.com/calendar/callback`
- Click **SAVE**
- **Đợi 5 phút** để Google cập nhật

---

### 4. 📋 Google Calendar API chưa được enable

**Kiểm tra**:
1. Vào **APIs & Services** → **Library**
2. Tìm "Google Calendar API"
3. Click vào
4. Xem status:
   - ✅ **API enabled** → OK
   - ❌ **ENABLE** button hiển thị → Click **ENABLE**

---

### 5. 🎭 OAuth Consent Screen chưa cấu hình đủ

**Kiểm tra**:
1. Vào **APIs & Services** → **OAuth consent screen**
2. Kiểm tra các field bắt buộc đã điền:
   - ✅ App name
   - ✅ User support email
   - ✅ Developer contact email
3. Click **EDIT APP** → Tab **Scopes**
4. Kiểm tra đã có 2 scopes:
   ```
   https://www.googleapis.com/auth/calendar
   https://www.googleapis.com/auth/calendar.events
   ```
5. Nếu chưa:
   - Click **ADD OR REMOVE SCOPES**
   - Search "calendar"
   - Check 2 scopes trên
   - Click **UPDATE** → **SAVE**

---

### 6. 👥 Test Users (Nếu app ở Testing mode)

**Kiểm tra**:
1. Vào **OAuth consent screen** → Tab **Test users**
2. Xem đã có email: `andang0376435133@gmail.com` chưa?
3. Nếu chưa:
   - Click **+ ADD USERS**
   - Nhập: `andang0376435133@gmail.com`
   - Click **SAVE**

---

### 7. 🔍 Verify credentials được gửi đúng

**Debug bằng Browser DevTools**:
1. Mở browser DevTools (F12)
2. Vào tab **Network**
3. Click "Kết nối với Google Calendar"
4. Xem request gửi đến Google OAuth
5. Kiểm tra URL có chứa:
   ```
   client_id=1082262622429-5v65vb4bj28jvsutd4r4gpaiudsqeael.apps.googleusercontent.com
   redirect_uri=https://hrflow.kienthanhtin.com/calendar/callback
   ```
6. Screenshot và gửi lại nếu có vấn đề

---

## 🧪 Test từng bước

### Test 1: Verify config trong database

Vào browser console (F12) và chạy:
```javascript
// Kiểm tra config đã lưu trong database
const { AppConfigService } = await import('./src/services/appConfigService');
const service = AppConfigService.getInstance();

const clientId = await service.get('google_calendar.client_id');
const clientSecret = await service.get('google_calendar.client_secret');
const redirectUri = await service.get('google_calendar.redirect_uri');
const enabled = await service.get('google_calendar.enabled');

console.log('Config in DB:', {
  clientId: clientId.data,
  clientSecret: clientSecret.data ? '***HIDDEN***' : 'NOT SET',
  redirectUri: redirectUri.data,
  enabled: enabled.data
});
```

**Kết quả mong đợi**:
```javascript
{
  clientId: "1082262622429-5v65vb4bj28jvsutd4r4gpaiudsqeael.apps.googleusercontent.com",
  clientSecret: "***HIDDEN***",
  redirectUri: "https://hrflow.kienthanhtin.com/calendar/callback",
  enabled: true
}
```

---

### Test 2: Verify OAuth URL được generate

Vào browser console và chạy:
```javascript
const { GoogleCalendarService } = await import('./src/services/googleCalendarService');
const authUrl = await GoogleCalendarService.getAuthUrl();
console.log('OAuth URL:', authUrl);
```

**Kiểm tra URL có chứa**:
- `client_id=1082262622429-5v65vb4bj28jvsutd4r4gpaiudsqeael.apps.googleusercontent.com`
- `redirect_uri=https%3A%2F%2Fhrflow.kienthanhtin.com%2Fcalendar%2Fcallback`
- `scope=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fcalendar`

---

### Test 3: Test trực tiếp với curl (Nâng cao)

Từ terminal, test exchange code:
```bash
curl -X POST https://oauth2.googleapis.com/token \
  -H "Content-Type: application/json" \
  -d '{
    "code": "TEST_CODE",
    "client_id": "1082262622429-5v65vb4bj28jvsutd4r4gpaiudsqeael.apps.googleusercontent.com",
    "client_secret": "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",
    "redirect_uri": "https://hrflow.kienthanhtin.com/calendar/callback",
    "grant_type": "authorization_code"
  }'
```

**Nếu 401 ngay cả ở đây** → Credentials không hợp lệ trong Google → Cần tạo lại

---

## 🔄 Giải pháp cuối cùng: Tạo lại OAuth Client

Nếu tất cả đều đã check mà vẫn lỗi:

1. **Xóa OAuth Client cũ**:
   - Vào Google Cloud Console → Credentials
   - Click vào OAuth Client
   - Click **DELETE**
   - Confirm

2. **Tạo OAuth Client mới**:
   - Click **+ CREATE CREDENTIALS** → **OAuth client ID**
   - Application type: **Web application**
   - Name: "Email Automator Production v2"
   - Authorized redirect URIs: `https://hrflow.kienthanhtin.com/calendar/callback`
   - Click **CREATE**
   - Copy **NEW** Client ID và Client Secret

3. **Update vào hệ thống**:
   - Paste Client ID và Client Secret mới
   - Lưu cấu hình
   - **Đợi 5-10 phút**
   - Test lại

---

## 📞 Thông tin cần gửi nếu vẫn lỗi

1. Screenshot Google Cloud Console → Credentials (che Client Secret)
2. Screenshot OAuth Consent Screen → Scopes
3. Screenshot browser DevTools → Network tab (request đến Google OAuth)
4. Kết quả Test 1 và Test 2 ở trên
5. Thời gian chính xác bạn tạo OAuth Client (để biết đã đủ 5-10 phút chưa)

---

## ✅ Checklist cuối cùng

- [ ] Đã đợi ít nhất 5-10 phút sau khi tạo OAuth Client
- [ ] Google Calendar API đã được enabled
- [ ] OAuth Consent Screen đã cấu hình đầy đủ (App name, emails, scopes)
- [ ] Scopes đã có: calendar + calendar.events
- [ ] Authorized redirect URIs có: `https://hrflow.kienthanhtin.com/calendar/callback`
- [ ] Test users có email: `andang0376435133@gmail.com`
- [ ] Client ID và Client Secret đã paste chính xác vào hệ thống
- [ ] Enabled switch đã bật
- [ ] Đã test trong Incognito/Private mode
- [ ] Đã clear browser cache
