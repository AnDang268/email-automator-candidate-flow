# feat: Migrate permissions to relational system with email automation support

## 🎯 Summary

This PR migrates the permission system from JSONB-only to a **hybrid relational + JSONB system** with full support for nested permissions, specifically enabling the **Email Automation** feature with proper tab/action permissions.

---

## 🚀 Key Changes

### **1. Enhanced Relational Permission Schema**
- ✅ Added hierarchical structure: `parent_id`, `path`, `level`, `metadata`
- ✅ Support for nested permissions (e.g., `email_automation.scheduled.view`)
- ✅ Added `granted` column to `role_permissions` for explicit grant/deny
- ✅ Performance indexes for fast lookups

### **2. Email Automation Permissions (Priority Fix)**
Now properly separates Email Automation from Email Templates:

| Permission | UI Type | Location |
|-----------|---------|----------|
| `email_automation.scheduled.view` | TAB | Dashboard > "Email đã đặt lịch" |
| `email_automation.scheduled.add` | ACTION | Dashboard > "Đặt lịch" button |
| `email_automation.worker.view` | TAB | Email Config > "Scheduled Email Worker" |
| `email_automation.worker.edit` | ACTION | Email Config > Edit settings |

### **3. Database Functions**
- ✅ `get_user_permissions_relational()` - Returns nested JSONB from relational tables
- ✅ `sync_role_permissions_recursive()` - Handles nested permission sync
- ✅ `rebuild_role_permissions_jsonb()` - 2-way sync for backward compatibility
- ✅ `update_role_permissions_from_jsonb()` - Updates both JSONB + relational

### **4. Frontend Updates**
- ✅ `usePermissions.tsx`: Prioritizes relational tables, falls back to JSONB
- ✅ `EnhancedPermissionManagement.tsx`: Uses RPC for updates
- ✅ `EmailConfig.tsx`: Fixed to check `email_automation.worker.view`
- ✅ Added nested permission support

### **5. Auto-Grant to Admin Roles**
Email automation permissions automatically granted to: `super_admin`, `hr_admin`, `admin`

### **6. Documentation & Debug Tools**
- 📋 `PERMISSION_STRUCTURE.md` - Complete permission hierarchy
- 🔍 `HOW_TO_DEBUG_PERMISSIONS.md` - Step-by-step troubleshooting

---

## 📦 Files Changed

**Migrations (5):**
- `20251123000002_enhance_relational_permissions.sql`
- `20251123000003_create_permission_rpc_functions.sql`
- `20251123000004_grant_email_automation_to_admin.sql`
- `20251123000005_add_permission_ui_metadata.sql`
- `20251123000006_debug_and_verify_permissions.sql`

**Frontend (3):**
- `src/hooks/usePermissions.tsx`
- `src/components/EnhancedPermissionManagement.tsx`
- `src/pages/EmailConfig.tsx`

**Documentation (3):**
- `PERMISSION_STRUCTURE.md`
- `HOW_TO_DEBUG_PERMISSIONS.md`
- `PR_DESCRIPTION.md`

---

## 🧪 Test Plan

1. **Dashboard Tab:** Navigate to Dashboard → Tab "Email đã đặt lịch" visible
2. **Email Config Tab:** Navigate to Email Config → Tab "Scheduled Email Worker" visible
3. **Console:** `can.viewEmailAutomation()` returns `true`
4. **Migration Output:** Shows "✅ Email automation permissions: 6"

---

## ✅ Backward Compatible

- No breaking changes
- Existing JSONB still works
- Automatic fallback

Copy this to GitHub PR description!
