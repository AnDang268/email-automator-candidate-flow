# Permission System Fixes - Summary

## Issues Identified

Based on the screenshot provided, two main issues were identified:

1. **Missing "Voting" (Bỏ phiếu) in Basic Permissions Section**:
   - The `vote_show` module was not appearing in the "Phân quyền cơ bản" (Basic Permissions) table

2. **Detailed Permissions Not Loading**:
   - The "Phân quyền chi tiết theo Pages & Tabs" section showed "Đang tải cấu trúc phân quyền..." (Loading permission structure...) but never loaded
   - This was because `vote_show` pages existed but had no actions (view, add, edit, delete)

## Root Causes

1. **Frontend Issue**: `vote_show` was not included in the `BASIC_MODULES` array in `EnhancedPermissionManagement.tsx`

2. **Database Issue**: The migration `20251127000003_create_missing_level0_modules.sql` created:
   - Level 0: `vote_show` module ✅
   - Level 1: `vote_show_dashboard`, `vote_show_results` pages ✅
   - Level 2: **MISSING** - No actions (view, add, edit, delete) for these pages ❌

The `get_permission_structure()` RPC requires at least 3 levels (module.page.action) to return a module. Without level 2 actions, `vote_show` was not returned by the RPC, causing the loading state to hang.

## Changes Made

### 1. Frontend Changes (`src/components/EnhancedPermissionManagement.tsx`)

#### a. Updated Category Labels
```typescript
categoryLabels: Record<string, string> = {
  // ...
  vote_show: 'Bỏ phiếu',  // Changed from 'Vote Show'
  voting: 'Bỏ phiếu',     // Added alias
  // ...
}
```

#### b. Added Modules to BASIC_MODULES
```typescript
const BASIC_MODULES = [
  // ... existing modules ...
  'vote_show',    // Added: appears in BOTH basic and detailed sections
  'candidates'    // Added: appears in BOTH basic and detailed sections
];
```

This allows these modules to appear in **both** sections:
- **Basic Permissions**: For simple permission checks (vote_show.view, vote_show.add, etc.)
- **Detailed Permissions**: For granular control (vote_show.dashboard.view, vote_show.results.export, etc.)

### 2. Database Migrations

#### Migration 1: `20251202000001_add_vote_show_actions.sql`

Creates missing level 2 actions for `vote_show` granular permissions:

**vote_show.dashboard** actions:
- `vote_show.dashboard.view`
- `vote_show.dashboard.add`
- `vote_show.dashboard.edit`
- `vote_show.dashboard.delete`

**vote_show.results** actions:
- `vote_show.results.view`
- `vote_show.results.add`
- `vote_show.results.edit`
- `vote_show.results.delete`
- `vote_show.results.export`

**Basic vote_show** actions (for basic permissions table):
- `vote_show.view`
- `vote_show.add`
- `vote_show.edit`
- `vote_show.delete`

**Grants**: All new permissions automatically granted to `super_admin` role

**Verification**: The migration includes a verification step that calls `get_permission_structure()` and confirms `vote_show` appears in the result.

#### Migration 2: `20251202000002_ensure_all_basic_module_permissions.sql`

Ensures **ALL** modules have basic permissions created:

**Modules covered** (21 total):
1. users
2. applications
3. email_templates
4. email_logs
5. email_automation
6. reports
7. talent_pool
8. system
9. network
10. contracts
11. assets
12. analytics
13. calendar
14. user_resources
15. evaluation
16. routing_templates
17. master_data
18. migrations
19. system_debug
20. vote_show
21. candidates

For each module, creates:
- **Level 0**: Module entry
- **Level 1**: Basic actions (view, add, edit, delete)

**Grants**: All basic permissions granted to `super_admin`

## How to Apply Changes

### 1. Run Database Migrations

The migrations are located in:
- `supabase/migrations/20251202000001_add_vote_show_actions.sql`
- `supabase/migrations/20251202000002_ensure_all_basic_module_permissions.sql`

To apply them:

```bash
# If using Supabase CLI
npx supabase db push

# Or manually run the SQL files in your Supabase dashboard
# Dashboard > SQL Editor > Paste and run each migration
```

### 2. Verify Migrations Succeeded

Check the migration output for these success messages:

From `20251202000001_add_vote_show_actions.sql`:
```
✅ Created actions for vote_show.dashboard
✅ Created actions for vote_show.results
✅ Granted all vote_show actions to super_admin
✅ Created basic vote_show permissions
✅ SUCCESS: vote_show now appears in get_permission_structure()
```

From `20251202000002_ensure_all_basic_module_permissions.sql`:
```
✅ All expected modules exist
✅ Granted N basic permissions to super_admin
```

### 3. Restart the Application

If the application is running, restart it to pick up the frontend changes:

```bash
npm run dev
```

## Testing

### 1. Test Basic Permissions Section

1. Navigate to the Permissions Management page
2. Click on any role to edit
3. In the "Phân quyền cơ bản" (Basic Permissions) table, verify you see:
   - ✅ All 21 modules listed (alphabetically)
   - ✅ "Bỏ phiếu" (vote_show) appears in the list
   - ✅ "Ứng viên" (candidates) appears in the list
   - ✅ Each module has 4 columns: Xem, Thêm, Sửa, Xóa

### 2. Test Detailed Permissions Section

1. In the same role edit dialog, scroll down to "Phân quyền chi tiết theo Pages & Tabs"
2. Verify:
   - ✅ Section no longer shows "Đang tải cấu trúc phân quyền..."
   - ✅ "Bỏ phiếu" (vote_show) module appears with:
     - Dashboard page (with view, add, edit, delete actions)
     - Results page (with view, add, edit, delete, export actions)
   - ✅ Other modules with granular permissions appear (candidates, email_automation, etc.)

### 3. Test Module Toggle

1. In the detailed permissions section, find "Bỏ phiếu"
2. Click the "Bật module (chọn tất cả)" checkbox
3. Verify:
   - ✅ All permissions for all pages are checked
   - ✅ The table expands to show all actions
4. Uncheck the checkbox
5. Verify:
   - ✅ All permissions are unchecked

### 4. Test Saving Permissions

1. Make changes to both basic and detailed permissions for vote_show
2. Click "Lưu thay đổi" (Save changes)
3. Verify:
   - ✅ Success toast appears
   - ✅ No errors in console
4. Refresh the page and open the same role
5. Verify:
   - ✅ All changes were persisted

## Expected Results After Fixes

### Basic Permissions Section
Should display all 21 modules in a table with checkboxes for view/add/edit/delete:

| Chức năng | Xem | Thêm | Sửa | Xóa | Tất cả |
|-----------|-----|------|-----|-----|--------|
| Analytics (Thống kê) | ☐ | ☐ | ☐ | ☐ | Chọn hết |
| Applications (Đơn ứng tuyển) | ☑ | ☐ | ☐ | ☐ | Bỏ hết |
| Assets (Tài sản) | ☐ | ☐ | ☐ | ☐ | Chọn hết |
| **Bỏ phiếu (vote_show)** | ☐ | ☐ | ☐ | ☐ | Chọn hết |
| ... (and so on for all 21 modules)

### Detailed Permissions Section
Should display modules with granular structure:

**Bỏ phiếu** (with toggle checkbox)
| Page / Tab | Xem | Thêm | Sửa | Xóa | Khác |
|------------|-----|------|-----|-----|------|
| Dashboard | ☐ | ☐ | ☐ | ☐ | |
| Kết quả | ☐ | ☐ | ☐ | ☐ | ☐ Export |

**Ứng viên** (Candidates)
| Page / Tab | Xem | Thêm | Sửa | Xóa | Khác |
|------------|-----|------|-----|-----|------|
| Email đã lên lịch | ☐ | ☐ | ☐ | ☐ | |

## Architecture Notes

### Dual Permission Structure

Some modules (vote_show, candidates) now have **BOTH**:

1. **Basic permissions** (2 levels):
   - `vote_show` (module)
   - `vote_show.view` (action)
   - `vote_show.add` (action)
   - etc.

2. **Granular permissions** (3+ levels):
   - `vote_show` (module)
   - `vote_show.dashboard` (page)
   - `vote_show.dashboard.view` (action)
   - etc.

This provides flexibility:
- **Frontend code** can use simple checks: `can.viewVoteShow()` → checks `vote_show.view`
- **Advanced features** can use granular checks: `can.viewVoteShowDashboard()` → checks `vote_show.dashboard.view`
- **Permission UI** can configure both basic (quick setup) and granular (fine-tuned control)

### RPC Function Behavior

`get_permission_structure()` returns **ONLY** modules with granular structure (3+ levels):
- ✅ Returns: `vote_show`, `candidates`, `email_automation` (if they have pages with actions)
- ❌ Excludes: `users`, `assets`, `reports` (only have basic 2-level structure)

This is by design to separate basic permissions (shown in basic table) from granular permissions (shown in detailed table).

## Troubleshooting

### Issue: "Đang tải cấu trúc phân quyền..." still showing

**Cause**: Migration `20251202000001` not applied or failed

**Solution**:
1. Check migration was run successfully
2. Verify in database: `SELECT * FROM permissions WHERE module = 'vote_show' AND level = 2;`
3. Should see actions like `vote_show.dashboard.view`, etc.

### Issue: vote_show not appearing in basic permissions

**Cause**: Frontend code not updated or module missing from database

**Solution**:
1. Verify frontend changes were applied (check `BASIC_MODULES` array)
2. Run migration `20251202000002` to create basic permissions
3. Clear browser cache and reload

### Issue: Permissions not saving

**Cause**: RPC function `update_role_permissions` might have issues

**Solution**:
1. Check browser console for errors
2. Check Supabase logs for RPC errors
3. Verify role has permission to update permissions

## Files Modified

### Frontend
- `src/components/EnhancedPermissionManagement.tsx`
  - Added `vote_show` to `categoryLabels`
  - Added `vote_show` and `candidates` to `BASIC_MODULES`
  - Updated comments for clarity

### Database Migrations
- `supabase/migrations/20251202000001_add_vote_show_actions.sql` (NEW)
  - Creates level 2 actions for vote_show.dashboard
  - Creates level 2 actions for vote_show.results
  - Creates basic vote_show permissions
  - Grants all to super_admin
  - Includes verification

- `supabase/migrations/20251202000002_ensure_all_basic_module_permissions.sql` (NEW)
  - Creates level 0 modules for all 21 modules
  - Creates level 1 basic actions for all modules
  - Grants all to super_admin
  - Includes verification

## Next Steps

After applying these fixes:

1. ✅ Test the permission UI thoroughly
2. ✅ Verify all modules appear in both sections as expected
3. ✅ Test permission saving and loading
4. ✅ Test with different roles (not just super_admin)
5. ✅ Deploy to staging environment
6. ✅ Get user acceptance testing
7. ✅ Deploy to production

## Related Documentation

- `PERMISSION_ISSUES_CHECKLIST.md` - Original issues identified
- `DYNAMIC_PERMISSION_DESIGN.md` - Architecture documentation
- `PERMISSION_UI_SYNC_ANALYSIS.md` - Permission system analysis
