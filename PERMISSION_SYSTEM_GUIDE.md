# 🔐 HỆ THỐNG PHÂN QUYỀN - HƯỚNG DẪN SỬ DỤNG

## 📋 MỤC LỤC
1. [Tổng quan hệ thống](#tổng-quan-hệ-thống)
2. [Cấu trúc database](#cấu-trúc-database)
3. [Phân quyền theo Role](#phân-quyền-theo-role)
4. [Phân quyền cá nhân (User Permissions)](#phân-quyền-cá-nhân-user-permissions)
5. [Multiple Roles per User](#multiple-roles-per-user)
6. [Hướng dẫn sử dụng UI](#hướng-dẫn-sử-dụng-ui)
7. [RPC Functions](#rpc-functions)

---

## 🎯 TỔNG QUAN HỆ THỐNG

Hệ thống phân quyền có **3 cấp độ**:

### 1. **Role Permissions** (Quyền theo vai trò)
- Mỗi user có 1 role chính (role_code trong profiles)
- Role định nghĩa tập quyền cơ bản
- VD: `super_admin`, `hr_admin`, `hr_staff`, `user`

### 2. **User Permissions** (Quyền cá nhân - OVERRIDE)
- Grant/revoke quyền cho từng user cụ thể
- **Ưu tiên cao hơn** role permissions
- Có thể đặt thời hạn (expiry)
- Có thể ghi lý do (reason)

### 3. **User Roles** (Multiple Roles - Optional)
- 1 user có thể có nhiều roles
- Hiện tại ít dùng, cân nhắc xóa

---

## 🗄️ CẤU TRÚC DATABASE

### **Bảng quan trọng:**

```sql
-- 1. profiles: Thông tin user
profiles (
  id UUID PRIMARY KEY,
  email TEXT,
  role_code TEXT,  -- Role chính của user
  is_active BOOLEAN
)

-- 2. roles: Định nghĩa roles
roles (
  id UUID PRIMARY KEY,
  code TEXT UNIQUE,  -- 'super_admin', 'hr_admin', etc.
  name TEXT,
  permissions JSONB,  -- DEPRECATED - dùng relational
  is_active BOOLEAN
)

-- 3. permissions: Định nghĩa các quyền chi tiết
permissions (
  id UUID PRIMARY KEY,
  code TEXT UNIQUE,  -- 'email_automation_scheduled_view'
  name TEXT,
  path TEXT,  -- 'email_automation.scheduled.view'
  module TEXT,  -- 'email', 'hr', 'vote_show'
  level INTEGER,  -- 0=module, 1=page, 2=tab, 3=action
  parent_id UUID,  -- Hierarchical structure
  is_active BOOLEAN
)

-- 4. role_permissions: Role → Permissions mapping
role_permissions (
  id UUID PRIMARY KEY,
  role_id UUID REFERENCES roles(id),
  permission_id UUID REFERENCES permissions(id),
  granted BOOLEAN,  -- true=grant, false=deny
  UNIQUE(role_id, permission_id)
)

-- 5. user_permissions: User-specific permission overrides
user_permissions (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  permission_id UUID REFERENCES permissions(id),
  granted BOOLEAN,  -- true=grant, false=revoke
  granted_by UUID,  -- Ai cấp quyền
  granted_at TIMESTAMP,
  reason TEXT,  -- Lý do
  expires_at TIMESTAMP,  -- Thời hạn (NULL = vĩnh viễn)
  UNIQUE(user_id, permission_id)
)
```

---

## 👥 PHÂN QUYỀN THEO ROLE

### **Cách hoạt động:**
1. Admin tạo/chỉnh sửa roles trong **Permission Management**
2. Mỗi role có tập permissions (stored in `role_permissions` table)
3. User được gán role → tự động có tất cả quyền của role đó

### **UI: PermissionManagement.tsx**
- Tab "Roles & Permissions"
- Chọn role → Click "Chỉnh sửa quyền"
- Toggle các permission cần thiết
- Lưu → Auto sync vào database

### **Flow:**
```
User → profiles.role_code → roles → role_permissions → permissions
```

---

## 🔑 PHÂN QUYỀN CÁ NHÂN (USER PERMISSIONS)

### **Khi nào sử dụng?**
- User cần quyền đặc biệt **ngoài** role của họ
- VD: HR Staff bình thường không có quyền `email_automation.worker.edit`, nhưng 1 người cần được cấp tạm thời

### **Ưu điểm:**
- ✅ Không cần tạo role mới
- ✅ Có thể đặt thời hạn (expiry)
- ✅ Audit trail đầy đủ (ai cấp, khi nào, lý do)
- ✅ Override cả grant và revoke

### **UI: UserManagement.tsx**
1. Vào **User Management**
2. Nhấn icon <UserCog> (Quyền cá nhân) bên cạnh user
3. Dialog hiện ra với 2 tabs:
   - **Quyền hiện tại**: Danh sách overrides đang có
   - **Thêm quyền mới**: Grant/revoke permissions

### **Cách sử dụng:**

#### **Cấp quyền mới:**
1. Tab "Thêm quyền mới"
2. Tìm kiếm permission (theo tên hoặc code)
3. Lọc theo module nếu cần
4. Chọn permission
5. Chọn "✓ Cấp quyền" hoặc "✗ Thu hồi quyền"
6. (Optional) Ghi lý do
7. (Optional) Đặt thời hạn (số ngày)
8. Click "Cấp quyền"

#### **Xóa quyền cá nhân:**
1. Tab "Quyền hiện tại"
2. Nhấn icon <Trash> bên cạnh permission
3. Xác nhận xóa

### **Flow:**
```
User permissions → Merged with role permissions → Final permissions
Priority: User override > Role permissions
```

---

## 👤 MULTIPLE ROLES PER USER (Optional)

### **Tables:**
- `user_roles`: User → Role mapping (nhiều-nhiều)
- `role_groups`: Nhóm các roles

### **Trạng thái:**
⚠️ Hiện tại **ÍT DÙNG** - Cân nhắc xóa nếu không cần

### **Nếu cần sử dụng:**
- Vào **Integrated User Management** → Tab "Phân quyền nâng cao"
- Component: `EnhancedPermissionManagement.tsx`

---

## 🖥️ HƯỚNG DẪN SỬ DỤNG UI

### **1. Quản lý Roles (PermissionManagement.tsx)**
```
Sidebar → Permission Management
  ├── Tab "Người dùng": Gán role cho user
  └── Tab "Roles & Permissions": Chỉnh sửa permissions của role
```

**Tính năng:**
- ✅ Xem danh sách users và roles
- ✅ Chỉnh sửa permissions cho từng role
- ✅ Tạo role mới
- ✅ Auto-sync JSONB ↔ Relational

### **2. Quản lý User Permissions (UserManagement.tsx)**
```
Sidebar → User Management
  └── Icon <UserCog> bên cạnh mỗi user
```

**Tính năng:**
- ✅ Grant/revoke quyền cá nhân
- ✅ Xem lịch sử cấp quyền
- ✅ Đặt thời hạn
- ✅ Ghi lý do
- ✅ Auto-refresh khi thay đổi

### **3. Integrated User Management (Optional)**
```
Sidebar → Integrated User Management
  ├── Tab "Danh sách người dùng"
  ├── Tab "Phân quyền nâng cao": Role groups, multiple roles
  └── Tab "Cài đặt roles"
```

---

## 🔧 RPC FUNCTIONS

### **1. get_user_permissions_relational(user_id)**
Lấy tất cả permissions của user (role + overrides)

```typescript
const { data } = await supabase.rpc('get_user_permissions_relational', {
  p_user_id: userId
});
// Returns: JSONB nested structure
// { email_automation: { scheduled: { view: true, add: true } } }
```

### **2. grant_user_permission()**
Cấp/thu hồi quyền cho user

```typescript
const { data } = await supabase.rpc('grant_user_permission', {
  p_user_id: userId,
  p_permission_code: 'email_automation_scheduled_view',
  p_granted: true,  // true=grant, false=revoke
  p_reason: 'Temporary access for project X',
  p_expires_at: '2025-12-31T00:00:00Z'  // NULL = vĩnh viễn
});
```

### **3. get_user_permission_overrides(user_id)**
Lấy danh sách overrides của user

```typescript
const { data } = await supabase.rpc('get_user_permission_overrides', {
  p_user_id: userId
});
// Returns: Array of overrides with metadata
```

### **4. remove_user_permission_override()**
Xóa override, fallback về role permissions

```typescript
const { data } = await supabase.rpc('remove_user_permission_override', {
  p_user_id: userId,
  p_permission_code: 'email_automation_scheduled_view'
});
```

### **5. bulk_grant_user_permissions()**
Cấp nhiều quyền cùng lúc

```typescript
const { data } = await supabase.rpc('bulk_grant_user_permissions', {
  p_user_id: userId,
  p_permission_codes: [
    'email_automation_scheduled_view',
    'email_automation_scheduled_add',
    'email_automation_worker_view'
  ],
  p_granted: true,
  p_reason: 'Bulk grant for new team member'
});
```

---

## 📊 LUỒNG DỮ LIỆU

### **Khi user login:**
```
1. useAuth() → Lấy profile.role_code
2. usePermissions() → Call get_user_permissions_relational()
3. RPC function:
   a. Lấy role permissions từ role_permissions
   b. Lấy user overrides từ user_permissions
   c. Merge (priority: user > role)
   d. Return nested JSONB
4. UI: Sử dụng can.check('email_automation.scheduled.view')
```

### **Khi grant permission:**
```
1. Admin click "Cấp quyền" trong UserPermissionOverrideDialog
2. Call grant_user_permission() RPC
3. Insert/Update user_permissions table
4. Callback onPermissionsChanged()
5. Re-fetch user permissions
6. UI auto-refresh
```

---

## ✅ CHECKLIST TRIỂN KHAI

### **Database:**
- [x] Bảng `permissions` với hierarchical structure
- [x] Bảng `role_permissions` (role → permission mapping)
- [x] Bảng `user_permissions` (user overrides)
- [x] RPC functions đầy đủ
- [x] Indexes để tối ưu performance

### **UI Components:**
- [x] `UserPermissionOverrideDialog` - Quản lý quyền cá nhân
- [x] `UserManagement` - Button <UserCog>
- [x] `PermissionManagement` - Quản lý role permissions
- [x] Auto-refresh sau khi thay đổi

### **Hooks:**
- [x] `usePermissions` - Get permissions from relational
- [x] `fetchUserPermissions` - Refresh permissions
- [x] Deep merge role + user permissions

---

## 🚀 HƯỚNG DẪN SỬ DỤNG THỰC TẾ

### **Scenario 1: Cấp quyền tạm thời cho 1 user**

**Tình huống:** User `john@company.com` (HR Staff) cần quyền chỉnh sửa Email Worker Settings trong 7 ngày.

**Cách làm:**
1. Vào **User Management**
2. Tìm user `john@company.com`
3. Nhấn icon <UserCog> (Quyền cá nhân)
4. Tab "Thêm quyền mới"
5. Tìm permission: `email_automation_worker_edit`
6. Chọn "✓ Cấp quyền"
7. Lý do: "Dự án X - cần cấu hình worker"
8. Thời hạn: `7` (ngày)
9. Lưu

**Kết quả:**
- User có quyền trong 7 ngày
- Sau 7 ngày tự động hết hạn
- Audit trail đầy đủ

---

### **Scenario 2: Thu hồi quyền của 1 user (deny)**

**Tình huống:** User `jane@company.com` (HR Admin) bị tạm khóa quyền xóa candidates.

**Cách làm:**
1. Vào **User Management**
2. Tìm user `jane@company.com`
3. Nhấn icon <UserCog>
4. Tab "Thêm quyền mới"
5. Tìm permission: `candidates_delete`
6. Chọn "✗ Thu hồi quyền"
7. Lý do: "Investigation period"
8. Thời hạn: `30` (ngày)
9. Lưu

**Kết quả:**
- User KHÔNG có quyền delete candidates (dù role có)
- Override ưu tiên cao hơn role permission
- Tự động restore sau 30 ngày

---

### **Scenario 3: Xem quyền hiện tại của user**

**Cách làm:**
1. Vào **User Management**
2. Nhấn icon <UserCog> bên cạnh user
3. Tab "Quyền hiện tại"
4. Xem danh sách:
   - Permission name
   - Trạng thái (Được cấp / Bị thu hồi)
   - Người cấp
   - Ngày cấp
   - Hết hạn
   - Lý do

---

## 🔍 TROUBLESHOOTING

### **Vấn đề: UI không hiển thị quyền sau khi add**

**Nguyên nhân:** Permissions chưa được refresh

**Giải pháp:**
- Component đã có `onPermissionsChanged` callback
- Tự động gọi `fetchUserPermissions()`
- Reload trang nếu vẫn không thấy

---

### **Vấn đề: RPC function không tìm thấy**

**Nguyên nhân:** Migration chưa chạy

**Giải pháp:**
```bash
# Kiểm tra migrations
ls supabase/migrations/*user_permission*

# Chạy migrations
npx supabase db push
```

---

### **Vấn đề: Permission không apply**

**Nguyên nhân:** User permission đã hết hạn hoặc bị deny

**Kiểm tra:**
```sql
SELECT * FROM user_permissions
WHERE user_id = 'user-uuid-here'
AND permission_id IN (
  SELECT id FROM permissions WHERE code = 'permission-code-here'
);
```

---

## 📚 TÀI LIỆU THAM KHẢO

### **Files quan trọng:**
- `src/components/UserPermissionOverrideDialog.tsx` - UI component
- `src/pages/UserManagement.tsx` - Integration
- `src/hooks/usePermissions.tsx` - Permission logic
- `supabase/migrations/20251124110000_user_permission_rpc_functions.sql` - RPC functions
- `supabase/migrations/20251124100000_create_user_permissions_table.sql` - Table schema
- `supabase/migrations/20251123000002_enhance_relational_permissions.sql` - Granular permissions

### **RPC Functions:**
- `get_user_permissions_relational(user_id)` - Get merged permissions
- `grant_user_permission(...)` - Grant/revoke
- `get_user_permission_overrides(user_id)` - List overrides
- `remove_user_permission_override(...)` - Remove override
- `bulk_grant_user_permissions(...)` - Bulk operations

---

## 🎓 KẾT LUẬN

Hệ thống phân quyền hiện tại hỗ trợ:
✅ **Role-based permissions** (quyền theo vai trò)
✅ **User-level permissions** (quyền cá nhân với override)
✅ **Temporary permissions** (quyền tạm thời có hạn)
✅ **Audit trail** (lịch sử đầy đủ)
✅ **Auto-refresh UI** (tự động cập nhật)

**Ưu tiên sử dụng:**
1. Mặc định: Dùng **role permissions**
2. Trường hợp đặc biệt: Dùng **user permissions** (temporary hoặc deny)
3. Tránh: Multiple roles (cân nhắc xóa)

---

**Last updated:** 2025-11-25
**Version:** 1.0
**Author:** Claude Code
