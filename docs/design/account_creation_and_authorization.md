# Mô Tả Chức Năng: Tạo Tài Khoản & Phân Quyền (Account Creation & Authorization)

Tài liệu này mô tả chi tiết thiết kế kỹ thuật cho module Quản lý Tài khoản (Account Management) và Phân quyền (Authorization), bao gồm kiến trúc Frontend và Backend. Tài liệu được dùng để chuyển giao cho bộ phận phát triển (Dev).

---

## 1. Tổng Quan Hệ Thống

Hệ thống sử dụng mô hình lai giữa **RBAC (Role-Based Access Control)** và **ABAC (Attribute-Based Access Control)** để đảm bảo tính linh hoạt và bảo mật cao.

* **Cơ chế xác thực (Authentication):** Sử dụng Supabase Auth (JWT).
* **Cơ chế phân quyền (Authorization):**
  * **Role-based (Mặc định):** Người dùng thuộc một nhóm vai trò (Ví dụ: `admin`, `hr_staff`) sẽ thừa hưởng quyền mặc định của vai trò đó.
  * **User-specific (Override):** Có thể cấp thêm (GRANT) hoặc thu hồi (REVOKE) quyền cụ thể cho từng người dùng, ghi đè lên quyền mặc định của vai trò.
* **Nguồn chân lý (Single Source of Truth):** Database. Frontend sẽ tải quyền từ DB và merge lại với các giá trị mặc định.

---

## 2. Thiết Kế Database (Backend)

Hệ thống sử dụng PostgreSQL (qua Supabase) với sơ đồ quan hệ (Schema) như sau:

### 2.1. Schema Tables

Hệ thống xoay quanh 5 bảng chính trong schema `public`:

1. **`profiles` (hoặc `users` public table):**
    * Liên kết 1-1 với bảng `auth.users` của Supabase.
    * Lưu thông tin bổ sung: `full_name`, `avatar_url`, `role_code` (FK tới bảng roles).
    * `role_code` và liên kết Role đóng vai trò xác định nhóm quyền mặc định.

2. **`roles`:**
    * Định nghĩa các nhóm vai trò.
    * *Columns:* `id` (PK), `code` (Unique - ví dụ: `super_admin`, `hr_staff`), `name`, `description`, `is_active`.

3. **`permissions`:**
    * Danh sách tất cả các hành động/tài nguyên có thể phân quyền trong hệ thống.
    * *Columns:* `id` (PK), `code` (Unique - ví dụ: `candidates.view`), `module` (ví dụ: `candidates`), `description`.
    * *Quy ước đặt mã quyền:* `[module].[sub_module].[action]` (Ví dụ: `candidates.scheduled_emails.add`).

4. **`role_permissions`:**
    * Định nghĩa quyền MẶC ĐỊNH cho từng vai trò.
    * *Columns:* `id`, `role_id` (FK), `permission_id` (FK).

5. **`user_permissions` (Override Layer):**
    * Định nghĩa quyền NGOẠI LỆ cho từng user cụ thể.
    * *Columns:* `id`, `user_id` (FK), `permission_id` (FK), `is_granted` (Boolean: `true`=GRANT, `false`=REVOKE).

### 2.2. RPC Functions (Stored Procedures)

Cần implement Postgres function để tính toán quyền tổng hợp cho user, giúp giảm tải cho client.

* `get_user_permissions_relational(p_user_id UUID)`:
    1. Lấy danh sách quyền từ `role_permissions` dựa trên role của user.
    2. Lấy danh sách override từ `user_permissions`.
    3. Thực hiện merge: `user_permissions` độ ưu tiên cao hơn `role_permissions`.
    4. Trả về JSON object chứa cây phân quyền hoàn chỉnh.

### 2.3. Row Level Security (RLS)

Tất cả các bảng dữ liệu nghiệp vụ (`candidates`, `applications`, v.v.) BẮT BUỘC phải bật RLS.

```sql
-- Ví dụ Policy cho bảng candidates
CREATE POLICY "Users can view candidates if authorized"
ON candidates FOR SELECT
USING (
  (SELECT check_user_permission(auth.uid(), 'candidates.view')) = true
);
```

---

## 3. Thiết Kế Frontend (React)

### 3.1. Authentication Architecture

* **Hook `useAuth`:**
  * Quản lý session Supabase (`loading`, `user`, `profile`, `signOut`, `signIn`).
  * Tự động fetch `profile` từ bảng `users` (hoặc `profiles`) khi đăng nhập thành công để lấy `role_code`.

### 3.2. Authorization Architecture (`usePermissions` Hook)

Đây là "bộ não" xử lý phân quyền tại Frontend (đã có implementation trong `src/hooks/usePermissions.tsx`).

* **Logic tải quyền:**
    1. Gọi RPC `get_user_permissions_relational` để lấy quyền từ DB.
    2. Nếu RPC trả về `null` hoặc lỗi -> Fallback về bộ quyền mặc định Hardcoded (định nghĩa trong file hook).
    3. **Deep Merge Strategy:** Merge kết quả từ DB đè lên Defaults.
        * DB có giá trị (kể cả `false`) -> Dùng giá trị DB.
        * DB không có -> Dùng Defaults.

* **Helper Object `can`:**
    Cung cấp các hàm kiểm tra ngữ nghĩa để dùng trong UI:

    ```typescript
    const { can } = usePermissions();
    if (can.viewCandidates()) { ... }
    if (can.deleteUser(targetUserId)) { ... }
    ```

  * **Smart Bypass:** `super_admin` luôn trả về `true` trừ khi bị set quyền override `false` cụ thể trong DB.

### 3.3. UI Components

1. **Trang Đăng Nhập (`Login Page`):**
    * Form đăng nhập email/password (Supabase Auth).
    * Xử lý Forgot Password.

2. **Protected Route Wrapper (`ProtectedRoute`):**
    * Component bọc các route cần bảo vệ.
    * Nhận props: `requiredPermission` (ví dụ: `candidates.view`).
    * Logic: Nếu `can.check(requiredPermission)` sai -> Redirect về 403 hoặc Login.

3. **Trang Quản Lý Người Dùng (`User Management`):**
    * **Danh sách User (`UsersTable`):** Hiển thị user, role hiện tại, trạng thái.
        * *Action:* Edit Role, Reset Password, Deactivate User.
    * **Dialog Tạo User (`AddUserDialog`):**
        * Gọi API `supabase.auth.admin.createUser` (cần Edge Function hoặc Service Role key ở server side để bypass email verification nếu cần).
        * Tạo record trong bảng `users` (profiles).

4. **Trang Phân Quyền (`Permission Management`):**
    * **Tab Roles:** Quản lý danh sách Role và quyền mặc định (`role_permissions`).
    * **Tab User Overrides:** Chọn User cụ thể -> Hiển thị ma trận quyền -> Tick chọn Grant/Revoke (`user_permissions`).

---

## 4. Quy Trình Tạo Tài Khoản (User Creation Flow)

Để Dev backend/frontend nắm rõ flow:

1. **Admin** vào trang Users -> Bấm "Add User".
2. **Frontend** gọi API Backend (hoặc Supabase Edge Function `create-user`).
3. **Backend (Edge Function):**
    * Validate input.
    * Gọi `supabase.auth.admin.createUser({ email, password, email_confirm: true })`.
    * Insert vào bảng `public.users` (profiles) với `role_code` được chọn.
4. **Backend:** Trả về success.
5. **Database Trigger (Optional):** Có thể dùng Trigger để tự động tạo profile khi có row mới trong `auth.users` nếu không dùng Edge Function.

---

## 5. Checklist Bàn Giao Dev

Dev cần thực hiện các task sau theo thứ tự:

### Setup Backend

- [ ] Chạy Migration script tạo bảng `roles`, `permissions`, `role_permissions`, `user_permissions`.
* [ ] Insert dữ liệu `permissions` khởi tạo (seed data) cho tất cả module hiện có (`candidates`, `assets`, `users`...).
* [ ] Tạo Function RPC `get_user_permissions_relational`.
* [ ] Update RLS Policies cho các bảng dữ liệu để dùng function check quyền.

### Setup Frontend

- [ ] Kiểm tra lại `usePermissions.tsx`, đảm bảo mapping đúng với bảng `permissions` trong DB.
* [ ] Implement UI trang `Permission Management` nếu chưa có.
* [ ] Implement `AddUserDialog` kết nối với API tạo user.
