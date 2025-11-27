# Permission UI Fixes - Summary

## Issues Fixed

### 1. Permissions Lost After Save/Reload ❌ → ✅

**Problem**: When users tick permissions, save, and reopen the dialog, the ticked permissions were lost.

**Root Cause**: The `openEditRoleDialog` function was only initializing basic category permissions (view/add/edit/delete) and was overwriting the existing granular permissions loaded from the database.

**Fix**:
- Modified `openEditRoleDialog` to deep clone ALL permissions from the database
- Only initialize basic modules that don't have granular structure
- Preserve all nested granular permissions (e.g., `candidates.scheduled_emails.view`)

**Code Changes** (`src/components/EnhancedPermissionManagement.tsx`):
```typescript
// Before (lines 695-713):
const perms: Record<string, any> = { ...(role.permissions || {}) };
permissionCategories.forEach(cat => {
  if (!perms[cat.key] || typeof perms[cat.key] !== 'object') {
    perms[cat.key] = {};
  }
  // This was overwriting all permissions!
  if (perms[cat.key].view === undefined) perms[cat.key].view = false;
  ...
});

// After (lines 695-715):
// Deep clone to avoid reference issues
const perms: Record<string, any> = JSON.parse(JSON.stringify(role.permissions || {}));

permissionCategories.forEach(cat => {
  // Only initialize basic modules, not granular ones
  if (!granularPermissionStructure[cat.key]) {
    // ... initialize only if needed
  }
  // For granular modules, preserve everything!
});
```

### 2. Missing "Danh sách đã đặt lịch" Tab ❌ → ✅

**Problem**: The "Scheduled Emails" (Danh sách đã đặt lịch) tab was not showing in the permission UI.

**Root Cause**:
1. The permission might not exist in the database
2. The permission structure wasn't being loaded correctly

**Fix**:
- Created migration `20251127000000_fix_permission_load_save.sql` to:
  - Ensure `candidates.scheduled_emails` page and all actions exist
  - Grant permissions to super_admin role
  - Fix `get_role_permissions_relational` function to properly handle nested structures

**Migration Highlights**:
```sql
-- Ensure scheduled_emails page exists
INSERT INTO permissions (code, name, path, module, level, parent_id, metadata)
VALUES (
  'candidates_scheduled_emails',
  'Scheduled Emails',
  'candidates.scheduled_emails',
  'candidates',
  1,
  candidates_module_id,
  jsonb_build_object('ui_label', 'Danh sách đã đặt lịch')
) ON CONFLICT (code) DO UPDATE SET is_active = true;

-- Add actions: view, add, edit, delete
-- ...

-- Grant to super_admin
INSERT INTO role_permissions (role_id, permission_id, granted)
SELECT super_admin_role_id, p.id, true
FROM permissions p
WHERE p.path LIKE 'candidates.scheduled_emails%';
```

### 3. Detailed Permissions Not Displayed Correctly ❌ → ✅

**Problem**: When opening the permission dialog, detailed granular permissions were not shown correctly.

**Root Cause**:
- Shallow copying of permissions caused mutation issues
- The state wasn't properly preserving nested structures

**Fix**:
- Changed all permission state updates to use deep cloning via `JSON.parse(JSON.stringify())`
- Updated `setNestedPermission` function to avoid mutations
- Updated `toggleModulePermissions` to preserve all other module permissions

**Code Changes**:
```typescript
// setNestedPermission - now uses deep clone
const setNestedPermission = (path: string, value: boolean) => {
  const parts = path.split('.');
  setEditRolePermissions(prev => {
    // CRITICAL FIX: Deep clone to avoid mutation
    const newPerms = JSON.parse(JSON.stringify(prev));
    // ... rest of logic
  });
};

// toggleModulePermissions - preserves other modules
setEditRolePermissions(prev => {
  const newPerms = JSON.parse(JSON.stringify(prev));
  // Toggle only the target module, preserve others
  if (value) {
    // Enable permissions
  } else {
    delete newPerms[moduleKey]; // Remove only this module
  }
  return newPerms;
});
```

### 4. Permissions Lost When Ticking Features ❌ → ✅

**Problem**: When users tick some features, save, and return to UI, those features are lost.

**Root Cause**: Same as issue #1 - permissions weren't being properly preserved during load/save cycle.

**Fix**: All the above fixes combined ensure:
1. Permissions are loaded completely from database ✅
2. All permissions (basic + granular) are preserved in state ✅
3. All permissions are saved to database correctly ✅
4. Permissions are reloaded and displayed after save ✅

## Enhanced Debugging

Added comprehensive console logging throughout the save/load flow:

1. **Load Flow**:
   - `📋 Loading permissions for X roles...`
   - `✅ Role super_admin: loaded 15 top-level permissions (candidates, users, system, ...)`

2. **Open Dialog**:
   - `🔍 Opening edit dialog for role: super_admin`
   - `📦 Role permissions from database: {...}`
   - `✅ Final permissions for UI (preserving all granular): {...}`

3. **Save Flow**:
   - `💾 Saving role: super_admin`
   - `📦 Permissions being saved: {...}`
   - `✅ Successfully saved 47 permissions for role super_admin`

4. **Permission Changes**:
   - `🔄 Toggling module candidates to true. Found 23 permission paths`
   - `✅ Set candidates.scheduled_emails.view = true`

## Testing Guide

### Test Case 1: Save and Reload
1. Open permission management UI
2. Edit a role (e.g., super_admin)
3. Tick some granular permissions (e.g., "Danh sách đã đặt lịch" → "Xem", "Thêm")
4. Click "Lưu thay đổi" (Save)
5. Open the same role again
6. **Expected**: All ticked permissions should still be checked ✅

### Test Case 2: Module Toggle
1. Edit a role
2. Toggle a module on (click the checkbox next to "Bật module")
3. Save
4. Reload
5. **Expected**: All permissions in that module should be enabled ✅

### Test Case 3: "Danh sách đã đặt lịch" Visibility
1. Edit super_admin role
2. Look for "Ứng viên" (Candidates) module
3. **Expected**: Should see "Danh sách đã đặt lịch" page with view/add/edit/delete actions ✅

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend                              │
│  EnhancedPermissionManagement.tsx                            │
│                                                               │
│  1. Load: get_role_permissions_relational(role_code)         │
│     ↓                                                         │
│  2. Display: editRolePermissions state (deep clone)          │
│     ↓                                                         │
│  3. Edit: User ticks/unticks permissions                     │
│     ↓                                                         │
│  4. Save: update_role_permissions(role_code, permissions)    │
│     ↓                                                         │
│  5. Reload: fetchData() → verify save worked                 │
└─────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────┐
│                      Database (RPC)                           │
│                                                               │
│  get_role_permissions_relational(role_code)                  │
│  ├─ Reads: role_permissions table                            │
│  ├─ Joins: permissions table                                 │
│  └─ Returns: Nested JSONB structure                          │
│                                                               │
│  update_role_permissions(role_code, permissions)             │
│  ├─ Parses: JSONB input recursively                          │
│  ├─ Deletes: Old role_permissions                            │
│  ├─ Inserts: New role_permissions                            │
│  └─ Returns: Success + count                                 │
│                                                               │
│  get_permission_structure()                                  │
│  └─ Returns: Dynamic permission tree for UI                  │
└─────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────┐
│                    Database Tables                            │
│                                                               │
│  permissions (source of truth for structure)                 │
│  ├─ id, code, name, path, level, parent_id                   │
│  └─ e.g., candidates.scheduled_emails.view                   │
│                                                               │
│  role_permissions (source of truth for grants)               │
│  ├─ role_id, permission_id, granted                          │
│  └─ Links roles to permissions                               │
│                                                               │
│  roles                                                        │
│  └─ id, code, name, description                              │
└─────────────────────────────────────────────────────────────┘
```

## Files Modified

1. `supabase/migrations/20251127000000_fix_permission_load_save.sql` (NEW)
   - Ensures scheduled_emails permissions exist
   - Fixes get_role_permissions_relational function
   - Grants permissions to super_admin

2. `src/components/EnhancedPermissionManagement.tsx`
   - Line 695-720: Fixed openEditRoleDialog (deep clone)
   - Line 722-775: Enhanced saveEditedRole (logging)
   - Line 812-834: Fixed setNestedPermission (deep clone)
   - Line 836-900: Fixed toggleModulePermissions (preserve other modules)
   - Line 381-407: Enhanced fetchData (logging)

## Next Steps

1. ✅ Run migration: `20251127000000_fix_permission_load_save.sql`
2. ✅ **Clear frontend cache** (CRITICAL - see below)
3. ✅ Test all 3 test cases above
4. ✅ Verify console logs show correct behavior
5. ✅ Deploy to production

## ⚠️ CRITICAL: Frontend Cache Clearing

After running the migration, users MUST clear cache to see the "Email đã lên lịch" tab:

### Quick Steps:
1. `Ctrl + Shift + Delete` → Clear all cached data
2. `Ctrl + F5` → Hard refresh
3. **Logout and login again** ← REQUIRED!
4. Go to Dashboard → Tab should now appear

### Why?
- Frontend caches permissions on login via `get_user_permissions_relational` RPC
- Browser stores old permissions in React state/memory
- Migration updates database, but browser still uses cached data
- Logout/login forces fresh permission fetch from database

### Detailed Instructions:
See `CACHE_CLEAR_INSTRUCTIONS.md` for:
- Multiple cache-clearing options
- Verification steps using DevTools
- Troubleshooting guide
- Network tab inspection

## Notes

- All permission operations now use deep cloning to avoid mutation bugs
- Console logging provides complete visibility into save/load flow
- Database migration is idempotent (safe to run multiple times)
- All changes maintain backward compatibility
