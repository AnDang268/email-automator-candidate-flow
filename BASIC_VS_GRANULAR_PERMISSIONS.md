# 📖 Hướng dẫn Phân biệt "Phân quyền cơ bản" vs "Phân quyền chi tiết"

## 🎯 Tổng quan

Hệ thống phân quyền có **2 loại cấu trúc**:

### 1️⃣ **Phân quyền cơ bản** (Basic Permissions)
- **Cấu trúc:** 2 levels - `module.action`
- **Actions:** view, add, edit, delete (4 actions cơ bản)
- **Ví dụ:** `users.view`, `users.add`, `users.edit`, `users.delete`
- **Hiển thị:** Bảng checkboxes đơn giản (4 cột: Xem, Thêm, Sửa, Xóa)

### 2️⃣ **Phân quyền chi tiết** (Granular Permissions)  
- **Cấu trúc:** 3-4 levels - `module.page.action` hoặc `module.page.tab.action`
- **Pages:** Các trang con trong module (admin, public, detail, notifications...)
- **Tabs:** Các tab trong trang (acts, judges, settings, categories...)
- **Actions:** Đa dạng (create, publish, acknowledge, filter, invite, reorder...)
- **Ví dụ:** 
  - `company_wiki.admin.create` (3-level)
  - `vote_show.admin.acts.reorder` (4-level with tabs)
- **Hiển thị:** UI phức tạp với pages, tabs, và actions chi tiết

---

## 📊 Modules hiện tại trong hệ thống

Theo kết quả từ `verify_permission_system_works.sql`:
- **Total Permissions:** 261
- **Granular Permissions (3+ levels):** 55
- **Basic Permissions (2 levels):** 206

### ✅ **8 Modules có Phân quyền chi tiết** (Granular)

| Module | Pages | Total Permissions | Tabs Support |
|--------|-------|-------------------|--------------|
| **company_wiki** | 4 pages | 17 | ❌ No tabs |
| **vote_show** | 4 pages | 23 | ✅ admin có 4 tabs |
| **candidates** | 1 page | 4 | ❌ No tabs |
| **email_automation** | 2 pages | 6 | ❌ No tabs |
| **email_templates** | 2 pages | 2 | ❌ No tabs |
| **evaluation** | 1 page | 1 | ❌ No tabs |
| **contracts** | 1 page | 1 | ❌ No tabs |
| **reports** | 1 page | 1 | ❌ No tabs |

**Tổng:** 55 granular permissions

### 📋 **14 Modules có Phân quyền cơ bản** (Basic)

```
users, talent_pool, applications, positions, 
interviewers, email_logs, system, basic_assets,
user_resources, ai_config, ocr_config, import_export,
notifications, wiki_analytics
```

**Mỗi module:** Thường có 4 permissions (view, add, edit, delete)  
**Tổng:** ~206 basic permissions

---

## 🔍 Tại sao "Người dùng" (users) không có pages?

### ✅ **Câu trả lời:** Users chỉ có Phân quyền cơ bản

**Chạy script này để verify:**
```sql
-- Copy và paste vào Supabase Dashboard
\i debug_users_module_missing_pages.sql
```

**Expected result:**
```
path        | level | depth | type
------------|-------|-------|---------------------
users       | 0     | 1     | Module
users.view  | 1     | 2     | Page or Basic Action
users.add   | 1     | 2     | Page or Basic Action
users.edit  | 1     | 2     | Page or Basic Action
users.delete| 1     | 2     | Page or Basic Action
```

→ **Chỉ có 2-level structure** (module.action)  
→ **KHÔNG có pages** (users.profile.edit, users.permissions.manage, etc.)  
→ **ĐÚNG:** Hiển thị ở "Phân quyền cơ bản" với 4 checkboxes

---

## 💡 Khi nào cần thêm Phân quyền chi tiết?

### Trường hợp cần **Granular Permissions:**

1. **Module có nhiều trang con phức tạp**
   - Ví dụ: Wiki có public view, admin panel, detail view, notifications
   
2. **Cần phân quyền actions khác nhau per page**
   - Ví dụ: Cho phép view public wiki nhưng chặn create posts
   
3. **Module có tabs trong trang**
   - Ví dụ: Vote Show admin có tabs: Acts, Judges, Settings, Categories

4. **Actions đặc biệt không phải CRUD**
   - Ví dụ: publish, acknowledge, invite, export, reorder

### Trường hợp chỉ cần **Basic Permissions:**

1. **Module đơn giản, chỉ có CRUD operations**
   - Ví dụ: Users, Email Logs, Talent Pool
   
2. **Không có trang con phức tạp**
   
3. **Không cần phân quyền chi tiết per action**

---

## 🛠️ Cách thêm Pages cho module "Người dùng"

**Nếu cần** thêm granular permissions cho users (ví dụ: users.profile, users.permissions):

### Bước 1: Thêm permissions vào database

```sql
-- Thêm pages cho users module
INSERT INTO permissions (code, name, path, level, module, is_active, metadata) VALUES
-- Page: Profile Management
('users_profile_view', 'View User Profile', 'users.profile.view', 2, 'users', true, 
 '{"ui_label": "Xem hồ sơ", "ui_order": 1}'::jsonb),
('users_profile_edit', 'Edit User Profile', 'users.profile.edit', 2, 'users', true, 
 '{"ui_label": "Sửa hồ sơ", "ui_order": 2}'::jsonb),

-- Page: Permission Management
('users_permissions_view', 'View User Permissions', 'users.permissions.view', 2, 'users', true, 
 '{"ui_label": "Xem quyền", "ui_order": 1}'::jsonb),
('users_permissions_edit', 'Edit User Permissions', 'users.permissions.edit', 2, 'users', true, 
 '{"ui_label": "Sửa quyền", "ui_order": 2}'::jsonb)
ON CONFLICT (path) DO NOTHING;
```

### Bước 2: Remove 'users' khỏi BASIC_MODULES

**File:** `src/components/EnhancedPermissionManagement.tsx`

```typescript
const BASIC_MODULES = [
  // 'users',  // ← XÓA DÒNG NÀY
  'talent_pool', 'applications', 'positions', 
  'interviewers', 'email_logs', 'system', 'basic_assets',
  'user_resources', 'ai_config', 'ocr_config', 'import_export',
  'notifications', 'wiki_analytics'
];
```

### Bước 3: RPC tự động detect

RPC `get_permission_structure()` sẽ tự động:
- Detect users có 3-level permissions
- Extract pages từ paths (profile, permissions)
- Trả về trong granular structure

### Bước 4: Verify

```sql
SELECT jsonb_pretty(get_permission_structure()->'users');
```

Expected:
```json
{
  "code": "users",
  "label": "Người dùng",
  "pages": {
    "profile": {
      "label": "Xem hồ sơ",
      "actions": ["view", "edit"]
    },
    "permissions": {
      "label": "Xem quyền",
      "actions": ["view", "edit"]
    }
  }
}
```

---

## ❓ FAQ

### Q1: Tại sao không thấy module X ở phần "Phân quyền chi tiết"?

**A:** Module đó chỉ có basic permissions (2-level). Check:
```sql
SELECT path, level FROM permissions 
WHERE path LIKE 'module_name%' 
ORDER BY path;
```

Nếu chỉ thấy `module.view`, `module.add`, etc. → basic permissions only.

### Q2: Làm sao biết module nào có granular permissions?

**A:** Chạy script:
```sql
SELECT jsonb_object_keys(get_permission_structure()) as granular_modules;
```

Kết quả: 8 modules (company_wiki, vote_show, candidates, email_automation, email_templates, evaluation, contracts, reports)

### Q3: Module có thể có cả Basic VÀ Granular permissions không?

**A:** ❌ KHÔNG recommended. Database có conflict:
- `reports.add` (basic, level=1) 
- `reports.manage.export` (granular, level=2)

Chỉ nên chọn 1 trong 2 structures cho mỗi module.

### Q4: Tại sao cần 261 permissions?

**A:** 
- **22 modules** x 4-5 basic actions = ~110 basic permissions
- **8 granular modules** với pages/tabs = 55 granular permissions
- **Historical/inactive permissions** = còn lại

---

## 📚 Tài liệu tham khảo

1. `WIKI_PERMISSION_FIX_COMPLETE.md` - Wiki permission fix guide
2. `verify_permission_system_works.sql` - Full system verification
3. `debug_users_module_missing_pages.sql` - Users module diagnosis
4. `docs/PERMISSION_SYSTEM_GUIDE.md` - Complete permission system guide

---

**Last Updated:** 2025-12-14  
**Status:** Users module đang ở Basic Permissions - đúng design!
