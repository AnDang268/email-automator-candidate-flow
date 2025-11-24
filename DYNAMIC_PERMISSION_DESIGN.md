# THIẾT KẾ HỆ THỐNG PHÂN QUYỀN HOÀN TOÀN ĐỘNG

## VẤN ĐỀ HIỆN TẠI (HARDCODED)

### 1. Default Permissions - HARDCODED
**File:** `src/hooks/usePermissions.tsx:115-300`
```typescript
const createDefaultPermissions = (roleCode) => {
  return {
    email_automation: {
      scheduled: {
        view: false,
        add: isAdmin || isStaff,  // ❌ HARDCODED
        // ...
      }
    }
  }
}
```

### 2. Permission Check Functions - HARDCODED
**File:** `src/hooks/usePermissions.tsx:470-680`
```typescript
// ❌ Phải viết function cho mỗi permission
viewEmailAutomation: () => permissions?.email_automation?.scheduled?.view || false,
viewEmailAutomationWorker: () => permissions?.email_automation?.worker?.view || false,
viewAssets: () => permissions?.assets?.view || false,
// ... 100+ functions hardcoded!
```

### 3. UI Permission Structure - HARDCODED
**File:** `src/components/EnhancedPermissionManagement.tsx:177-305`
```typescript
const granularPermissionStructure = {
  email_automation: {  // ❌ HARDCODED
    label: 'Email Automation',
    pages: {
      scheduled: { ... },
      worker: { ... }
    }
  }
}
```

## GIẢI PHÁP: HOÀN TOÀN DYNAMIC

### KIẾN TRÚC MỚI

```
┌─────────────────────────────────────────────────────────────┐
│                    DATABASE (Single Source of Truth)         │
│                                                              │
│  permissions table:                                          │
│  ├─ id, code, name, path, module, level, parent_id          │
│  ├─ metadata: { ui_type, ui_label, ui_order, ... }          │
│  └─ is_active                                                │
│                                                              │
│  role_permissions table:                                     │
│  └─ role_id, permission_id, granted                          │
└──────────────────────┬───────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              RPC FUNCTIONS (Auto-generate structure)         │
│                                                              │
│  get_all_permissions() -> Return all permissions with meta   │
│  get_user_permissions(user_id) -> Nested JSONB              │
│  get_permission_structure() -> UI tree structure             │
└──────────────────────┬───────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                  FRONTEND (100% Dynamic)                     │
│                                                              │
│  usePermissions Hook:                                        │
│  ├─ Load permissions from RPC                               │
│  ├─ No default hardcoded values                             │
│  ├─ Auto-generate check functions: can.check(path)          │
│  └─ No viewEmailAutomation(), viewAssets(), etc.            │
│                                                              │
│  EnhancedPermissionManagement:                               │
│  ├─ Load permission structure from database                 │
│  ├─ Auto-render UI tree from metadata                       │
│  └─ No hardcoded granularPermissionStructure                │
└─────────────────────────────────────────────────────────────┘
```

## IMPLEMENTATION PLAN

### PHASE 1: Database Schema Enhancement

**Add metadata to permissions table:**
```sql
ALTER TABLE permissions
ADD COLUMN metadata JSONB DEFAULT '{}'::jsonb;

-- Metadata structure:
{
  "ui_type": "MODULE | PAGE | TAB | ACTION",
  "ui_label": "Email Automation",
  "ui_label_vi": "Tự động hóa Email",
  "ui_order": 10,
  "ui_icon": "Mail",
  "ui_color": "blue",
  "ui_category": "email",
  "default_for_roles": ["super_admin", "hr_admin"]
}
```

**Create RPC to get permission structure:**
```sql
CREATE FUNCTION get_permission_structure()
RETURNS JSONB AS $$
  -- Build tree structure from permissions table
  -- Group by module -> page -> tab -> action
  -- Include metadata for UI rendering
$$;
```

### PHASE 2: Frontend Refactor

**1. Remove ALL hardcoded permission functions:**

```typescript
// ❌ BEFORE (100+ hardcoded functions)
const can = {
  viewEmailAutomation: () => permissions?.email_automation?.scheduled?.view,
  viewEmailAutomationWorker: () => permissions?.email_automation?.worker?.view,
  viewAssets: () => permissions?.assets?.view,
  // ... 97+ more
}

// ✅ AFTER (1 dynamic function)
const can = {
  // Check any permission by path
  check: (path: string) => {
    const parts = path.split('.');
    let current = permissions;
    for (const part of parts) {
      current = current?.[part];
    }
    return current === true;
  },

  // Alias for common checks (optional)
  has: (permissionPath: string) => can.check(permissionPath)
}

// Usage:
can.check('email_automation.scheduled.view')
can.check('email_automation.worker.edit')
can.check('assets.view')
```

**2. Remove default permissions hardcoding:**

```typescript
// ❌ BEFORE
const createDefaultPermissions = (roleCode) => {
  return {
    email_automation: { scheduled: { view: false, add: true, ... }},
    // ... hardcoded structure
  }
}

// ✅ AFTER
const fetchUserPermissions = async () => {
  // ONLY load from database, no defaults
  const { data } = await supabase.rpc('get_user_permissions_relational', {
    p_user_id: profile?.id
  });

  // If RPC fails, show error - NO FALLBACK
  if (!data) {
    throw new Error('Cannot load permissions from database');
  }

  return data;
}
```

**3. Dynamic Permission Management UI:**

```typescript
// ❌ BEFORE (hardcoded structure)
const granularPermissionStructure = {
  email_automation: { label: '...', pages: { ... } }
}

// ✅ AFTER (load from database)
const [permissionStructure, setPermissionStructure] = useState(null);

useEffect(() => {
  const loadStructure = async () => {
    const { data } = await supabase.rpc('get_permission_structure');
    setPermissionStructure(data);
  };
  loadStructure();
}, []);

// Render dynamically
return (
  <>
    {Object.entries(permissionStructure || {}).map(([moduleKey, module]) => (
      <PermissionModule
        key={moduleKey}
        module={module}
        permissions={rolePermissions}
        onChange={handlePermissionChange}
      />
    ))}
  </>
);
```

### PHASE 3: Migration Strategy

**Step 1: Add metadata to existing permissions**
```sql
UPDATE permissions SET metadata = jsonb_build_object(
  'ui_type', 'MODULE',
  'ui_label', 'Email Automation',
  'ui_order', 10,
  'ui_category', 'email'
) WHERE code = 'email_automation';

UPDATE permissions SET metadata = jsonb_build_object(
  'ui_type', 'ACTION',
  'ui_label', 'View',
  'ui_order', 1
) WHERE code = 'email_automation_scheduled_view';
```

**Step 2: Create new RPC functions**
**Step 3: Update frontend progressively**
**Step 4: Remove hardcoded code**

## LỢI ÍCH

✅ **Fully Dynamic**: Thêm permission mới chỉ cần INSERT vào database
✅ **No Code Changes**: Không cần sửa code khi thêm/xóa permissions
✅ **Single Source of Truth**: Database là nguồn duy nhất
✅ **Auto UI**: UI tự động render based on metadata
✅ **Multi-language**: metadata có thể chứa nhiều ngôn ngữ
✅ **Flexible**: Dễ customize per role, per user
✅ **Maintainable**: Ít code hơn, dễ maintain hơn

## VÍ DỤ SỬ DỤNG

### Thêm permission mới (CHỈ CẦN SQL):

```sql
-- Add new module
INSERT INTO permissions (code, name, path, module, level, metadata)
VALUES (
  'invoices',
  'Invoices',
  'invoices',
  'accounting',
  0,
  '{
    "ui_type": "MODULE",
    "ui_label": "Hóa đơn",
    "ui_icon": "Receipt",
    "ui_order": 20
  }'::jsonb
);

-- Add actions
INSERT INTO permissions (code, name, path, module, level, parent_id, metadata)
VALUES (
  'invoices_view', 'View Invoices', 'invoices.view', 'accounting', 2,
  (SELECT id FROM permissions WHERE code = 'invoices'),
  '{"ui_type": "ACTION", "ui_label": "Xem"}'::jsonb
);

-- Grant to roles
INSERT INTO role_permissions (role_id, permission_id, granted)
SELECT r.id, p.id, true
FROM roles r, permissions p
WHERE r.code = 'super_admin' AND p.code LIKE 'invoices%';
```

**KẾT QUẢ:**
- ✅ Permission tự động hiện trong UI
- ✅ can.check('invoices.view') hoạt động ngay
- ✅ KHÔNG CẦN sửa code!

### Frontend usage (SIMPLE):

```typescript
// Component
{can.check('email_automation.worker.view') && (
  <TabsTrigger>Worker Settings</TabsTrigger>
)}

{can.check('invoices.create') && (
  <Button>Tạo hóa đơn</Button>
)}

// No more:
// can.viewEmailAutomationWorker()
// can.createInvoice()
// ... 100+ hardcoded functions
```

## BREAKING CHANGES

⚠️ **Code cũ sẽ break:**

```typescript
// ❌ Will be removed
can.viewEmailAutomation()
can.viewEmailAutomationWorker()
can.viewAssets()

// ✅ Replace with
can.check('email_automation.scheduled.view')
can.check('email_automation.worker.view')
can.check('assets.view')
```

## ROLLOUT PLAN

1. **Week 1**: Add metadata to database + RPC functions
2. **Week 2**: Create new dynamic hooks (parallel to old)
3. **Week 3**: Migrate components to use can.check()
4. **Week 4**: Remove old hardcoded functions
5. **Week 5**: Testing + Documentation

## COMPATIBILITY

**Backward compatible during migration:**
- Keep old functions temporarily
- Add deprecation warnings
- Gradual migration per component
