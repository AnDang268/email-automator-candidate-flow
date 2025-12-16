# 📋 Hướng Dẫn Sử Dụng Hệ Thống Phân Quyền

## 🔍 Vấn Đề Đã Được Sửa

### Vấn đề ban đầu:
1. **Sidebar vẫn hiển thị full menu** ngay cả khi đã bỏ tick permissions
2. **Smart bypass không hoạt động đúng** - so sánh giá trị permissions thay vì kiểm tra sự tồn tại của records

### Nguyên nhân:
1. Sidebar có hardcoded `super_admin` bypass (đã xóa)
2. Smart bypass logic kiểm tra sai - so sánh giá trị thay vì kiểm tra database records
3. Permissions được lưu ở 2 nơi:
   - **JSONB** trong `roles.permissions` (UI dùng để hiển thị)
   - **Relational** trong `role_permissions` (App đọc để check quyền)

### Giải pháp đã áp dụng:
1. ✅ Xóa hardcoded bypass trong `OperaStyleSidebar`
2. ✅ Sửa smart bypass logic trong `usePermissions`:
   - Trước: So sánh giá trị permissions với defaults
   - Sau: Kiểm tra có records nào trong `role_permissions` không
3. ✅ Cập nhật `useWikiPermissions` với logic tương tự

## 🎯 Cách Hệ Thống Hoạt Động

### Smart Bypass System:

```
IF role = super_admin AND no explicit permissions in DB:
    → Full access (backward compatible)
ELSE IF role = super_admin AND has explicit permissions:
    → Apply those customized permissions
ELSE:
    → Apply role's default permissions
```

### Kiểm tra trong code:

```typescript
// Check if role has ANY explicit permissions
const { data: rolePermCount } = await supabase
  .from("role_permissions")
  .select("id", { count: 'exact', head: true })
  .eq("role_id", roleData.id);

hasExplicitPermissions = (rolePermCount !== null);
```

## 🛠️ Cách Sử Dụng Permission Management UI

### 1. Truy cập trang Phân Quyền
- Đăng nhập với tài khoản super_admin
- Vào **Quản trị → Người dùng → Tab "Phân quyền"**

### 2. Chỉnh sửa quyền cho Role

#### Cách 1: Chỉnh sửa role hiện có
1. Click nút **"Sửa"** bên cạnh role muốn chỉnh sửa
2. Dialog mở ra với danh sách đầy đủ permissions
3. **Tick/Untick** các quyền muốn cấp/thu hồi
4. Click **"Lưu"**

#### Cách 2: Tạo role mới
1. Click **"Thêm Role Mới"**
2. Nhập thông tin role
3. Chọn permissions
4. Click **"Lưu"**

### 3. Kiểm tra kết quả
1. Sau khi lưu, **refresh trang** (F5)
2. Kiểm tra sidebar - các menu items nên được filter theo permissions đã set
3. Nếu không thấy thay đổi:
   - Mở Console (F12)
   - Tìm dòng log: `"📝 Using CUSTOM permissions"`
   - Nếu thấy `"Using DEFAULT permissions"` → Trigger chưa sync

## 🔧 Troubleshooting

### Case 1: Sau khi untick permission, sidebar vẫn hiển thị menu

**Nguyên nhân:** Trigger sync chưa chạy hoặc cache chưa clear

**Giải pháp:**
1. Kiểm tra console log xem có `"Using CUSTOM permissions"` không
2. Chạy query kiểm tra trong Supabase SQL Editor:

```sql
-- Check if permissions synced to relational table
SELECT
    r.code as role_code,
    COUNT(*) as permission_count
FROM roles r
LEFT JOIN role_permissions rp ON r.id = rp.role_id
WHERE r.code = 'super_admin'
GROUP BY r.code;
```

3. Nếu `permission_count = 0`, chạy query này để force sync:

```sql
-- Manually trigger sync
SELECT update_role_permissions_from_jsonb(
    'super_admin',  -- role code
    (SELECT permissions FROM roles WHERE code = 'super_admin')
);
```

4. Refresh lại trang (Ctrl+Shift+R để hard refresh)

### Case 2: Super admin không thấy menu nào cả

**Nguyên nhân:** Có permissions trong DB nhưng tất cả đều bị set `granted = false`

**Giải pháp:**
```sql
-- Reset super_admin permissions to default
DELETE FROM role_permissions WHERE role_id = (
    SELECT id FROM roles WHERE code = 'super_admin'
);

-- Force refresh permissions
TRUNCATE TABLE role_permissions CASCADE;
SELECT sync_role_permissions_from_jsonb();
```

### Case 3: Permissions không lưu sau khi click "Lưu"

**Nguyên nhân:** RPC function hoặc trigger không hoạt động

**Giải pháp:**
1. Chạy file diagnostic: `debug_permissions.sql`
2. Kiểm tra trigger:

```sql
-- Check if trigger exists
SELECT * FROM pg_trigger WHERE tgname = 'sync_permissions_trigger';

-- If not exists, recreate it (check migration files)
```

## 📊 Diagnostic Tools

### File đã tạo: `debug_permissions.sql`

Chạy file này trong Supabase SQL Editor để kiểm tra:
- Permissions trong JSONB format
- Permissions trong relational format
- Số lượng permissions theo module
- Trạng thái trigger

## 🎓 Best Practices

### 1. Khi tạo/sửa permissions:
- ✅ Test ngay sau khi save
- ✅ Check console log
- ✅ Refresh trang để clear cache

### 2. Khi gặp lỗi:
- ✅ Chạy diagnostic queries first
- ✅ Check trigger status
- ✅ Verify sync between JSONB and relational

### 3. Backup trước khi sửa:
```sql
-- Backup current permissions
CREATE TABLE roles_permissions_backup AS
SELECT * FROM roles;

CREATE TABLE role_permissions_backup AS
SELECT * FROM role_permissions;
```

## 📝 Technical Details

### Files đã sửa:
1. `src/components/OperaStyleSidebar.tsx` - Removed hardcoded bypass
2. `src/hooks/usePermissions.tsx` - Fixed smart bypass detection
3. `src/hooks/useWikiPermissions.ts` - Fixed wiki permission bypass

### Database Tables:
- `roles` - Stores role info + JSONB permissions (for UI)
- `role_permissions` - Stores granular permissions (for app)
- `permissions` - Permission definitions
- `user_permissions` - User-specific overrides

### Functions:
- `get_user_permissions_relational()` - Get user permissions from relational tables
- `update_role_permissions_from_jsonb()` - Sync JSONB to relational
- `sync_permissions_on_role_update()` - Trigger function for auto-sync

## 🔗 References

- Permission System Analysis: `PERMISSION_SYSTEM_ANALYSIS.md`
- Sidebar Guide: `SIDEBAR_PERMISSION_GUIDE.md`
- Granular Permissions: `GRANULAR_PERMISSIONS_USAGE.md`
