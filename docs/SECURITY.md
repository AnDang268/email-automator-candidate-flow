# Security & Compliance Policies

**Tài liệu Chính sách Bảo mật, Cấu hình RLS và Quản lý Két sắt Mật mã**

---

## 📑 Table of Contents

1. [Row Level Security (Chính sách Bảo mật RLS)](#1-row-level-security-chính-sách-bảo-mật-rls)
2. [Credentials Vault Encryption (Mã hóa Két sắt mật khẩu)](#2-credentials-vault-encryption-mã-hóa-két-sắt-mật-khẩu)
3. [Access Rate Limits (Giới hạn Tần suất Truy cập)](#3-access-rate-limits-giới-hạn-tần-suất-truy-cập)
4. [Security Audit Logging (Nhật ký Kiểm toán An ninh)](#4-security-audit-logging-nhật-ký-kiểm-toán-an-ninh)

---

## 1. Row Level Security (Chính sách Bảo mật RLS)

Supabase PostgreSQL được kích hoạt tính năng **Row Level Security (RLS)** trên tất cả các bảng dữ liệu của hệ thống để ngăn chặn việc rò rỉ dữ liệu hoặc truy cập trái phép qua Client anon key.

### 1.1. Nguyên tắc RLS trong hệ thống

- **Bảng dữ liệu công cộng (Public read)**: Các bảng như `wiki_posts`, `company_info` cho phép truy cập đọc không cần xác thực (hoặc sử dụng mã token ký số). Tuy nhiên, các thao tác Thêm/Sửa/Xóa đều bị chặn nếu không có quyền admin.
- **Bảng dữ liệu ứng viên & tài sản (Private data)**: Bảng `candidates`, `basic_assets`, `user_resources`, `contracts` yêu cầu xác thực JWT hợp lệ. Chỉ có tài khoản có vai trò quản trị (Admin) hoặc nhân sự sở hữu tài sản tương ứng mới được phép thao tác.
- **Bảng cấu hình hệ thống (`app_config`)**: Client chỉ đọc được các giá trị không nhạy cảm; anonymous chỉ đọc được các hàng được đánh dấu public. Giá trị mã hóa, mật khẩu, token, API key và `smtp_accounts` chỉ đọc/chỉnh sửa được bởi tài khoản đang hoạt động có role `admin`, `hr_admin` hoặc `super_admin`.
- **Email và CV**: API gửi email và parse CV xác thực Bearer JWT cùng role HR/admin. Public booking chỉ kích hoạt thông báo cho sự kiện mới thuộc calendar token tương ứng.

### 1.2. Bí mật và quyền máy chủ

- `SUPABASE_SERVICE_ROLE_KEY` chỉ được đặt trong môi trường server/Vercel Functions, tuyệt đối không dùng tiền tố `VITE_` hoặc đưa vào frontend.
- Các server-side API cần service-role access phải kiểm tra JWT/role trước khi trả lời yêu cầu; không dùng service role thay cho xác thực người gọi.
- Không log mật khẩu SMTP, token, nội dung CV, địa chỉ người nhận hoặc nội dung email. Nếu bí mật từng được commit, cần rotate ngay; xóa file khỏi Git không xóa bí mật khỏi lịch sử commit.

### 1.3. Ví dụ về SQL RLS Policy (Cho bảng `basic_assets`)

```sql
-- Kích hoạt RLS
ALTER TABLE public.basic_assets ENABLE ROW LEVEL SECURITY;

-- Tạo chính sách cho phép đọc (Select)
CREATE POLICY "Allow read access for authenticated users or custodians"
ON public.basic_assets
FOR SELECT
TO authenticated
USING (
  auth.uid() = asset_owner
  OR auth.uid() = asset_custodian
  OR (SELECT get_current_user_role()) = 'admin'
);
```

---

## 2. Credentials Vault Encryption (Mã hóa Két sắt mật khẩu)

Hệ thống cung cấp tính năng Két sắt mật mã (`credentials_vault`) để lưu trữ an toàn các thông tin đăng nhập nhạy cảm (như mật khẩu quản trị mạng, tài khoản hosting, mật khẩu Gmail SMTP).

### 2.1. Giải pháp mã hóa cơ sở dữ liệu

- Dự án sử dụng tiện ích mở rộng **`pgcrypto`** của PostgreSQL để mã hóa dữ liệu trực tiếp trong cơ sở dữ liệu.
- Các trường mật khẩu nhạy cảm không bao giờ lưu trữ dưới dạng văn bản thô (plaintext). Chúng được mã hóa bằng hàm `pgp_sym_encrypt` sử dụng một khóa bí mật (secret key) được định cấu hình ở cấp độ máy chủ Supabase.
- Khi truy vấn giải mã, hệ thống yêu cầu quyền admin cấp cao và gọi hàm giải mã `pgp_sym_decrypt`.

### 2.2. Minh họa SQL Mã hóa / Giải mã

```sql
-- Thêm bản ghi mã hóa
INSERT INTO public.credentials_vault (key_name, encrypted_password)
VALUES ('GMAIL_SMTP', pgp_sym_encrypt('my_super_secret_password', 'secret_key_config'));

-- Giải mã hiển thị
SELECT pgp_sym_decrypt(encrypted_password::bytea, 'secret_key_config')
FROM public.credentials_vault
WHERE key_name = 'GMAIL_SMTP';
```

---

## 3. Access Rate Limits (Giới hạn Tần suất Truy cập)

Để bảo vệ hệ thống khỏi các cuộc tấn công Brute-force hoặc lạm dụng API gửi email, một hệ thống rate limit đã được thiết lập thông qua bảng `access_rate_limits`.

- **Thời gian theo dõi**: Định cấu hình theo block 1 phút hoặc 1 giờ.
- **Ngưỡng giới hạn (Limits)**:
  - API gửi email (`/api/send`): Tối đa 10 email/phút đối với nhân sự, 50 email/phút đối với admin.
  - API gọi Gemini AI trích xuất CV: Tối đa 5 lượt gọi/phút cho mỗi địa chỉ IP.
- **Khóa tạm thời (Block)**: Nếu vượt quá ngưỡng giới hạn, địa chỉ IP hoặc tài khoản người dùng sẽ bị khóa truy cập API tương ứng trong vòng 15 phút.

---

## 4. Security Audit Logging (Nhật ký Kiểm toán An ninh)

Mọi hành động thao tác dữ liệu nhạy cảm hoặc thay đổi quyền hạn đều được tự động ghi nhận lại nhằm phục vụ công tác giám sát an ninh thông tin.

### 4.1. Bảng lưu trữ: `security_logs` và `security_audit_logs`

- `event_type`: Loại sự kiện (vd: `LOGIN_SUCCESS`, `LOGIN_FAILED`, `PERMISSION_CHANGED`, `VAULT_DECRYPTED`, `ASSET_DELETED`).
- `user_id`: Định danh nhân sự thực hiện hành động.
- `ip_address` / `user_agent`: Địa chỉ IP mạng và thông tin trình duyệt của người dùng thực hiện.
- `event_details` (JSONB): Thông tin metadata mô tả sự thay đổi (lưu giá trị cũ và giá trị mới của trường dữ liệu).

### 4.2. Nguyên tắc an toàn

Nhật ký kiểm toán là dữ liệu **chỉ đọc (Read-only)** đối với tất cả người dùng, kể cả quản trị viên hệ thống. Bảng này không cho phép chạy lệnh `UPDATE` hoặc `DELETE` để đảm bảo dữ liệu ghi nhận không bị sửa đổi hay xóa dấu vết.

---

**Last Updated**: 2026-06-07  
**Security Guide version**: 3.0
