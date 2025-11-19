# 📧 Hướng dẫn cài đặt Outlook Calendar Integration

## 📋 Tổng quan

Tích hợp Outlook Calendar cho phép:
- ✅ Tự động đồng bộ sự kiện với Outlook Calendar
- ✅ Tạo Microsoft Teams meetings tự động
- ✅ Quản lý calendar cho tài khoản Microsoft 365 / Outlook.com
- ✅ Gửi email nhắc nhở từ Outlook

---

## 🔧 Bước 1: Đăng ký ứng dụng trong Azure AD

### 1.1 Truy cập Azure Portal

1. Mở trình duyệt và truy cập: https://portal.azure.com
2. Đăng nhập với tài khoản Microsoft 365 admin hoặc tài khoản cá nhân

### 1.2 Tạo App Registration

1. Trong Azure Portal, tìm kiếm **"Azure Active Directory"** hoặc **"Microsoft Entra ID"**
2. Click vào **Azure Active Directory** trong kết quả tìm kiếm
3. Menu bên trái → **App registrations**
4. Click nút **+ New registration**

### 1.3 Điền thông tin đăng ký

**Trong form "Register an application":**

| Field | Giá trị |
|-------|---------|
| **Name** | `Email Automator - Outlook Calendar` |
| **Supported account types** | `Accounts in any organizational directory and personal Microsoft accounts (e.g. Skype, Xbox)` |
| **Redirect URI** | - Platform: **Web**<br>- URI: `https://hrflow.kienthanhtin.com/calendar/outlook/callback` |

**Lưu ý quan trọng về Redirect URI:**
- ✅ Phải là `https` (không phải `http`)
- ✅ Không có dấu `/` cuối cùng
- ✅ Khớp chính xác với domain production
- ✅ Cho development: thêm thêm `http://localhost:8080/calendar/outlook/callback`

4. Click **Register**

---

## 🔐 Bước 2: Cấu hình Permissions

### 2.1 Thêm API Permissions

Sau khi tạo app, bạn sẽ thấy trang **Overview**:

1. Menu bên trái → **API permissions**
2. Click **+ Add a permission**
3. Chọn **Microsoft Graph**
4. Chọn **Delegated permissions**

### 2.2 Thêm các permissions sau:

Tìm và check các permissions này:

| Permission | Mô tả |
|------------|-------|
| **Calendars.ReadWrite** | Đọc và ghi calendar của user |
| **Calendars.ReadWrite.Shared** | Quản lý shared calendars |
| **User.Read** | Đọc thông tin user (email, tên) |
| **OnlineMeetings.ReadWrite** | Tạo Microsoft Teams meetings |

**Các bước:**
1. Search "Calendars.ReadWrite" → Check box
2. Search "Calendars.ReadWrite.Shared" → Check box
3. Search "User.Read" → Check box
4. Search "OnlineMeetings.ReadWrite" → Check box
5. Click **Add permissions** ở cuối form

### 2.3 Grant Admin Consent (Nếu cần)

Nếu app dùng cho organization:
1. Click nút **Grant admin consent for [Your Organization]**
2. Click **Yes** để confirm

⚠️ **Lưu ý:** Chỉ Admin mới có quyền grant consent cho toàn organization.

---

## 🔑 Bước 3: Tạo Client Secret

### 3.1 Tạo Secret

1. Menu bên trái → **Certificates & secrets**
2. Tab **Client secrets** (mặc định đã được chọn)
3. Click **+ New client secret**
4. Điền thông tin:
   - **Description**: `Email Automator Production Secret`
   - **Expires**: Chọn thời gian hết hạn (khuyến nghị: **24 months**)
5. Click **Add**

### 3.2 Copy Client Secret

⚠️ **QUAN TRỌNG:**
- Secret chỉ hiển thị **MỘT LẦN DUY NHẤT** khi tạo
- Copy ngay giá trị trong cột **Value** (không phải cột ID)
- Lưu vào nơi an toàn
- **Nếu mất secret, phải tạo lại!**

Example format:
```
your-client-secret-value-here~1a2B3c4D5e6F7g8H9i
```

---

## 📋 Bước 4: Lấy thông tin credentials

### 4.1 Application (client) ID

1. Menu bên trái → **Overview**
2. Copy giá trị **Application (client) ID**

Example:
```
12345678-1234-1234-1234-123456789abc
```

### 4.2 Directory (tenant) ID (Optional)

1. Vẫn ở trang **Overview**
2. Copy giá trị **Directory (tenant) ID**

**Lưu ý:**
- Nếu muốn support **cả tài khoản cá nhân và organization**, dùng `common`
- Nếu chỉ support **organization cụ thể**, dùng tenant ID

Example:
```
87654321-4321-4321-4321-abcdef123456
```

---

## ⚙️ Bước 5: Cấu hình trong Email Automator

### 5.1 Đăng nhập Admin Panel

1. Truy cập: https://hrflow.kienthanhtin.com
2. Đăng nhập với tài khoản **Admin**
3. Vào menu **Admin** → **Cấu hình hệ thống**

### 5.2 Tab "Outlook Calendar"

Điền thông tin vào form:

| Field | Giá trị | Nguồn |
|-------|---------|-------|
| **Client ID** | `12345678-1234-...` | Application (client) ID từ Azure |
| **Client Secret** | `your-secret~...` | Client secret vừa tạo |
| **Tenant ID** | `common` hoặc tenant ID | `common` cho multi-tenant |
| **Redirect URI** | `https://hrflow.kienthanhtin.com/calendar/outlook/callback` | Phải khớp với Azure config |
| **Enabled** | ✅ ON | Toggle switch |

### 5.3 Lưu cấu hình

1. Click nút **Lưu cấu hình**
2. Đợi thông báo "Cấu hình đã được lưu thành công"

---

## 🧪 Bước 6: Test kết nối

### 6.1 Kết nối tài khoản

1. Vào trang **Calendar**: https://hrflow.kienthanhtin.com/calendar
2. Click nút **Cài đặt** (⚙️)
3. Tìm section **Outlook Calendar**
4. Click **Kết nối với Outlook Calendar**

### 6.2 Quy trình OAuth

1. **Popup mở ra** → Màn hình đăng nhập Microsoft
2. **Chọn tài khoản** Microsoft/Outlook của bạn
3. **Review permissions** → App yêu cầu các quyền đã config
4. Click **Accept** / **Chấp nhận**
5. **Redirect về app** → Popup tự động đóng
6. Thấy badge **"✅ Đã kết nối"** trong Outlook Calendar section

### 6.3 Test tạo sự kiện

1. Trong trang Calendar, click **Tạo sự kiện**
2. Điền thông tin sự kiện
3. **Quan trọng:** Check option **"Đồng bộ với Outlook Calendar"**
4. Click **Tạo**
5. Mở Outlook Calendar → Kiểm tra sự kiện đã được tạo

---

## 🎯 Kết quả mong đợi

Sau khi hoàn tất setup:

✅ **Kết nối thành công**
- Badge "Đã kết nối" hiển thị trong Calendar Settings
- Thông tin tài khoản Outlook hiển thị

✅ **Đồng bộ sự kiện**
- Tạo event trong app → Tự động xuất hiện trong Outlook Calendar
- Cập nhật event → Thay đổi sync sang Outlook
- Xóa event → Tự động xóa khỏi Outlook

✅ **Microsoft Teams meetings**
- Events có thể tự động tạo Teams meeting link
- Attendees nhận Teams meeting invite

---

## 🐛 Troubleshooting

### Lỗi: "redirect_uri_mismatch"

**Nguyên nhân:** Redirect URI không khớp giữa Azure và app config

**Giải pháp:**
1. Kiểm tra **Azure Portal** → App registrations → Authentication → Redirect URIs
2. Phải có chính xác: `https://hrflow.kienthanhtin.com/calendar/outlook/callback`
3. Kiểm tra **Admin Panel** → Outlook Calendar → Redirect URI
4. Hai nơi phải **giống hệt nhau**
5. Đợi 5-10 phút sau khi sửa để Azure propagate changes

### Lỗi: "invalid_client"

**Nguyên nhân:** Client ID hoặc Client Secret sai

**Giải pháp:**
1. Kiểm tra **Client ID** trong Admin Panel khớp với Application (client) ID
2. Kiểm tra **Client Secret** đã copy đúng chưa
3. Client Secret có thể đã hết hạn → Tạo secret mới
4. Paste lại Client Secret vào Admin Panel

### Lỗi: "insufficient_privileges" hoặc "access_denied"

**Nguyên nhân:** Thiếu permissions hoặc chưa grant consent

**Giải pháp:**
1. Azure Portal → API permissions
2. Kiểm tra đã có đủ 4 permissions: Calendars.ReadWrite, Calendars.ReadWrite.Shared, User.Read, OnlineMeetings.ReadWrite
3. Nếu thiếu → Add permission
4. Click **Grant admin consent** (nếu dùng cho organization)
5. Disconnect và Connect lại trong app

### Lỗi: "Popup bị chặn"

**Nguyên nhân:** Browser chặn popup

**Giải pháp:**
1. Cho phép popup cho domain `hrflow.kienthanhtin.com`
2. Hoặc: Tắt popup blocker tạm thời
3. Thử lại kết nối

### Events không sync

**Kiểm tra:**
1. ✅ Đã kết nối Outlook Calendar thành công chưa?
2. ✅ Khi tạo event có check "Đồng bộ với Outlook" không?
3. ✅ Access token có hết hạn không? → Disconnect và Connect lại
4. ✅ Xem browser console (F12) có lỗi gì không?

---

## 🔄 So sánh Google Calendar vs Outlook Calendar

| Tính năng | Google Calendar | Outlook Calendar |
|-----------|----------------|------------------|
| **OAuth Provider** | Google OAuth 2.0 | Microsoft OAuth 2.0 |
| **Setup** | Google Cloud Console | Azure AD Portal |
| **Meeting Link** | Google Meet | Microsoft Teams |
| **API** | Google Calendar API | Microsoft Graph API |
| **Timezone** | Asia/Ho_Chi_Minh | SE Asia Standard Time |
| **Phổ biến tại VN** | 🔥🔥🔥 Cao | 🔥🔥 Trung bình |

---

## 📞 Support

Nếu gặp vấn đề, cung cấp thông tin:

1. Screenshot Azure Portal → App registrations → Overview (che Client Secret)
2. Screenshot Azure Portal → API permissions
3. Screenshot Admin Panel → Outlook Calendar config (che Client Secret)
4. Screenshot lỗi trong browser console (F12)
5. Thời gian chính xác đã tạo app registration

---

## 🔗 Resources

- **Azure Portal**: https://portal.azure.com
- **Microsoft Graph API Docs**: https://docs.microsoft.com/en-us/graph/
- **Microsoft OAuth 2.0**: https://docs.microsoft.com/en-us/azure/active-directory/develop/v2-oauth2-auth-code-flow
- **Calendar API**: https://docs.microsoft.com/en-us/graph/api/resources/calendar

---

## ✅ Checklist Setup

- [ ] Đã tạo App Registration trong Azure AD
- [ ] Đã thêm đủ 4 API permissions
- [ ] Đã grant admin consent (nếu cần)
- [ ] Đã tạo Client Secret
- [ ] Đã copy Application (client) ID
- [ ] Đã copy Client Secret (value, không phải ID)
- [ ] Đã cấu hình Redirect URI trong Azure
- [ ] Đã điền thông tin vào Admin Panel
- [ ] Đã bật Enabled switch
- [ ] Đã test kết nối thành công
- [ ] Đã test tạo event và sync với Outlook
