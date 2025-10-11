# 🚨 Quick Fix for 406/400 Errors

## 📊 Error Analysis from Console

**Errors seen:**
```
❌ 406 (Not Acceptable) - gfsokdunlgahmjdarwaf.i_active_provider
❌ 400 (Bad Request) - gfsokdunlgahmjdarwaf.lectcount%28*%29
```

**Root causes found:**
1. User not authenticated
2. Malformed queries in AI Provider Service

---

## ✅ IMMEDIATE FIXES

### Fix #1: LOGIN FIRST (MOST IMPORTANT)

**Step 1: Check if you're logged in**
```javascript
// Open browser console (F12)
const { data: { user } } = await supabase.auth.getUser();
console.log('User:', user ? user.email : 'NOT LOGGED IN');
```

**If `NOT LOGGED IN`:**
1. Go to: https://hrflow.kienthanhtin.com
2. Click "Login" / "Đăng nhập"
3. Enter credentials
4. After login → Go back to `/system-admin`
5. → All 406/400 errors will be fixed!

---

### Fix #2: Query Issues in AIProviderService

**Issue found in Line 232:**
```typescript
.like('key', 'ai.%.enabled')
.eq('category', 'ai'),  // ← Potential conflict
```

**Problem:**
- LIKE pattern matching with wildcards
- Combined with `.eq()` filter
- May return empty results

**Quick fix:**

```typescript
// BEFORE (Line 229-233)
supabase
  .from('app_config')
  .select('key, value')
  .like('key', 'ai.%.enabled')
  .eq('category', 'ai'),

// AFTER
supabase
  .from('app_config')
  .select('key, value')
  .ilike('key', 'ai.%.enabled'), // Remove .eq('category', 'ai')
```

---

## 🔧 APPLY FIXES

### Method 1: Manual Login (DO THIS FIRST)

1. ✅ Go to homepage
2. ✅ Login with credentials
3. ✅ Return to /system-admin
4. ✅ Refresh page (Ctrl+R)
5. ✅ Check console - errors should be gone

---

### Method 2: Fix Code (If login doesn't help)

**File:** `src/services/aiProviderService.ts`

**Line 229-233, change to:**
```typescript
const featuresResult = await supabase
  .from('app_config')
  .select('key, value')
  .ilike('key', 'ai.%.enabled');
// Removed: .eq('category', 'ai')
```

**Reason:**
- `.like()` + `.eq()` combination may cause conflicts
- `.ilike()` is case-insensitive, more reliable
- Removing category filter simplifies query

---

## 🎯 VERIFICATION STEPS

### After Login:

1. **Hard refresh:** Ctrl+Shift+R
2. **Check console:** Should see no 406/400 errors
3. **Check network tab:** All requests should return 200
4. **Check page:** Should load correctly without "Đã xảy ra lỗi"

### If still errors:

Run this in console:
```javascript
// Test app_config query
const { data, error } = await supabase
  .from('app_config')
  .select('*')
  .limit(1);

console.log('Test result:', { data, error });
```

**Expected:** `data` has results, `error` is `null`

**If error:** RLS policies may need adjustment

---

## 📋 CHECKLIST

- [ ] Login to production site
- [ ] Clear browser cache
- [ ] Hard refresh (Ctrl+Shift+R)
- [ ] Check console for errors
- [ ] Verify network tab (no 406/400)
- [ ] Test page functionality

If all checks pass → ✅ FIXED!

If still errors → Check code fixes below

---

## 🔍 TECHNICAL DETAILS

### Why 406 Error?

**406 = Not Acceptable**

Possible causes:
1. ✅ User not authenticated (MOST LIKELY)
2. ✅ Malformed query with LIKE + EQ
3. Request headers not matching server expectations
4. RLS policy rejecting request

### Why 400 Error?

**400 = Bad Request**

`lectcount%28*%29` = URL-encoded `select=count(*)`

Possible causes:
1. Query syntax error
2. Function `count(*)` not properly formatted
3. Missing SELECT clause
4. RLS policy blocking query

---

## 💡 PREVENTION

### For Future:

1. **Add auth guard:**
```typescript
// In SystemAdmin.tsx
const { user, loading } = useAuth();

if (loading) return <Loading />;
if (!user) return <Navigate to="/login" />;
```

2. **Simplify queries:**
```typescript
// Avoid combining LIKE + EQ
// Use ILIKE for case-insensitive
// Test queries in Supabase SQL Editor first
```

3. **Better error handling:**
```typescript
try {
  const result = await query();
} catch (error) {
  if (error.code === '401') {
    // Redirect to login
    navigate('/login');
  }
  console.error('Query failed:', error);
}
```

---

## 📞 SUPPORT

If fixes don't work:

1. **Check auth status:** `localStorage.getItem('sb-gfsokdunlgahmjdarwaf-auth-token')`
2. **Check Supabase logs:** Dashboard → Logs → Database
3. **Check network tab:** Look for failing requests
4. **Create GitHub issue:** Include screenshots + console logs

---

**Date:** 2025-10-11
**Status:** ⚠️ Requires Login + Optional Code Fix
**Priority:** 🔥 HIGH - Blocking production access
