# PHÂN TÍCH HỆ THỐNG PHÂN QUYỀN - REDUNDANCY & CONFUSION

## 📊 CÁC BẢNG HIỆN TẠI

### 1. **profiles** (User information)
```typescript
{
  id: string
  email: string
  full_name: string
  role: string              // ← STRING role name
  role_code: string | null  // ← STRING role code
  is_active: boolean
}
```
**Purpose:** Lưu thông tin user + role của user
**Issue:** ❌ Có 2 fields role (`role` và `role_code`) → confusing
**Status:** ✅ ĐANG DÙNG (core table)

---

### 2. **roles** (Role definitions)
```sql
{
  id: uuid
  code: string              // e.g., 'super_admin'
  name: string              // e.g., 'Super Admin'
  description: text
  role_group_id: uuid       // FK to role_groups
  is_active: boolean
}
```
**Purpose:** Định nghĩa các role trong hệ thống
**Status:** ✅ ĐANG DÙNG (core table)

---

### 3. **permissions** (Permission definitions)
```sql
{
  id: uuid
  code: string              // e.g., 'analytics_view'
  name: string
  path: string              // e.g., 'analytics.manage.view'
  level: integer
  module: string
  parent_id: uuid
  is_active: boolean
}
```
**Purpose:** Định nghĩa tất cả permissions
**Status:** ✅ ĐANG DÙNG (core table)

---

### 4. **role_permissions** (Junction: Role → Permissions)
```sql
{
  id: uuid
  role_id: uuid             // FK to roles
  permission_id: uuid       // FK to permissions
}
```
**Purpose:** Map role nào có permission nào
**Logic:** `roles` (1) → (N) `role_permissions` (N) → (1) `permissions`
**Status:** ✅ ĐANG DÙNG (core table)

---

### 5. ❓ **user_roles** (REDUNDANT?)
```sql
{
  id: uuid
  user_id: uuid             // FK to auth.users
  role_code: string         // FK to roles.code
  role_group_id: uuid       // FK to role_groups
  is_active: boolean
  granted_at: timestamp
  expires_at: timestamp
}
```
**Purpose:** Assign role cho user (WITH expiry date support)
**Issue:** 🔴 **DUPLICATE chức năng của `profiles.role_code`**

**Current Usage:**
- ✅ Code đang dùng: `src/hooks/useEnhancedPermissions.tsx:103`
- ✅ Code đang dùng: `src/components/EnhancedPermissionManagement.tsx:366,392,843`

**Logic flow trong code:**
```typescript
// useEnhancedPermissions.tsx:101-111
// Try user_roles first
const userRoles = await supabase.from('user_roles')
  .select('*')
  .eq('user_id', profile.id);

// If not found, fallback to profile.role_code
if (!userRoles || userRoles.length === 0) {
  // Use profile.role_code instead
}
```

**Analysis:**
- ✅ **PRO:** Support multiple roles per user + expiry dates
- ❌ **CON:** Duplicate with `profiles.role_code`
- ❌ **CON:** Confusing - không rõ source of truth là gì
- ❌ **CON:** Code phải check 2 nơi

**Recommendation:**
- **Option A (SIMPLE):** ❌ XÓA `user_roles`, chỉ dùng `profiles.role_code`
  - Cons: Mất tính năng multiple roles + expiry
- **Option B (BETTER):** ✅ DÙNG `user_roles` làm source of truth duy nhất
  - Migration: Move `profiles.role_code` data → `user_roles`
  - Remove `profiles.role_code` và `profiles.role` columns
  - Pros: Support multiple roles, expiry dates, cleaner logic

---

### 6. **role_groups** (Role grouping)
```sql
{
  id: uuid
  name: string
  description: text
  color: string
  icon: string
  sort_order: integer
}
```
**Purpose:** Nhóm các roles lại (e.g., "HR Team", "Admin Team")
**Status:** ✅ ĐANG DÙNG

**Current Usage:**
- ✅ Code đang dùng: `src/components/EnhancedPermissionManagement.tsx:363,581,592,615`
- ✅ Code đang dùng: `src/components/RoleSettingsManagement.tsx:123`

**Relationships:**
- `roles.role_group_id` → `role_groups.id`
- `user_roles.role_group_id` → `role_groups.id`

**Analysis:**
- ✅ **PRO:** Tổ chức roles thành groups (good for UI)
- ✅ **PRO:** Đang được dùng trong UI components
- ⚠️ **QUESTION:** Có thực sự cần thiết? Hay chỉ là nice-to-have?

**Recommendation:**
- ✅ **KEEP** nếu UI cần group roles
- ❌ **REMOVE** nếu không dùng (check data first)

---

### 7. **user_permissions** (User-level overrides)
```sql
{
  id: uuid
  user_id: uuid             // FK to auth.users
  permission_id: uuid       // FK to permissions
  granted: boolean          // true = grant, false = revoke
  granted_by: uuid
  granted_at: timestamp
  expires_at: timestamp
  reason: text
}
```
**Purpose:** Override permissions cho từng user cụ thể
**Logic:** User override > Role permissions
**Status:** ✅ MỚI TẠO (trong PR này)

**Analysis:**
- ✅ **PRO:** Flexibility - grant/revoke per user
- ✅ **PRO:** Temporary access với expiry
- ✅ **PRO:** Audit trail (who granted, why)
- ✅ **CORRECT DESIGN**

**Recommendation:** ✅ **KEEP**

---

### 8. **user_activity_logs** (Activity tracking)
```sql
{
  id: uuid
  user_id: uuid
  action: string
  resource_type: string
  resource_id: uuid
  timestamp: timestamp
  metadata: jsonb
}
```
**Purpose:** Audit log - track user actions
**Status:** ❓ (need to check if exists)

**Analysis:**
- ⚠️ **NOT PERMISSION LOGIC** - This is activity tracking/audit
- ✅ Should be separate concern
- ✅ **KEEP** (if needed for audit trail)

---

## 🔴 VẤN ĐỀ CHÍNH: REDUNDANCY

### Problem 1: User → Role mapping có 2 sources
```
Source A: profiles.role_code (string)
Source B: user_roles.role_code (with FK to roles)

❓ Which one is source of truth?
```

**Current behavior:**
```typescript
// Code checks user_roles first, then falls back to profiles.role_code
// → CONFUSING!
```

### Problem 2: profiles có 2 role fields
```typescript
profiles {
  role: string         // ← Field 1
  role_code: string    // ← Field 2
}

❓ Tại sao có 2? Khác nhau gì?
```

---

## ✅ RECOMMENDED CLEAN STRUCTURE

### Option A: SIMPLE (No multiple roles)
```
✅ profiles          - User info ONLY (remove role fields)
✅ roles             - Role definitions
✅ permissions       - Permission definitions
✅ role_permissions  - Role → Permissions mapping
✅ user_permissions  - User-level overrides
❌ user_roles        - DELETE (use profiles.role_id instead)
❓ role_groups       - KEEP only if UI needs it

Logic:
1. profiles.role_id → roles.id (ONE role per user)
2. roles → role_permissions → permissions (MANY permissions per role)
3. user_permissions: per-user overrides
```

### Option B: ADVANCED (Support multiple roles)
```
✅ profiles          - User info ONLY (NO role fields)
✅ roles             - Role definitions
✅ permissions       - Permission definitions
✅ role_permissions  - Role → Permissions mapping
✅ user_roles        - User → Roles mapping (MANY-TO-MANY)
✅ user_permissions  - User-level overrides
✅ role_groups       - Role grouping

Logic:
1. profiles → user_roles → roles (MANY roles per user possible)
2. roles → role_permissions → permissions
3. user_permissions: per-user overrides
4. Priority: user_permissions > SUM(all user's roles)
```

---

## 🎯 KHUYẾN NGHỊ

### Immediate Actions:

**1. Check database data:**
```sql
-- Run ANALYZE_PERMISSION_TABLES.sql to see:
-- - How many records in user_roles?
-- - How many records in role_groups?
-- - Do profiles have role_code populated?
```

**2. Decide on architecture:**
- **If you need multiple roles per user:** Keep `user_roles`, migrate data, remove `profiles.role/role_code`
- **If ONE role per user is enough:** Remove `user_roles`, add `profiles.role_id` FK to roles

**3. Fix profiles table:**
```sql
-- Option A (simple):
ALTER TABLE profiles DROP COLUMN role;           -- Remove redundant field
ALTER TABLE profiles RENAME COLUMN role_code TO role_id;  -- Make FK
ALTER TABLE profiles ADD CONSTRAINT fk_profiles_role
  FOREIGN KEY (role_id) REFERENCES roles(id);

-- Option B (multiple roles):
ALTER TABLE profiles DROP COLUMN role;
ALTER TABLE profiles DROP COLUMN role_code;
-- Keep only user_roles for all role assignments
```

**4. Update code:**
- Remove fallback logic in `useEnhancedPermissions.tsx`
- Use ONE source of truth for user roles

---

## 📋 AUDIT CHECKLIST

Run these queries to decide:

```sql
-- 1. How many users have role_code in profiles?
SELECT COUNT(*) FROM profiles WHERE role_code IS NOT NULL;

-- 2. How many records in user_roles?
SELECT COUNT(*) FROM user_roles;

-- 3. Do we have users with multiple roles?
SELECT user_id, COUNT(*) as role_count
FROM user_roles
GROUP BY user_id
HAVING COUNT(*) > 1;

-- 4. Are role_groups actually used?
SELECT COUNT(*) FROM role_groups;
SELECT COUNT(*) FROM roles WHERE role_group_id IS NOT NULL;

-- 5. Data mismatch between profiles and user_roles?
SELECT
  p.email,
  p.role_code as profile_role,
  array_agg(ur.role_code) as user_roles_codes
FROM profiles p
LEFT JOIN user_roles ur ON ur.user_id = p.id
WHERE p.is_active = true
GROUP BY p.email, p.role_code;
```

---

**NEXT STEP:** Chạy ANALYZE_PERMISSION_TABLES.sql để có data cụ thể, sau đó quyết định keep hay remove từng bảng.
