# 🔄 Frontend Cache Clearing Instructions

## Problem
The "Email đã lên lịch" tab is not showing in Dashboard even though:
- ✅ Migration ran successfully
- ✅ Permissions exist in database (`email_automation.scheduled.view`)
- ✅ Permissions granted to `super_admin` role
- ✅ RPC function `get_user_permissions_relational` works correctly

**Root Cause**: Frontend has cached old permissions from before the migration.

---

## Solution: Clear Cache and Force Reload

### Option 1: Full Cache Clear (Recommended)

1. **Open DevTools**: Press `F12` or `Ctrl + Shift + I`

2. **Clear All Cache**:
   - Press `Ctrl + Shift + Delete`
   - Select "All time"
   - Check: ✅ Cached images and files
   - Check: ✅ Cookies and other site data
   - Click "Clear data"

3. **Hard Refresh**:
   - Press `Ctrl + F5` (or `Ctrl + Shift + R`)

4. **Logout and Login**:
   - Go to profile menu → Logout
   - Login again with super_admin credentials

5. **Verify Tab Appears**:
   - Go to Dashboard (/)
   - You should now see: `Ứng viên | Talent Pool | Email đã lên lịch`

---

### Option 2: Quick Cache Clear (Faster)

1. **Open DevTools Console**: Press `F12` → Console tab

2. **Clear localStorage and sessionStorage**:
   ```javascript
   localStorage.clear();
   sessionStorage.clear();
   console.log('✅ Cache cleared');
   ```

3. **Hard Refresh**: `Ctrl + F5`

4. **Logout and Login** again

---

### Option 3: Incognito Window (Testing)

1. Open incognito window: `Ctrl + Shift + N`
2. Login as `super_admin`
3. Go to Dashboard
4. Tab should appear (no old cache)

---

## Verification Steps

### 1. Check Browser Console

After login, open DevTools Console (`F12`) and run:

```javascript
// This should return the permissions object
console.log('Permissions loaded:', window.localStorage);

// Or check if permission exists in session
// (depends on your auth implementation)
```

### 2. Check Network Tab

1. Open DevTools → Network tab
2. Refresh page (`F5`)
3. Look for RPC call: `get_user_permissions_relational`
4. Click on it → Preview tab
5. Should show:
   ```json
   {
     "email_automation": {
       "scheduled": {
         "view": true,
         "add": true,
         "edit": true,
         "delete": true
       }
     }
   }
   ```

### 3. Test Permission Check

Open Console and run:

```javascript
// If using React DevTools, find the usePermissions hook
// Or check the permission context directly

// This should work if permissions loaded correctly:
// can.viewEmailAutomation() should return true
```

---

## Why This Happens

1. **Initial Page Load**: Frontend calls `get_user_permissions_relational` RPC
2. **Result Cached**: Browser caches the permissions in React state/context
3. **Migration Runs**: Database permissions updated
4. **Stale Cache**: Browser still has old permissions in memory/storage
5. **Tab Hidden**: `can.viewEmailAutomation()` returns `false` (old cache)

**Fix**: Force reload of permissions by clearing cache and re-authenticating.

---

## Permanent Solution (Future Enhancement)

Add a "Reload Permissions" button in the UI:

```typescript
// In UserMenu or Settings
const handleReloadPermissions = async () => {
  const { fetchUserPermissions } = usePermissions();
  await fetchUserPermissions();
  toast.success('Permissions reloaded!');
};

<Button onClick={handleReloadPermissions}>
  🔄 Reload Permissions
</Button>
```

This would allow users to manually refresh permissions without full logout/login.

---

## Expected Result

After cache clearing, Dashboard should show:

```
┌─────────────────────────────────────────────┐
│  Dashboard                                  │
├─────────────────────────────────────────────┤
│  [ Ứng viên ] [ Talent Pool ] [ Email đã lên lịch ] │  ← NEW TAB!
├─────────────────────────────────────────────┤
│  (Email automation scheduled list content)  │
└─────────────────────────────────────────────┘
```

✅ Tab visible
✅ Can click and view scheduled emails
✅ Permission check passes: `can.viewEmailAutomation() === true`

---

## Troubleshooting

### Tab Still Not Showing After Cache Clear?

1. **Check Database Permissions**:
   ```sql
   SELECT r.code, p.path, rp.granted
   FROM role_permissions rp
   JOIN roles r ON rp.role_id = r.id
   JOIN permissions p ON rp.permission_id = p.id
   WHERE r.code = 'super_admin'
   AND p.path LIKE 'email_automation.scheduled%';
   ```
   Should return 5 rows with `granted = true`

2. **Check RPC Function Directly**:
   ```sql
   SELECT get_user_permissions_relational('YOUR_USER_ID_HERE');
   ```
   Should include `email_automation.scheduled.view: true`

3. **Check Frontend Hook**:
   - Add console.log in `usePermissions.tsx` line 365
   - Should log: `✅ Loaded permissions from relational tables: {...}`
   - Verify `email_automation` key exists

4. **Check Dashboard Component**:
   - File: `src/pages/Dashboard.tsx` line 616-621
   - Verify: `can.viewEmailAutomation()` is being called
   - Expected: Should return `true` for super_admin

---

## Contact

If tab still not showing after following all steps:
1. Check browser console for errors
2. Verify migration ran successfully (`SELECT COUNT(*) FROM permissions WHERE path LIKE 'email_automation.scheduled%';` → should return 5)
3. Verify user is actually super_admin (`SELECT role_code FROM profiles WHERE id = auth.uid();`)

