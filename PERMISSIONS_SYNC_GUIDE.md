# Permissions Management Synchronization Guide

## Overview

This document explains the changes made to the permissions management system to sync JSONB-based permissions with relational database tables.

## Changes Made

### 1. UI Improvements

#### Added "Select All" Functionality to Basic Permissions Table
- **File**: `src/components/EnhancedPermissionManagement.tsx`
- **Change**: Added checkboxes in column headers to select all permissions of a specific type (view, add, edit, delete) for all basic permission categories
- **Benefit**: Makes it easier to grant or revoke all permissions of a specific type at once

### 2. Database Migrations

#### Migration 1: Sync JSONB to Relational Tables
- **File**: `supabase/migrations/20251123000000_sync_jsonb_to_relational_permissions.sql`
- **Purpose**: Synchronize JSONB permissions from `roles.permissions` column to relational tables
- **Features**:
  - Populates `permissions` table with all permission categories and actions
  - Adds granular Vote Show permissions (dashboard, results, admin tabs, analytics)
  - Creates `sync_role_permissions_from_jsonb()` function to sync existing data
  - Creates trigger to keep JSONB and relational tables in sync
  - Creates `role_permissions_view` for easy inspection
  - Creates `get_user_permissions_relational()` function for future use

**Tables Affected**:
- `permissions` - Stores all permission definitions
- `role_permissions` - Junction table linking roles to permissions
- `user_permissions` - User-specific permission overrides

#### Migration 2: Fix Email Automation & Category Permissions
- **File**: `supabase/migrations/20251123000001_fix_email_automation_permissions.sql`
- **Purpose**: Ensure all roles have proper permissions for scheduled emails and all feature tabs
- **Permissions Added/Fixed**:
  - `email_automation` - For "Email đã đặt lịch" tab visibility
  - `routing_templates` - For routing templates feature
  - `master_data` - For master data management
  - `analytics` - For analytics dashboard
  - `evaluation` - For candidate evaluation
  - `calendar` - For calendar features
  - `vote_show` - Granular permissions for dashboard, results, admin tabs

## How to Apply Migrations

### Option 1: Supabase Dashboard (Recommended)
1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Open each migration file:
   - `supabase/migrations/20251123000000_sync_jsonb_to_relational_permissions.sql`
   - `supabase/migrations/20251123000001_fix_email_automation_permissions.sql`
4. Copy the contents and run them in order

### Option 2: Supabase CLI
```bash
# Install Supabase CLI (if not already installed)
npm install -g supabase

# Apply migrations
npx supabase db push
```

## Expected Results

After applying the migrations:

### 1. Scheduled Email Tab Visibility
- ✅ "Email đã đặt lịch" tab should appear in Dashboard for users with `email_automation.view` permission
- ✅ "Scheduled Email Worker" tab should appear in Email Config for admins

### 2. Category Tabs Visibility
- ✅ All category tabs (Analytics, Evaluation, Calendar, etc.) should load based on permissions
- ✅ Vote Show admin tabs (Settings, Judges, Acts, Categories) should be accessible with proper permissions

### 3. Permission Management
- ✅ Easier to manage permissions with "Select All" checkboxes
- ✅ Permissions are synced between JSONB and relational tables
- ✅ Changes to `roles.permissions` automatically update `role_permissions` table

## Permission Structure

### Resource-Based Permissions (Flat) - SYNCED to Relational Tables
```json
{
  "candidates": {"view": true, "add": true, "edit": true, "delete": true},
  "email_automation": {"view": true, "add": true, "edit": true, "delete": false}
}
```

These simple permissions are automatically synced to the `role_permissions` table.

### Granular Permissions (Nested - Vote Show) - JSONB ONLY
```json
{
  "vote_show": {
    "view": true,
    "dashboard": {"view": true},
    "results": {"view": true, "export": true},
    "admin": {
      "view": true,
      "settings": {"view": true, "edit": true},
      "judges": {"view": true, "add": true, "edit": true, "delete": true, "invite": true},
      "acts": {"view": true, "add": true, "edit": true, "delete": true, "reorder": true},
      "categories": {"view": true, "add": true, "edit": true, "delete": true}
    },
    "analytics": {"view": true, "export": true}
  }
}
```

**Important Notes**:
- **Nested permissions** (like `vote_show.dashboard.view`, `vote_show.admin.judges.add`) remain **JSONB-only**
- The sync function **skips nested objects** to avoid complexity
- These granular permissions are checked using the `can.check('vote_show.dashboard.view')` method in `usePermissions.tsx`
- Only the top-level boolean values (like `vote_show.view`) are synced to relational tables

## Role Permission Defaults

After migration, these are the default permissions:

### Super Admin
- ✅ Full access to all features
- ✅ All email_automation permissions
- ✅ All analytics, evaluation, calendar permissions
- ✅ All Vote Show permissions (including admin tabs)

### HR Admin
- ✅ email_automation: view, add, edit (no delete)
- ✅ analytics: view, export
- ✅ evaluation: view, add, edit, export (no delete)
- ✅ calendar: view, add, edit (no delete)
- ✅ Vote Show: full access including admin tabs

### HR Staff
- ✅ email_automation: view, add, edit (no delete)
- ✅ analytics: view only
- ✅ evaluation: view, add, edit (no delete, no export)
- ✅ calendar: view, add, edit (no delete)
- ✅ Vote Show: dashboard and results view only

### Regular User
- ✅ vote_show.dashboard: view only
- ❌ No email_automation access
- ❌ No other advanced features

## Verification Steps

After applying migrations:

1. **Check Permission Sync**:
```sql
-- View all role permissions
SELECT * FROM role_permissions_view;

-- Check a specific role
SELECT * FROM role_permissions_view WHERE role_code = 'hr_admin';
```

2. **Test UI**:
- Log in as HR Admin
- Check if "Email đã đặt lịch" tab appears in Dashboard
- Go to Email Config and check if "Scheduled Email Worker" tab appears
- Check Vote Show admin tabs visibility

3. **Edit Permissions**:
- Go to Users → Roles tab
- Edit a role's permissions
- Verify that both JSONB and relational tables are updated

## Troubleshooting

### "Email đã đặt lịch" tab not visible
- Check user's role permissions: `SELECT permissions FROM roles WHERE code = 'your_role';`
- Ensure `email_automation.view` is `true`
- Re-apply migration: `20251123000001_fix_email_automation_permissions.sql`

### Category tabs not loading
- Check if permissions are set for: `analytics`, `evaluation`, `calendar`, `master_data`
- Verify in browser console for permission errors
- Check usePermissions hook in browser DevTools

### Changes not reflected
- Clear browser cache
- Check if trigger is enabled: `SELECT * FROM pg_trigger WHERE tgname = 'sync_permissions_trigger';`
- Manually run sync: `SELECT sync_role_permissions_from_jsonb();`

## Future Improvements

### Phase 1: Dual System (Current)
- ✅ JSONB remains primary source
- ✅ Relational tables kept in sync via trigger
- ✅ Both systems available for querying

### Phase 2: Gradual Migration (Optional)
- Update `usePermissions` hook to support both sources
- Add feature flag to switch between JSONB and relational
- Test thoroughly before switching

### Phase 3: Full Migration (Future)
- Remove JSONB column dependency
- Use only relational tables
- Improved query performance
- Better permission auditing

## Support

For issues or questions:
1. Check migration logs for errors
2. Verify RLS policies on permission tables
3. Check browser console for permission errors
4. Review this guide's troubleshooting section

## Files Modified

1. `src/components/EnhancedPermissionManagement.tsx` - Added "Select All" functionality
2. `supabase/migrations/20251123000000_sync_jsonb_to_relational_permissions.sql` - Sync migration
3. `supabase/migrations/20251123000001_fix_email_automation_permissions.sql` - Fix permissions
4. `PERMISSIONS_SYNC_GUIDE.md` - This documentation

---

**Created**: 2025-11-23
**Version**: 1.0.0
**Status**: Ready for deployment
