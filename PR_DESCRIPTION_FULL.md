# Pull Request: Fix Granular Permissions Display and vote_show Visibility Issues

## 🎯 Tóm tắt

Pull request này fix các issues về hiển thị phân quyền chi tiết (granular permissions) và vote_show permissions:

1. ✅ **Granular permissions table không hiển thị** - Đã fix conditional rendering
2. ✅ **vote_show bị mất khỏi UI** - Tạm thời add vào basic permissions
3. ✅ **Missing action-level permissions** - Đã thêm đầy đủ level 2 actions
4. ✅ **Duplicate vote_show modules** - Đã cleanup 11 entries duplicate
5. ✅ **Malformed 2-level permissions** - Đã deactivate 8 permissions sai format
6. ✅ **Production deployment guide** - Đã thêm scripts và docs

---

## 📝 Chi tiết thay đổi

### 1. Frontend Changes

**File**: `src/components/EnhancedPermissionManagement.tsx`

**Changes**:
- ✅ Removed conditional rendering cho granular permissions table (line ~1803)
- ✅ Added `vote_show` to `BASIC_MODULES` array temporarily (line 271)

**Lý do**:
- Table bị ẩn khi `hasAnyPermission` = false
- vote_show cần visible trong khi RPC `get_permission_structure()` đang broken

### 2. Database Migrations

**File**: `supabase/migrations/20251204000000_add_granular_permission_actions.sql`

**Adds level 2 (action) permissions**:
- `candidates.scheduled_emails.{view, add, edit, delete}`
- `vote_show.dashboard.{view, edit}`
- `vote_show.results.{view, export}`
- `email_automation.worker.{view, edit}`

**Lý do**: RPC `get_permission_structure()` cần actions (level 2) để build tree đúng

### 3. Cleanup Scripts

**Files created**:
- ✅ `RUN_THIS_TO_FIX_GRANULAR_PERMISSIONS.sql` - All-in-one fix script
- ✅ `CLEANUP_VOTE_SHOW_PERMISSIONS.sql` - Deactivate 11 duplicate vote_show modules
- ✅ `FIX_MALFORMED_PERMISSIONS.sql` - Deactivate 8 malformed 2-level permissions
- ✅ `VERIFY_PERMISSIONS.sql` - Diagnostic queries
- ✅ `DEBUG_UI_NOT_SHOWING.sql` - Troubleshooting queries

### 4. Documentation & Deployment

**Files created**:
- ✅ `PRODUCTION_DEPLOY_STEPS.md` - Step-by-step deployment guide
- ✅ `deploy-to-production.sh` - Automated deployment script
- ✅ `PR_CREATE_INSTRUCTIONS.md` - PR creation guide

---

## 🔧 Technical Details

### Issue #1: Granular Permissions Table Hidden
**Problem**: Table was conditionally rendered only when `hasAnyPermission` was true
**Fix**: Always show table, even when no permissions enabled yet
```typescript
// BEFORE:
{hasAnyPermission && (
  <div className="border rounded-lg overflow-hidden bg-white">

// AFTER:
{/* Always show table */}
<div className="border rounded-lg overflow-hidden bg-white">
```

### Issue #2: Missing Action-Level Permissions
**Problem**: Database had modules (level 0) and pages (level 1) but missing actions (level 2)
**Fix**: Migration adds all required level 2 permissions with proper parent_id relationships

### Issue #3: vote_show Duplicates
**Problem**: 12 level 0 entries for vote_show instead of 1
**Fix**: Script deactivates 11 incorrect entries, keeps only `vote_show` (code: `vote_show`)

### Issue #4: Malformed 2-Level Permissions
**Problem**: 8 permissions with paths like `module.action` instead of `module.page.action`
**Fix**: Script deactivates these malformed entries:
- `candidates.{add, delete, edit, view}`
- `email_automation.{add, delete, edit, view}`

---

## ⚠️ Known Issues (Ongoing)

### RPC `get_permission_structure()` Still Returns Empty
**Status**: 🔴 Not fixed in this PR
**Details**: Despite correct database structure (modules → pages → actions with proper parent_ids), the RPC function returns `{}`
**Workaround**: vote_show temporarily added to BASIC_MODULES
**Next steps**: Investigate RPC function logic in separate task

---

## 🧪 Testing Steps

### 1. After Merge - Run Database Scripts
```sql
-- Option 1: Run all-in-one script
\i RUN_THIS_TO_FIX_GRANULAR_PERMISSIONS.sql

-- Option 2: Run individually
\i CLEANUP_VOTE_SHOW_PERMISSIONS.sql
\i FIX_MALFORMED_PERMISSIONS.sql
\i supabase/migrations/20251204000000_add_granular_permission_actions.sql
```

### 2. Verify Database
```sql
\i VERIFY_PERMISSIONS.sql
```

**Expected results**:
- ✅ vote_show has 1 active level 0 entry (not 12)
- ✅ No malformed 2-level permissions active
- ✅ Action permissions exist for scheduled_emails, dashboard, results, worker

### 3. Deploy Frontend
```bash
# Run deployment script
bash deploy-to-production.sh

# Or manually
npm install
npm run build
pm2 restart email-automator
```

### 4. Test UI
1. Go to **Quản lý phân quyền** → Edit **super_admin**
2. Switch to **"Chi tiết"** tab
3. Verify:
   - ✅ **Phân quyền cơ bản** section shows `vote_show`
   - ✅ **Phân quyền chi tiết theo Pages & Tabs** section is visible (not hidden)
   - ✅ Can check/uncheck vote_show in basic permissions
   - ✅ Changes save successfully

---

## 📊 Commits Included

1. `8de02aa` - fix: Display granular permissions table even when no permissions are enabled
2. `a2e8526` - feat: Add granular permission actions for Pages & Tabs display
3. `a0fbc48` - docs: Add verification query for granular permissions
4. `473924c` - fix: Remove vote_show from basic permissions - it has granular structure
5. `8fd5589` - docs: Add PR creation instructions
6. `1edfd17` - fix: Add cleanup script for vote_show duplicate level 0 permissions
7. `1788cba` - debug: Add diagnostic queries for UI not showing granular permissions
8. `fb4ea77` - fix: Add script to deactivate malformed 2-level permissions breaking RPC
9. `c517424` - temp: Add vote_show back to basic permissions until RPC is fixed
10. `233053d` - docs: Add production deployment guide and script

---

## 🚀 Deployment Checklist

- [ ] Merge PR
- [ ] Run database cleanup scripts
- [ ] Verify database structure
- [ ] Deploy frontend (pull + build + restart)
- [ ] Clear browser cache
- [ ] Test permissions UI
- [ ] Verify vote_show is visible
- [ ] Test permission grants/revokes
- [ ] Monitor for errors

---

## 📚 Related Files

**Modified**:
- `src/components/EnhancedPermissionManagement.tsx`

**Created**:
- `supabase/migrations/20251204000000_add_granular_permission_actions.sql`
- `RUN_THIS_TO_FIX_GRANULAR_PERMISSIONS.sql`
- `CLEANUP_VOTE_SHOW_PERMISSIONS.sql`
- `FIX_MALFORMED_PERMISSIONS.sql`
- `VERIFY_PERMISSIONS.sql`
- `DEBUG_UI_NOT_SHOWING.sql`
- `PRODUCTION_DEPLOY_STEPS.md`
- `deploy-to-production.sh`
- `PR_CREATE_INSTRUCTIONS.md`

---

## 💡 Future Work

1. **Fix `get_permission_structure()` RPC** - Investigate why it returns empty
2. **Move vote_show back to granular** - Once RPC is fixed
3. **Worker Settings tab** - Ensure it displays after permissions granted
4. **Permission structure audit** - Review all modules for consistency

---

## ✅ Review Checklist

- [x] Code changes tested locally
- [x] Database scripts verified
- [x] No breaking changes to existing permissions
- [x] Deployment guide provided
- [x] Known issues documented
- [x] Rollback plan available (revert commits)

---

**Branch**: `claude/fix-permission-display-01MrVybnSawd64DUeVy8Uunm`
**Base**: `main`
**Type**: Bug fix + Database cleanup + Documentation
**Impact**: High - Affects permission management UI and database structure
