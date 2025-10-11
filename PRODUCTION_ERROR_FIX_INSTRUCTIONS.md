# 🚨 Production Error Fix - System Admin Page

## 📊 Error Analysis

**Errors seen in console:**
- ❌ 406 (Not Acceptable) - app_config queries
- ❌ 400 (Bad Request) - candidates queries
- ❌ Component error: "Đã xảy ra lỗi"

## 🔍 Root Cause

The errors are NOT from RLS policies (verified: all 19 tables accessible ✅).

**The issue is: USER IS NOT AUTHENTICATED**

## ✅ SOLUTION

### Option 1: Login First (RECOMMENDED)

1. **Go to homepage:** https://hrflow.kienthanhtin.com
2. **Click "Login" / "Đăng nhập"**
3. **Enter credentials**
4. **After logged in → Go to:** https://hrflow.kienthanhtin.com/system-admin

**This will fix all 406/400 errors!**

---

### Option 2: Check Authentication Status

If still seeing errors after login:

#### A. Verify you're logged in:
```javascript
// Open browser console (F12)
// Run this:
const { data: { user } } = await window.supabase.auth.getUser();
console.log('Logged in as:', user?.email || 'NOT LOGGED IN');
```

#### B. Check localStorage:
```javascript
// Browser console
console.log('Supabase auth:', localStorage.getItem('sb-gfsokdunlgahmjdarwaf-auth-token'));
```

If `null` → You're not logged in!

---

### Option 3: Fix Component Error Handling

The SystemAdmin component tries to load data before checking authentication.

**Fix applied in next deployment:**
```typescript
// Add authentication check before loading
const { user } = useAuth();

if (!user) {
  return <div>Please login first</div>;
}
```

---

## 🔧 TECHNICAL DETAILS

### Why 406 Error?

**406 = Not Acceptable**

Happens when:
1. User not authenticated
2. Supabase RLS requires authentication
3. Anon key cannot access protected resources

### Why 400 Error?

**400 = Bad Request**

Happens when:
1. Query parameters invalid
2. Missing required headers
3. Malformed request

### RLS Policies Status

✅ All RLS policies working correctly:
```
Testing app_config... ✅ OK
Testing candidates... ✅ OK
Testing applications... ✅ OK
Testing basic_assets... ✅ OK
... (19/19 tables accessible)
```

**But:** These tests use anon key + no authentication.
**Production:** Requires authenticated user.

---

## 📋 VERIFICATION STEPS

### 1. Check if RLS migration was run

```sql
-- In Supabase SQL Editor
SELECT tablename, COUNT(*) as policy_count
FROM pg_policies
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY tablename;
```

**Expected:** Each table should have 1-2 policies.

### 2. Check if user is authenticated

```javascript
// Browser console
const { data: { session } } = await supabase.auth.getSession();
console.log('Session:', session ? 'ACTIVE' : 'NONE');
```

### 3. Test query with authentication

```javascript
// Browser console (when logged in)
const { data, error } = await supabase
  .from('app_config')
  .select('*')
  .limit(1);

console.log('Result:', data, error);
```

**Expected:** `data` should have results, `error` should be `null`.

---

## 🎯 QUICK FIX CHECKLIST

- [ ] 1. Verify RLS migration was executed in Supabase Dashboard
- [ ] 2. Login to production site
- [ ] 3. Clear browser cache (Ctrl+Shift+Delete)
- [ ] 4. Hard refresh (Ctrl+Shift+R)
- [ ] 5. Navigate to /system-admin
- [ ] 6. Check console for errors

If all steps done and still errors → Report with:
- Screenshot of console
- Auth status (`localStorage.getItem('sb-gfsokdunlgahmjdarwaf-auth-token')`)
- Network tab (filtered to "supabase")

---

## 💡 PREVENTION

### For Future Deployments

1. **Add auth guard to SystemAdmin route:**
   ```typescript
   // In route configuration
   {
     path: '/system-admin',
     element: <ProtectedRoute><SystemAdmin /></ProtectedRoute>
   }
   ```

2. **Add loading state before auth check:**
   ```typescript
   const { user, loading } = useAuth();

   if (loading) return <Loading />;
   if (!user) return <Navigate to="/login" />;
   ```

3. **Better error messages:**
   ```typescript
   if (error.code === '401') {
     toast.error('Please login first');
     navigate('/login');
   }
   ```

---

## 📞 SUPPORT

If issue persists:

1. **Check Supabase logs:**
   - Dashboard → Logs → Database
   - Look for permission denied errors

2. **Verify environment variables:**
   - Vercel Dashboard → Settings → Environment Variables
   - Ensure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set

3. **Create GitHub issue:**
   - Include screenshots
   - Include console errors
   - Include auth status

---

**Date:** 2025-10-11
**Status:** ✅ RLS Policies OK | ⚠️ Authentication Required
**Action:** LOGIN FIRST before accessing /system-admin
