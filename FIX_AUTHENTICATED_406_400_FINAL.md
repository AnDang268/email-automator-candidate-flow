# 🚨 FINAL FIX: 406/400 Errors for Authenticated Users

## 📊 Problem Confirmed

**You ARE logged in, but still getting errors:**
```
❌ GET 406 (Not Acceptable) - app_config
❌ HEAD 400 (Bad Request) - candidates
❌ POST 403 (Forbidden) - logout
❌ Page showing: "Đã xảy ra lỗi"
```

**Root Cause:** RLS policies không được apply đúng cho `authenticated` role!

---

## ✅ SOLUTION: Apply New Migration

### 🔥 URGENT: Run This Migration NOW

#### Step 1: Open Supabase SQL Editor
```
https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql/new
```

#### Step 2: Copy Migration File
**Location:** `supabase/migrations/20251011170000_fix_authenticated_rls.sql`

**Or copy from here:**
```
Total: 230 lines
Tables fixed: 15 tables
Time to run: ~5-10 seconds
```

#### Step 3: Paste & Execute
1. **Copy entire SQL content** (all 230 lines)
2. **Paste into SQL Editor**
3. **Click "Run"** button
4. **Wait for success message**

#### Step 4: Verify
Run this query to verify:
```sql
SELECT
  tablename,
  policyname,
  roles::text,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN ('app_config', 'candidates', 'applications')
ORDER BY tablename, policyname;
```

**Expected result:**
```
app_config | allow_authenticated_all_app_config | {authenticated} | ALL
app_config | allow_anon_read_public_app_config | {anon} | SELECT
candidates | allow_authenticated_all_candidates | {authenticated} | ALL
candidates | allow_anon_read_candidates | {anon} | SELECT
...
```

Each table should have:
- ✅ 1 policy for `authenticated` role (FOR ALL)
- ✅ 0-1 policies for `anon` role (FOR SELECT)

---

## 📋 What This Migration Does

### Drops Old Conflicting Policies
```sql
DROP POLICY IF EXISTS "authenticated_all_app_config" ON public.app_config;
DROP POLICY IF EXISTS "auth_all_app_config" ON public.app_config;
...
```

### Creates New Explicit Policies

**For Authenticated Users (Full Access):**
```sql
CREATE POLICY "allow_authenticated_all_app_config"
ON public.app_config
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);
```

**For Anonymous Users (Read-Only, Public Data):**
```sql
CREATE POLICY "allow_anon_read_public_app_config"
ON public.app_config
FOR SELECT
TO anon
USING (is_public = true OR is_public IS NULL);
```

### Tables Fixed (15 Total)
1. ✅ app_config
2. ✅ candidates
3. ✅ applications
4. ✅ email_configs
5. ✅ email_templates
6. ✅ users
7. ✅ departments
8. ✅ voting_sessions
9. ✅ votes
10. ✅ interviewers
11. ✅ email_logs
12. ✅ basic_assets
13. ✅ user_resources
14. ✅ contracts
15. ✅ (all other tables from previous migration)

---

## 🎯 After Migration

### Step 1: Hard Refresh Browser
```
Ctrl + Shift + R (Windows/Linux)
Cmd + Shift + R (Mac)
```

### Step 2: Reload Page
```
https://hrflow.kienthanhtin.com/system-admin
```

### Step 3: Check Console
**Should see:**
- ✅ No 406 errors
- ✅ No 400 errors
- ✅ No 403 errors
- ✅ All requests return 200

### Step 4: Verify Page Loads
**Should see:**
- ✅ "Tổng quan hệ thống" page
- ✅ Email System status
- ✅ AI System status
- ✅ Database status
- ✅ No "Đã xảy ra lỗi" message

---

## 🔍 If Still Having Issues

### Debug Step 1: Check Auth Status
```javascript
// Console (F12)
const { data: { user } } = await supabase.auth.getUser();
console.log('User:', user);
console.log('Email:', user?.email);
console.log('Role:', user?.role);
```

**Expected:** User object with email and role

### Debug Step 2: Test Query Directly
```javascript
// Console (F12)
const { data, error } = await supabase
  .from('app_config')
  .select('*')
  .limit(1);

console.log('Data:', data);
console.log('Error:', error);
```

**Expected:** `data` has results, `error` is `null`

**If error:** Check error message for clues

### Debug Step 3: Check Policies
```sql
-- In Supabase SQL Editor
SELECT
  tablename,
  policyname,
  roles::text,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
AND policyname LIKE 'allow_%'
ORDER BY tablename, policyname;
```

**Expected:** Policies with `allow_authenticated_*` and `allow_anon_*` names

---

## 💡 Technical Explanation

### Why Previous Migration Didn't Work

**Previous policy names:**
```sql
CREATE POLICY "authenticated_all_app_config" ...
CREATE POLICY "auth_all_candidates" ...
```

**Problems:**
1. Inconsistent naming (`authenticated_*` vs `auth_*`)
2. May conflict with Supabase reserved names
3. Not explicitly targeting `TO authenticated` role
4. Mixed with old anon policies

### Why New Migration Works

**New policy names:**
```sql
CREATE POLICY "allow_authenticated_all_app_config"
ON public.app_config
FOR ALL
TO authenticated  -- ← Explicit role
USING (true)
WITH CHECK (true);
```

**Improvements:**
1. ✅ Consistent naming: `allow_authenticated_*` and `allow_anon_*`
2. ✅ Explicit `TO authenticated` and `TO anon` clauses
3. ✅ Clear permission scope (FOR ALL vs FOR SELECT)
4. ✅ Drops old conflicting policies first
5. ✅ Separate policies for each role

---

## 📞 Support

If migration fails or errors persist:

1. **Check Supabase logs:**
   - Dashboard → Logs → Database
   - Look for policy-related errors

2. **Verify migration ran:**
   ```sql
   SELECT * FROM pg_policies
   WHERE policyname LIKE 'allow_authenticated_%'
   LIMIT 10;
   ```
   Should return 15+ policies

3. **Check for conflicts:**
   ```sql
   SELECT tablename, COUNT(*) as policy_count
   FROM pg_policies
   WHERE schemaname = 'public'
   GROUP BY tablename
   HAVING COUNT(*) > 5;
   ```
   If any table has >5 policies, may have conflicts

4. **Manual cleanup (if needed):**
   ```sql
   -- Drop ALL policies on a specific table
   DO $$
   DECLARE
     r RECORD;
   BEGIN
     FOR r IN (
       SELECT policyname
       FROM pg_policies
       WHERE tablename = 'app_config'
       AND schemaname = 'public'
     )
     LOOP
       EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON public.app_config';
     END LOOP;
   END $$;
   ```

---

## ✅ Success Checklist

After running migration:

- [ ] Migration executed without errors
- [ ] Verified policies created (query above)
- [ ] Hard refreshed browser
- [ ] Reloaded /system-admin page
- [ ] No console errors (406/400/403)
- [ ] Page loads correctly
- [ ] Can navigate all tabs
- [ ] No "Đã xảy ra lỗi" message

**If all checked → ✅ FIXED!**

---

## 📦 Files

- Migration: `supabase/migrations/20251011170000_fix_authenticated_rls.sql`
- This guide: `FIX_AUTHENTICATED_406_400_FINAL.md`
- Commit: `d85178e`

---

**Date:** 2025-10-11
**Status:** 🔥 URGENT - Apply migration immediately
**Priority:** CRITICAL - Blocking production access

---

## 🚀 TL;DR

1. Open Supabase SQL Editor
2. Copy migration file (230 lines)
3. Paste & Run
4. Hard refresh browser
5. → Page should work!

**If still errors → Report with:**
- Console screenshot
- Auth status (user object)
- Policy verification query results
