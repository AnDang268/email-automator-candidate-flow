# 🔥 CRITICAL FIX: Super Admin Sidebar Missing Menu Items

## Problem
Super Admin user cannot see menu items in the sidebar. The sidebar is missing critical items like:
- **Danh sách** (Candidate list)
- **Analytics Dashboard**
- **Routing Templates**
- **Quản lý Lịch** (Calendar)
- And potentially other menu items in "Ứng viên", "Tài sản", and "Quản trị" groups

## Root Cause
The migration `20251125000006_fix_all_module_permissions.sql` was **missing 3 critical modules**:
- ❌ `candidates` - Required by sidebar line 65 (`requirePermission: { resource: 'candidates' }`)
- ❌ `applications` - Core module for managing applications
- ❌ `email_templates` - Required for email template management

The sidebar menu items check for permissions using:
```typescript
requirePermission: { resource: 'candidates' as keyof UserPermissions }
```

If these permissions don't exist in the database, `permissions?.[resource]?.[action]` returns `undefined`, causing the menu item to be **hidden**.

## Code Reference
**File:** `src/components/OperaStyleSidebar.tsx`

**Line 342-356:** Menu visibility logic
```typescript
const isMenuItemVisible = (item: MenuItem) => {
    // Admin-only check
    if ('adminOnly' in item && item.adminOnly && !can.accessAdminFeatures())
        return false;

    // Permission check - THIS IS WHERE IT FAILS!
    if (item.requirePermission) {
        const { resource, action = 'view' } = item.requirePermission;
        const resourcePermissions = permissions?.[resource];  // ❌ undefined if module missing!
        const hasPermission = resourcePermissions?.[action] || false;
        if (!hasPermission) return false;  // Menu item hidden!
    }

    // Custom check
    if (item.customCheck && !item.customCheck(can, permissions))
        return false;

    return true;
};
```

**Line 58-129:** "Ứng viên" menu group - requires these resources:
- `candidates` (line 65) - ❌ MISSING!
- `evaluation` (line 92)
- `analytics` (line 101)
- `routing_templates` (line 110)
- `calendar` (line 119)

**Line 174-216:** "Tài sản" menu group - requires:
- `network` (line 186)
- `assets` (line 195)
- `contracts` (line 204)
- `user_resources` (line 213)

**Line 217-248:** "Quản trị" menu group - requires:
- `adminOnly: true` for System Admin and Users (lines 227, 235)
- `master_data` (line 245)

## Solution

### 1. Updated Migration
**File:** `supabase/migrations/20251125000006_fix_all_module_permissions.sql`

**Changed:**
```sql
all_modules TEXT[] := ARRAY[
    -- Basic modules
    'users',
    'candidates',        -- ✅ ADDED!
    'applications',      -- ✅ ADDED!
    'email_templates',   -- ✅ ADDED!
    'email_logs',
    'email_automation',
    'reports',
    'talent_pool',
    'system',
    'migrations',
    'system_debug',
    -- Additional modules
    'network',
    'contracts',
    'assets',
    'analytics',
    'calendar',
    'user_resources',
    'evaluation',
    'routing_templates',
    'master_data'
];
```

**Total modules:** 17 → **20 modules**

### 2. Updated Documentation
- ✅ `FIXES_SUMMARY.md` - Updated module count from 17 to 20
- ✅ `run-permissions-migration.sh` - Updated expected module count
- ✅ `check-permissions-status.sh` - Updated validation thresholds

## How to Apply Fix

### Step 1: Run the migration
```bash
export DATABASE_URL='your_database_url_here'
bash run-permissions-migration.sh
```

This will:
1. Create all 20 modules (including `candidates`, `applications`, `email_templates`)
2. Create module-level actions (view, add, edit, delete) for each module
3. Grant ALL permissions to `super_admin` role

### Step 2: Verify database
```bash
bash check-permissions-status.sh
```

**Expected output:**
```
✅ Current Status:
- Active modules (level 0): 20 (Expected: 20+)
- Total permissions: 100+ (Expected: 100+)
- Email automation permissions: 7 (Expected: 7+)
```

### Step 3: Verify UI
1. **Clear browser cache:** Ctrl + Shift + Delete
2. **Hard refresh:** Ctrl + F5
3. **Log out and log back in** as Super Admin
4. **Check sidebar:**
   - ✅ "Ứng viên" group should show: Danh sách, Thêm mới, Import CV, Báo cáo đánh giá, Analytics Dashboard, Routing Templates, Quản lý Lịch
   - ✅ "Tài sản" group should show: Hạ tầng Mạng, Tài sản & Thiết bị, Hợp đồng & Dịch vụ, Tài nguyên Người dùng
   - ✅ "Quản trị" group should show: Cấu hình hệ thống, Người dùng, Danh mục
5. **Check Permission Management:**
   - Go to: Quản lý phân quyền → Edit super_admin → Tab "Chi tiết"
   - Should see **ALL 20 modules**, not just 2!
6. **Check Dashboard:**
   - Should see "Email đã đặt lịch" tab (next to Talent Pool)

## Technical Details

### Permission Hierarchy
```
permissions table:
├── Level 0: Module (e.g., 'candidates')
├── Level 1: Module actions (e.g., 'candidates.view', 'candidates.add')
└── Level 2+: Granular permissions (e.g., 'candidates.import.view')
```

### RPC Functions
- `get_permission_structure()` - Returns nested JSONB for UI (requires level 0 modules!)
- `get_all_permissions_list()` - Returns flat list for dropdowns
- `get_role_permissions_relational()` - Returns permissions for a specific role

### Frontend Permission Checking
**File:** `src/hooks/usePermissions.tsx`

The hook returns:
```typescript
{
    can: {
        accessAdminFeatures: () => boolean,
        check: (permission: string) => boolean,
        addCandidate: () => boolean,
        // ... etc
    },
    permissions: {
        candidates: { view: true, add: true, edit: true, delete: true },
        analytics: { view: true },
        // ... etc
    }
}
```

If `permissions.candidates` is `undefined` (because module doesn't exist), all checks return `false`.

## Summary

| Issue | Root Cause | Fix |
|-------|-----------|-----|
| **Super Admin sidebar missing items** | Migration missing `candidates`, `applications`, `email_templates` modules | Added 3 missing modules to migration array |
| **Permission Management shows only 2 modules** | Database has only 2 level-0 modules | Migration now creates all 20 modules |
| **Personal Permissions dialog not loading** | Missing `get_all_permissions_list()` RPC function | Created RPC function in separate migration |
| **"Email đã đặt lịch" tab not visible** | Missing `email_automation.scheduled.view` permission | Created email_automation module with 7 permissions |

## Files Modified
- ✅ `supabase/migrations/20251125000006_fix_all_module_permissions.sql` - Added 3 modules
- ✅ `FIXES_SUMMARY.md` - Updated module count (17 → 20)
- ✅ `run-permissions-migration.sh` - Updated expected counts
- ✅ `check-permissions-status.sh` - Updated validation thresholds
- ✅ `SIDEBAR_FIX.md` - This document

---

**Date:** 2025-11-26
**Author:** Claude (AI Assistant)
**Priority:** 🔥 CRITICAL - Blocks Super Admin from accessing core features

**Status:** ✅ FIXED - Run migration to apply
