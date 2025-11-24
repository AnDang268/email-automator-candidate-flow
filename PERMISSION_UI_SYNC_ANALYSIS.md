# PHÂN TÍCH ĐỒNG BỘ 3 PHẦN UI PHÂN QUYỀN

## 🎯 Vấn đề User Gặp Phải

**Mô tả:**
> "các tab đồng bộ quyền, nhóm đã phần quyền thì qua tab khác sẽ thấy quyền vừa được phần để phân tiếp"
>
> "Danh sác quyền trong các tab chưa đúng và chưa đầy đủ: page chính, tab, quyền chi tiết theo page cha hoặc tab cha chưa có đầy đủ"

---

## 📊 CẤU TRÚC UI HIỆN TẠI

Trong Dialog "Edit Role", có **3 PHẦN** (không phải 3 tabs riêng biệt):

### 1. Phân Quyền Cơ Bản
**Vị trí:** Line 1568
**Hiển thị:** Modules KHÔNG có trong `granularPermissionStructure`
**Ví dụ:** candidates, jobs, settings, ...

```typescript
const basicCategories = useMemo(() => {
  return permissionCategories.filter(cat => !granularPermissionStructure[cat.key]);
}, [permissionCategories, granularPermissionStructure]);
```

### 2. Phân Quyền Chi Tiết theo Pages & Tabs
**Vị trí:** Line 1642
**Hiển thị:** Modules CÓ trong `granularPermissionStructure`
**Ví dụ:** email_automation (với pages: scheduled, worker)

```typescript
const granularCategories = useMemo(() => {
  return permissionCategories.filter(cat => granularPermissionStructure[cat.key]);
}, [permissionCategories, granularPermissionStructure]);
```

### 3. Checkbox "Tất cả" ở header các cột
**Vị trí:** Line 1584, 1688
**Chức năng:** Toggle tất cả permissions trong section hiện tại

---

## 🔄 CÁCH HOẠT ĐỘNG ĐỒNG BỘ

### State Dùng Chung
```typescript
const [editRolePermissions, setEditRolePermissions] = useState<Record<string, Record<string, boolean>>>({});
```

**Tất cả 3 phần dùng CÙNG 1 STATE!**

### Khi Thay Đổi Permission

**Phần 1 - Cơ Bản:**
```typescript
// Update flat structure
setEditRolePermissions(prev => ({
  ...prev,
  [cat.key]: {
    ...prev[cat.key],
    [action.key]: checked
  }
}));

// VD: editRolePermissions.candidates.view = true
```

**Phần 2 - Chi Tiết:**
```typescript
// Update nested structure
setNestedPermission('email_automation.scheduled.view', true);

// Result: editRolePermissions.email_automation.scheduled.view = true
```

**Khi Save:**
```typescript
// Tất cả updates từ cả 2 phần được gộp lại và save 1 lần
const { error } = await supabase.rpc('update_role_permissions', {
  p_role_code: editRoleForm.code,
  p_permissions: editRolePermissions  // ← Full state
});
```

---

## 🐛 NGUYÊN NHÂN KHÔNG ĐỒNG BỘ

### Vấn đề 1: Race Condition (ĐÃ FIX)
**Triệu chứng:** Khi mở dialog, "Phân quyền chi tiết" hiện sai modules

**Nguyên nhân:**
- `granularPermissionStructure` load async từ database (500ms-1s)
- Dialog mở ngay → structure vẫn = `{}`
- Filter chạy với empty object → SAI

**Fix (đã có):**
```typescript
// Lines 250-256: useMemo reactive computation
const basicCategories = useMemo(() => {
  return permissionCategories.filter(cat => !granularPermissionStructure[cat.key]);
}, [permissionCategories, granularPermissionStructure]);  // ← Re-compute khi structure thay đổi
```

### Vấn đề 2: Permissions Trong Database Chưa Đầy Đủ
**Triệu chứng:** Module email_automation không hiện hoặc thiếu pages/tabs

**Nguyên nhân:**
- `get_permission_structure()` RPC trả về structure từ database
- Nếu database thiếu permissions → structure không đầy đủ
- UI chỉ hiện những gì có trong structure

**Check:**
```sql
-- Run DEBUG_PERMISSION_STRUCTURE.sql để kiểm tra
SELECT * FROM permissions WHERE path LIKE 'email_automation%';

-- Kết quả mong đợi: 7 permissions
-- email_automation (module)
-- email_automation.scheduled.view
-- email_automation.scheduled.add
-- email_automation.scheduled.edit
-- email_automation.scheduled.delete
-- email_automation.worker.view
-- email_automation.worker.edit
```

### Vấn đề 3: Load Permissions Từ Database Sai
**Triệu chứng:** Sau khi save, reload dialog thì mất permissions

**Nguyên nhân (ĐÃ FIX):**
- `openEditRoleDialog()` tạo object mới, chỉ populate basic permissions
- Nested permissions bị mất

**Fix (line 764):**
```typescript
// ✅ AFTER: Preserve ALL existing permissions
const perms: Record<string, any> = { ...(role.permissions || {}) };

// Chỉ set default cho basic categories nếu chưa có
permissionCategories.forEach(cat => {
  if (!perms[cat.key] || typeof perms[cat.key] !== 'object') {
    perms[cat.key] = {};
  }
  // ...
});
```

---

## ✅ VERIFICATION CHECKLIST

### Test 1: Structure Load Đúng
```bash
# Run trong Supabase SQL Editor:
# File: DEBUG_PERMISSION_STRUCTURE.sql
```

**Kết quả mong đợi:**
```
✅ email_automation module EXISTS
✅ scheduled page EXISTS
   Actions: ["view", "add", "edit", "delete"]
✅ worker page EXISTS
   Actions: ["view", "edit"]
```

### Test 2: Permissions Đồng Bộ Giữa Sections

**Bước 1:** Mở dialog edit role "admin"

**Bước 2:** Phân quyền cơ bản
- Tick checkbox: `candidates.view`
- Console log: `editRolePermissions.candidates.view === true` ✅

**Bước 3:** Phân quyền chi tiết
- Tick checkbox: `email_automation.scheduled.view`
- Console log: `editRolePermissions.email_automation.scheduled.view === true` ✅

**Bước 4:** Save → Close → Reopen
- Check: Cả 2 permissions vẫn còn ✅

### Test 3: UI Render Đúng Modules

**Phân quyền cơ bản phải hiện:**
- candidates
- jobs
- settings
- users
- reports
- (các modules KHÔNG có pages/tabs)

**Phân quyền chi tiết phải hiện:**
- email_automation (nếu có trong database)
- (các modules CÓ pages/tabs)

---

## 🔧 KHẮC PHỤC NẾU VẪN KHÔNG ĐỒNG BỘ

### Fix 1: Chạy Lại Migration
```sql
-- File: RUN_THIS_IN_SQL_EDITOR_V2.sql
-- Đảm bảo tất cả permissions được tạo
```

### Fix 2: Verify Structure
```sql
-- File: DEBUG_PERMISSION_STRUCTURE.sql
-- Kiểm tra output có đầy đủ không
```

### Fix 3: Clear Browser Cache
```bash
# Ctrl + Shift + R (hard reload)
# Hoặc clear localStorage:
localStorage.clear();
```

### Fix 4: Check Console Logs
```typescript
// Add vào useEffect (line 220-246)
useEffect(() => {
  const loadPermissionStructure = async () => {
    const { data } = await supabase.rpc('get_permission_structure');
    console.log('🔍 Loaded permission structure:', data);  // ← ADD THIS
    setGranularPermissionStructure(data || {});
  };
  loadPermissionStructure();
}, []);
```

**Kiểm tra console:**
```javascript
// Should see:
🔍 Loaded permission structure: {
  email_automation: {
    label: "Email Automation",
    pages: {
      scheduled: {
        label: "Email đã đặt lịch",
        actions: ["view", "add", "edit", "delete"]
      },
      worker: {
        label: "Worker Settings",
        actions: ["view", "edit"]
      }
    }
  }
}
```

---

## 📝 KIẾN TRÚC ĐÚNG

```
editRolePermissions (Single State)
├── candidates (Basic)
│   ├── view: true
│   ├── add: true
│   └── edit: true
│
├── jobs (Basic)
│   ├── view: true
│   └── add: false
│
└── email_automation (Granular)
    ├── scheduled (Page)
    │   ├── view: true
    │   ├── add: true
    │   ├── edit: false
    │   └── delete: false
    └── worker (Page)
        ├── view: true
        └── edit: false
```

**3 PHẦN UI:**
1. Phân quyền cơ bản: Render `candidates`, `jobs`
2. Phân quyền chi tiết: Render `email_automation.scheduled`, `email_automation.worker`
3. Checkbox "Tất cả": Toggle tất cả permissions trong section

**Tất cả dùng CÙNG state → LUÔN ĐỒNG BỘ!**

---

## 🚀 NEXT STEPS

1. **Chạy DEBUG script:**
   ```sql
   -- DEBUG_PERMISSION_STRUCTURE.sql
   ```

2. **Kiểm tra output:**
   - Có đủ 7 email_automation permissions không?
   - Structure có đúng format không?

3. **Test UI:**
   - Mở dialog edit role
   - Check console logs
   - Verify modules hiện đúng section

4. **Nếu vẫn sai:**
   - Share console logs
   - Share DEBUG output
   - Tôi sẽ fix cụ thể

---

**TÓM LẠI:**
- ✅ Code ĐÃ ĐÚNG về mặt logic (single state, reactive computation)
- ⚠️ Có thể THIẾU DATA trong database (permissions chưa được tạo)
- 🔍 Cần chạy DEBUG script để verify

**File cần chạy:** `DEBUG_PERMISSION_STRUCTURE.sql`
