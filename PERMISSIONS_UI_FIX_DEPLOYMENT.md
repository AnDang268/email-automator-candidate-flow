# 🔧 Permissions & UI Mismatch Fix - Deployment Guide

## ✅ Đã Hoàn Thành

Migration **`20251217010000_fix_permissions_ui_mismatch.sql`** đã được tạo và commit.

**Commit:** `f62c9b5 - feat: Comprehensive fix for permissions & UI mismatch`

---

## 📋 Vấn Đề Đã Fix

### 1. ❌ Migrations & System Debug vẫn hiển thị trong UI phân quyền
**Nguyên nhân:** Migration xóa chưa được chạy trên production database

**Giải pháp:**
- Migration mới sẽ DELETE hoàn toàn từ `permissions`, `role_permissions`, `user_permissions`
- UI phân quyền sẽ KHÔNG còn hiển thị 2 modules này

### 2. ❌ Mất page Nhân viên trong sidebar
**Nguyên nhân:** Module `employees` không có `menu_url` trong metadata

**Giải pháp:**
- Thêm Employees module vào sidebar, group **Quản trị**
- Menu URL: `/employees`
- Icon: Users
- Full CRUD permissions: view, add, edit, delete

### 3. ❌ Mất chức năng Import & Tạo ứng viên
**Nguyên nhân:** Permissions `candidates.import` và `candidates.add` không rõ ràng

**Giải pháp:**
- Đảm bảo permissions `candidates_add` và `candidates_import` tồn tại
- Đây là **BUTTONS** trong danh sách, không phải menu items
- Frontend sẽ check permission để show/hide buttons

---

## 🏗️ Kiến Trúc Phân Quyền Mới

```
┌─────────────────────────────────────────────────────────────┐
│ LEVEL 0: MODULE (has menu_url)                              │
│ → Hiển thị trong SIDEBAR                                     │
└─────────────────────────────────────────────────────────────┘
    │
    ├── LEVEL 1: CRUD ACTIONS (view, add, edit, delete, import)
    │   → Hiển thị dưới dạng BUTTONS trong list page
    │
    └── LEVEL 1: SUB-PAGES (optional)
        → Hiển thị dưới dạng TABS
        │
        └── LEVEL 2: SUB-PAGE ACTIONS
            → Buttons trong sub-page
```

### Ví dụ: Candidates Module

```
candidates (level 0)
├── metadata.menu_url = "/candidates"  → Sidebar menu item
├── metadata.menu_icon = "Users"
└── metadata.menu_group = "Ứng viên"

Permissions:
├── candidates_view (level 1)      → Permission to view list
├── candidates_add (level 1)       → Button "Thêm ứng viên"
├── candidates_import (level 1)    → Button "Import"
├── candidates_edit (level 1)      → Button "Sửa" in each row
├── candidates_delete (level 1)    → Button "Xóa" in each row
└── candidates_scheduled_emails (level 1) → Tab "Email đã lên lịch"
    ├── view (level 2)
    ├── edit (level 2)
    └── delete (level 2)
```

### Ví dụ: Employees Module

```
employees (level 0)
├── metadata.menu_url = "/employees"   → Sidebar menu item
├── metadata.menu_icon = "Users"
└── metadata.menu_group = "Quản trị"

Permissions:
├── employees_view (level 1)       → Permission to view list
├── employees_add (level 1)        → Button "Thêm nhân viên"
├── employees_edit (level 1)       → Button "Sửa"
└── employees_delete (level 1)     → Button "Xóa"
```

---

## 🚀 Hướng Dẫn Deploy Migration Lên Production

### Bước 1: Kết nối Supabase CLI với project

```bash
# Login to Supabase
npx supabase login

# Link to your production project
npx supabase link --project-ref <YOUR_PROJECT_REF>
```

### Bước 2: Push migration lên production

```bash
# Push all pending migrations
npx supabase db push

# Hoặc run migration cụ thể
npx supabase migration up --db-url "postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres"
```

### Bước 3: Verify migration đã chạy thành công

```sql
-- Kiểm tra Migrations & System Debug đã bị xóa
SELECT COUNT(*) as should_be_zero
FROM permissions
WHERE module IN ('migrations', 'system_debug');
-- Expected: 0

-- Kiểm tra Employees module có menu_url
SELECT code, metadata->>'menu_url' as menu_url, metadata->>'menu_group' as menu_group
FROM permissions
WHERE code = 'employees' AND level = 0;
-- Expected: /employees | Quản trị

-- Kiểm tra Candidates actions
SELECT code, name, level
FROM permissions
WHERE code IN ('candidates_add', 'candidates_import')
ORDER BY code;
-- Expected: 2 rows
```

---

## 💻 Hướng Dẫn Frontend Check Permissions

### 1. Check permission cho Menu Items (Sidebar)

Sidebar menu tự động load từ RPC `get_user_sidebar_menu()` - đã filter theo permissions.

**Không cần check thủ công**, RPC chỉ trả về modules user có quyền.

### 2. Check permission cho Buttons (Actions)

```typescript
import { usePermissions } from '@/hooks/usePermissions';

function CandidatesList() {
  const { hasPermission } = usePermissions();

  return (
    <div>
      {/* Button Thêm ứng viên */}
      {hasPermission('candidates', 'add') && (
        <Button onClick={handleAddCandidate}>
          Thêm ứng viên
        </Button>
      )}

      {/* Button Import */}
      {hasPermission('candidates', 'import') && (
        <Button onClick={handleImport}>
          Import
        </Button>
      )}

      {/* Danh sách */}
      {candidates.map(candidate => (
        <div key={candidate.id}>
          {candidate.name}

          {/* Button Sửa */}
          {hasPermission('candidates', 'edit') && (
            <Button onClick={() => handleEdit(candidate)}>Sửa</Button>
          )}

          {/* Button Xóa */}
          {hasPermission('candidates', 'delete') && (
            <Button onClick={() => handleDelete(candidate)}>Xóa</Button>
          )}
        </div>
      ))}
    </div>
  );
}
```

### 3. Check permission cho Pages (Routes)

```typescript
// App.tsx
<Route
  path="/employees"
  element={
    <ProtectedRoute requirePermission={{ resource: 'employees', action: 'view' }}>
      <AppLayout>
        <EmployeesPage />
      </AppLayout>
    </ProtectedRoute>
  }
/>
```

---

## 🧪 Testing Checklist

Sau khi deploy migration, kiểm tra:

### ✅ Sidebar Menu
- [ ] Employees xuất hiện trong group **Quản trị**
- [ ] Migrations **KHÔNG** xuất hiện
- [ ] System Debug **KHÔNG** xuất hiện
- [ ] Các menu khác vẫn hiển thị bình thường

### ✅ Màn hình Phân Quyền
- [ ] Employees xuất hiện với 4 actions (Xem, Thêm, Sửa, Xóa)
- [ ] Migrations **KHÔNG** xuất hiện
- [ ] System Debug **KHÔNG** xuất hiện
- [ ] Candidates có đầy đủ: Xem, Thêm, Sửa, Xóa, Import

### ✅ Candidates Page
- [ ] Button "Thêm ứng viên" hiển thị (nếu có permission candidates_add)
- [ ] Button "Import" hiển thị (nếu có permission candidates_import)
- [ ] Button "Sửa" hiển thị ở mỗi row (nếu có permission candidates_edit)
- [ ] Button "Xóa" hiển thị ở mỗi row (nếu có permission candidates_delete)

### ✅ Employees Page
- [ ] Trang /employees load thành công
- [ ] Button "Thêm nhân viên" hiển thị (nếu có permission)
- [ ] CRUD actions hoạt động đúng

---

## 🔍 Troubleshooting

### Vấn đề: Migration chạy nhưng UI vẫn hiển thị Migrations/System Debug

**Nguyên nhân:** Browser cache hoặc RPC cache

**Giải pháp:**
```bash
# 1. Clear browser cache (Ctrl + Shift + Delete)
# 2. Hard refresh (Ctrl + F5)
# 3. Logout và login lại
```

### Vấn đề: Employees không hiển thị trong sidebar

**Kiểm tra:**
```sql
-- Check metadata có menu_url không
SELECT code, metadata
FROM permissions
WHERE code = 'employees';

-- Check user có permission employees không
SELECT * FROM get_user_sidebar_menu();
```

**Giải pháp:** Đảm bảo user/role có permission `employees_view` hoặc bất kỳ permission nào của module employees.

### Vấn đề: Button Import/Thêm không hiển thị

**Kiểm tra:**
```sql
-- Check permissions exist
SELECT code, name FROM permissions
WHERE code IN ('candidates_add', 'candidates_import');

-- Check user has permission
SELECT p.code, rp.granted
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
JOIN profiles prof ON prof.role_code = r.code
WHERE prof.id = '<USER_ID>'
AND p.code IN ('candidates_add', 'candidates_import');
```

**Giải pháp:** Grant permission cho role/user trong màn hình phân quyền.

---

## 📊 Permission Matrix Example

| Module | Action | Permission Code | UI Location | Level |
|--------|--------|----------------|-------------|-------|
| Candidates | View list | `candidates_view` | Access to page | 1 |
| Candidates | Add | `candidates_add` | Button "Thêm" | 1 |
| Candidates | Import | `candidates_import` | Button "Import" | 1 |
| Candidates | Edit | `candidates_edit` | Button "Sửa" in row | 1 |
| Candidates | Delete | `candidates_delete` | Button "Xóa" in row | 1 |
| Employees | View list | `employees_view` | Access to page | 1 |
| Employees | Add | `employees_add` | Button "Thêm" | 1 |
| Employees | Edit | `employees_edit` | Button "Sửa" in row | 1 |
| Employees | Delete | `employees_delete` | Button "Xóa" in row | 1 |

---

## 📝 Next Steps

Sau khi deploy migration này:

1. ✅ **Verify production database** - Chạy các query kiểm tra ở trên
2. ✅ **Test UI** - Login và kiểm tra sidebar, permissions screen
3. ✅ **Grant permissions** - Phân quyền Employees cho các roles cần thiết
4. ✅ **Update frontend** - Thêm permission checks cho buttons (nếu chưa có)

---

## 🎯 Summary

**Migration này đã fix:**
- ✅ XÓA hoàn toàn Migrations & System Debug khỏi hệ thống
- ✅ THÊM Employees module vào sidebar (Quản trị)
- ✅ ĐẢM BẢO Candidates có đầy đủ action permissions
- ✅ LÀM SẠCH orphaned và legacy permissions

**Kiến trúc mới:**
- Level 0 = Module → Sidebar menu
- Level 1 = Actions/Sub-pages → Buttons/Tabs
- Level 2 = Sub-page actions → Buttons trong tabs

**Nguyên tắc UI:**
- Sidebar menu: Load từ RPC (auto-filtered)
- Buttons: Check permission với `hasPermission(module, action)`
- Pages: Protected với `<ProtectedRoute requirePermission={...}>`
