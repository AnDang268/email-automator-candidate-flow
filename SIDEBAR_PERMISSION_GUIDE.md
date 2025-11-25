# 📖 Hướng dẫn Phân quyền Sidebar Menu

## 🎯 Mục đích

Document này hướng dẫn cách **ẩn/hiện menu items trong sidebar** dựa trên permissions của user.

---

## 🔍 Cơ chế hoạt động

### **Flow tổng quan:**

```
Database (permissions table)
    ↓
usePermissions hook (load từ DB + merge với defaults)
    ↓
can.viewXXX() functions
    ↓
Sidebar component (filter menu items)
    ↓
UI hiển thị chỉ menu items được phép
```

---

## 📝 Các bước thêm menu item mới với permission

### **Bước 1: Thêm permission vào database**

Chạy migration hoặc insert trực tiếp:

```sql
-- Ví dụ: Thêm permission "scheduled_emails" cho candidates module
INSERT INTO permissions (code, name, path, module, level, parent_id, is_active, metadata)
VALUES (
  'candidates_scheduled_emails',
  'Scheduled Emails',
  'candidates.scheduled_emails',
  'candidates',
  1,
  (SELECT id FROM permissions WHERE code = 'candidates' AND level = 0),
  true,
  jsonb_build_object(
    'ui_label', 'Email đã đặt lịch',
    'ui_order', 3,
    'description', 'View and manage scheduled emails for candidates'
  )
);

-- Thêm actions (view, add, edit, delete)
INSERT INTO permissions (code, name, path, module, level, parent_id, is_active)
VALUES
  ('candidates_scheduled_emails_view', 'View', 'candidates.scheduled_emails.view', 'candidates', 2, (SELECT id FROM permissions WHERE code = 'candidates_scheduled_emails'), true),
  ('candidates_scheduled_emails_add', 'Add', 'candidates.scheduled_emails.add', 'candidates', 2, (SELECT id FROM permissions WHERE code = 'candidates_scheduled_emails'), true),
  ('candidates_scheduled_emails_edit', 'Edit', 'candidates.scheduled_emails.edit', 'candidates', 2, (SELECT id FROM permissions WHERE code = 'candidates_scheduled_emails'), true),
  ('candidates_scheduled_emails_delete', 'Delete', 'candidates.scheduled_emails.delete', 'candidates', 2, (SELECT id FROM permissions WHERE code = 'candidates_scheduled_emails'), true);
```

---

### **Bước 2: Update `usePermissions.tsx` hook**

#### **2.1. Thêm interface nếu cần nested structure**

```typescript
// src/hooks/usePermissions.tsx

export interface CandidatesPermission {
  // Module-level (backward compatible)
  view: boolean;
  add: boolean;
  edit: boolean;
  delete: boolean;
  export: boolean;
  import: boolean;

  // Sub-pages (nested)
  scheduled_emails?: {
    view: boolean;
    add: boolean;
    edit: boolean;
    delete: boolean;
  };
}
```

#### **2.2. Update UserPermissions interface**

```typescript
export interface UserPermissions {
  candidates: CandidatesPermission;  // ← Thay đổi từ Permission sang CandidatesPermission
  applications: Permission;
  // ...
}
```

#### **2.3. Update default permissions**

```typescript
const createDefaultPermissions = useCallback((roleCode: string | undefined): UserPermissions => {
  const isAdmin = roleCode === 'super_admin' || roleCode === 'hr_admin' || roleCode === 'admin';
  const isStaff = roleCode === 'hr_staff';

  return {
    candidates: {
      view: true,
      add: isAdmin || isStaff,
      edit: isAdmin || isStaff,
      delete: isAdmin,
      export: isAdmin || isStaff,
      import: isAdmin,
      // Sub-pages
      scheduled_emails: {
        view: false, // Must be explicitly enabled in database
        add: isAdmin || isStaff,
        edit: isAdmin || isStaff,
        delete: isAdmin,
      },
    },
    // ...
  };
}, []);
```

#### **2.4. Add helper function trong `can` object**

```typescript
const can = useMemo(
  () => {
    const isSuperAdmin = profile?.role_code === 'super_admin';

    return {
      // Candidates
      viewCandidates: () => permissions?.candidates?.view || false,
      addCandidate: () => permissions?.candidates?.add || false,

      // Candidates - Scheduled Emails (nested)
      viewScheduledEmails: () => permissions?.candidates?.scheduled_emails?.view || false,
      addScheduledEmail: () => permissions?.candidates?.scheduled_emails?.add || false,
      editScheduledEmail: () => permissions?.candidates?.scheduled_emails?.edit || false,
      deleteScheduledEmail: () => permissions?.candidates?.scheduled_emails?.delete || false,

      // ... other permissions
    };
  },
  [permissions, profile?.role_code]
);
```

---

### **Bước 3: Update Sidebar component**

Có 3 sidebar components trong project:
- `src/components/AppSidebar.tsx` (basic)
- `src/components/ImprovedAppSidebar.tsx` (có sub-menus)
- `src/components/OperaStyleSidebar.tsx` (Opera-style)

#### **3.1. Thêm menu item vào `menuItems` array**

**Ví dụ với AppSidebar.tsx:**

```typescript
const menuItems = [
  {
    title: "Trang chủ",
    url: "/",
    icon: Home,
    permissionCheck: "always",  // Always show
  },
  {
    title: "Quản lý ứng viên",
    url: "/candidates",
    icon: Users,
    permissionCheck: "viewCandidates",  // ← Check permission này
  },
  {
    title: "Email đã đặt lịch",  // ← MENU MỚI
    url: "/candidates/scheduled-emails",
    icon: Mail,
    permissionCheck: "viewScheduledEmails",  // ← Check permission này
  },
];
```

#### **3.2. Update `permissionMap` trong filter logic**

```typescript
const visibleMenuItems = menuItems.filter((item) => {
  const check = item.permissionCheck;

  if (check === "always") return true;

  const permissionMap: Record<string, () => boolean> = {
    viewCandidates: can.viewCandidates,
    viewUsers: can.viewUsers,
    viewScheduledEmails: can.viewScheduledEmails,  // ← THÊM MAPPING MỚI
    // ...
  };

  const checkFn = permissionMap[check];
  return checkFn ? checkFn() : true;
});
```

---

### **Bước 4: Grant permission cho role**

```sql
-- Grant permission cho super_admin
INSERT INTO role_permissions (role_id, permission_id, granted)
SELECT
  (SELECT id FROM roles WHERE code = 'super_admin'),
  id,
  true
FROM permissions
WHERE path LIKE 'candidates.scheduled_emails%'
ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
```

---

## 🎨 Ví dụ Sidebar với nested menus

**Với ImprovedAppSidebar.tsx (có sub-menus):**

```typescript
const menuStructure = [
  {
    title: "Ứng viên",
    icon: Users,
    permissionCheck: "viewCandidates",
    subItems: [
      {
        title: "Danh sách",
        url: "/candidates",
        permissionCheck: "viewCandidates",
      },
      {
        title: "Email đã đặt lịch",  // ← SUB-MENU MỚI
        url: "/candidates/scheduled-emails",
        permissionCheck: "viewScheduledEmails",  // ← Check permission riêng
      },
    ],
  },
];
```

**Filter logic cho nested menus:**

```typescript
const visibleMenuStructure = menuStructure
  .map(item => ({
    ...item,
    subItems: item.subItems?.filter(subItem => {
      const check = subItem.permissionCheck;
      if (check === "always") return true;

      const checkFn = permissionMap[check];
      return checkFn ? checkFn() : false;
    }),
  }))
  .filter(item => {
    // Show parent if has visible children OR has own permission
    const hasVisibleChildren = item.subItems && item.subItems.length > 0;
    const hasPermission = permissionMap[item.permissionCheck]?.() || false;
    return hasVisibleChildren || hasPermission;
  });
```

---

## 🔒 Permission Check Strategies

### **1. Always Show (không cần permission)**

```typescript
{
  title: "Trang chủ",
  url: "/",
  permissionCheck: "always",
}
```

### **2. Simple Permission (module-level)**

```typescript
{
  title: "Quản lý người dùng",
  url: "/users",
  permissionCheck: "viewUsers",  // users.view
}
```

### **3. Nested Permission (page-level)**

```typescript
{
  title: "Email đã đặt lịch",
  url: "/candidates/scheduled-emails",
  permissionCheck: "viewScheduledEmails",  // candidates.scheduled_emails.view
}
```

### **4. Super Admin Bypass**

```typescript
// Trong can object
viewUsers: () => isSuperAdmin || permissions?.users?.view || false,
```

---

## 🧪 Test Permission Flow

### **Test 1: Check permission được load đúng**

```typescript
// Mở Console (F12) trong browser
console.log('Permissions:', permissions);
console.log('Can view scheduled emails:', can.viewScheduledEmails());
```

### **Test 2: Verify database có permission**

```sql
-- Check permission exists
SELECT * FROM permissions WHERE path LIKE 'candidates.scheduled_emails%';

-- Check role có permission
SELECT r.code, p.path, rp.granted
FROM roles r
JOIN role_permissions rp ON r.id = rp.role_id
JOIN permissions p ON rp.permission_id = p.id
WHERE r.code = 'super_admin'
AND p.path LIKE 'candidates.scheduled_emails%';
```

### **Test 3: Test UI ẩn/hiện**

1. **Login với role có permission** → Menu item HIỂN THỊ
2. **Login với role KHÔNG có permission** → Menu item ẨN
3. **Revoke permission** → Reload page → Menu item ẨN

---

## 📊 Quy ước đặt tên

### **Permission function names:**
- Module-level: `viewXXX()`, `addXXX()`, `editXXX()`, `deleteXXX()`
- Page-level: `viewXXXPage()`, `addToXXXPage()`
- Nested: `viewScheduledEmails()` (rõ nghĩa hơn `viewCandidatesScheduledEmails()`)

### **Permission paths:**
- Module: `candidates`
- Page: `candidates.scheduled_emails`
- Action: `candidates.scheduled_emails.view`

### **Permission codes:**
- Module: `candidates`
- Page: `candidates_scheduled_emails`
- Action: `candidates_scheduled_emails_view`

---

## 🎯 Checklist khi thêm menu item mới

- [ ] Tạo permission trong database (migration hoặc SQL insert)
- [ ] Update `usePermissions.tsx`:
  - [ ] Thêm interface nếu cần nested structure
  - [ ] Update `UserPermissions` interface
  - [ ] Update `createDefaultPermissions()`
  - [ ] Add helper function trong `can` object
- [ ] Update Sidebar component:
  - [ ] Thêm menu item vào `menuItems` array
  - [ ] Update `permissionMap` trong filter logic
- [ ] Grant permission cho roles cần thiết
- [ ] Test UI với roles khác nhau
- [ ] Verify permission persist sau khi reload

---

## 🚨 Common Issues

### **Issue 1: Menu item không hiển thị dù đã có permission**

**Nguyên nhân:**
- Permission function chưa được thêm vào `permissionMap`
- Hoặc permission check sai tên

**Fix:**
```typescript
const permissionMap: Record<string, () => boolean> = {
  viewScheduledEmails: can.viewScheduledEmails,  // ← Đảm bảo có mapping này
};
```

### **Issue 2: Permission luôn trả về false**

**Nguyên nhân:**
- Default permissions có `view: false`
- Chưa grant permission trong database

**Fix:**
```sql
-- Grant permission cho role
INSERT INTO role_permissions (role_id, permission_id, granted)
SELECT
  (SELECT id FROM roles WHERE code = 'super_admin'),
  id,
  true
FROM permissions
WHERE path = 'candidates.scheduled_emails.view';
```

### **Issue 3: Nested permission không được load từ database**

**Nguyên nhân:**
- `get_role_permissions_relational()` RPC function chỉ trả về flat structure
- Deep merge logic trong `fetchUserPermissions()` không hoạt động đúng

**Debug:**
```typescript
// Thêm console.log trong fetchUserPermissions
console.log('Permissions from DB:', dbPermissions);
console.log('After merge:', finalPermissions);
```

---

## 📚 Tài liệu tham khảo

- `src/hooks/usePermissions.tsx` - Permission hook chính
- `src/components/AppSidebar.tsx` - Sidebar cơ bản
- `src/components/ImprovedAppSidebar.tsx` - Sidebar với nested menus
- `supabase/migrations/20251125000000_add_scheduled_emails_permission.sql` - Migration example
- `PERMISSION_SYSTEM_GUIDE.md` - Hướng dẫn tổng quan về permission system

---

## ✅ Kết luận

Để phân quyền ẩn/hiện menu trong sidebar:

1. **Database**: Tạo permissions
2. **Hook**: Update `usePermissions.tsx` với interface + helper functions
3. **UI**: Update sidebar component với permission checks
4. **Grant**: Assign permissions cho roles
5. **Test**: Verify với nhiều roles khác nhau

**Permission flow**: DB → usePermissions → can.xxx() → Sidebar filter → UI

🎉 Done!
