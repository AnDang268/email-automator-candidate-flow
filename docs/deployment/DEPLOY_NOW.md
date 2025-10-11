# 🚀 DEPLOY SECURITY NOW - Quick Guide

**Time Required:** 30-45 minutes
**Status:** Ready to deploy

---

## ⚠️ IMPORTANT: Backup First!

### Option 1: Supabase Dashboard (Recommended)

1. Open: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/database/backups
2. Click "Create backup" or "Backup now"
3. Wait for confirmation
4. Screenshot the backup for reference

### Option 2: Manual SQL Dump

Go to SQL Editor and run:
```sql
-- This creates a snapshot of current policies
SELECT
  tablename,
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename;
```

Copy the output and save as `backup-policies-before-deploy.txt`

✅ **Backup Complete? → Continue to Step 1**

---

## 📋 DEPLOYMENT STEPS

### Step 1: Apply Production RLS Policies (10 min)

**File to deploy:** `database/migrations/production-rls-secure.sql`

**Instructions:**

1. Open Supabase SQL Editor:
   https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/editor

2. Click "➕ New query"

3. Copy ENTIRE contents of `database/migrations/production-rls-secure.sql`

4. Paste into SQL Editor

5. Click "▶ Run" (or press Cmd/Ctrl + Enter)

6. **Wait for completion** (should take 10-30 seconds)

**Expected Output:**
```
✅ BEGIN
✅ ALTER TABLE profiles
✅ CREATE INDEX
✅ CREATE FUNCTION is_admin
✅ DROP POLICY ... (multiple)
✅ CREATE POLICY ... (multiple)
✅ COMMIT
Query returned successfully
```

**If errors occur:**
- Screenshot the error
- Check "Messages" tab for details
- Most likely: Policy already exists (safe to ignore)
- Continue if only "already exists" errors

**Verification:**
```sql
-- Run this query to verify policies
SELECT tablename, COUNT(*) as policy_count
FROM pg_policies
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY tablename;

-- Should see:
-- app_config: 3 policies
-- candidates: 2 policies
-- profiles: 3 policies
-- etc.
```

✅ **RLS Applied? → Continue to Step 2**

---

### Step 2: Enable Audit Logging (5 min)

**File to deploy:** `database/migrations/add-audit-logging.sql`

**Instructions:**

1. In same SQL Editor, create new query

2. Copy ENTIRE contents of `database/migrations/add-audit-logging.sql`

3. Paste and click "▶ Run"

**Expected Output:**
```
✅ BEGIN
✅ CREATE TABLE audit_logs
✅ CREATE INDEX
✅ CREATE FUNCTION audit_trigger_func
✅ CREATE TRIGGER audit_app_config
✅ CREATE TRIGGER audit_candidates
... (more triggers)
✅ COMMIT
Query returned successfully
```

**Verification:**
```sql
-- Check audit_logs table created
SELECT COUNT(*) FROM audit_logs;
-- Should return: 0 (empty, no errors)

-- Check triggers
SELECT trigger_name, event_object_table
FROM information_schema.triggers
WHERE trigger_name LIKE 'audit_%'
ORDER BY event_object_table;

-- Should see 6+ triggers
```

**Test it works:**
```sql
-- Make a test update
UPDATE profiles
SET full_name = full_name
WHERE id = auth.uid();

-- Check it was logged
SELECT
  user_email,
  table_name,
  action,
  timestamp
FROM audit_logs
ORDER BY timestamp DESC
LIMIT 1;

-- Should see your update logged
```

✅ **Audit Logging Enabled? → Continue to Step 3**

---

### Step 3: Enable Rate Limiting (5 min)

**File to deploy:** `database/migrations/add-rate-limiting.sql`

**Instructions:**

1. Create new query in SQL Editor

2. Copy ENTIRE contents of `database/migrations/add-rate-limiting.sql`

3. Paste and click "▶ Run"

**Expected Output:**
```
✅ BEGIN
✅ CREATE INDEX
✅ INSERT INTO app_config (rate limit configs)
✅ CREATE FUNCTION check_rate_limit
✅ CREATE VIEW blocked_access
✅ COMMIT
Query returned successfully
```

**Verification:**
```sql
-- Check rate limit configs created
SELECT key, value
FROM app_config
WHERE category = 'rate_limit'
ORDER BY key;

-- Should see:
-- rate_limit.default.requests_per_minute: 60
-- rate_limit.default.requests_per_hour: 1000
-- rate_limit.auth.requests_per_minute: 5
-- rate_limit.api.requests_per_minute: 100
-- rate_limit.block_duration_minutes: 30
```

**Test it works:**
```sql
-- Test rate limit check
SELECT check_rate_limit(
  auth.uid(),
  inet_client_addr(),
  '/test',
  60,
  1000
);

-- Should return: true (allowed)
```

✅ **Rate Limiting Enabled? → Continue to Step 4**

---

## 🧪 TESTING (15 min)

### Test 1: Admin Access

1. Login as admin user in your app

2. Try to access app_config:
```typescript
const { data, error } = await supabase
  .from('app_config')
  .select('*');

console.log('Admin sees configs:', data?.length);
// Should see ALL configs (public + private)
```

3. Try to update config:
```typescript
const { error } = await supabase
  .from('app_config')
  .update({ value: 'test' })
  .eq('key', 'test.key');

console.log('Admin can update:', !error);
// Should be true
```

**Expected:** ✅ Admin has full access

---

### Test 2: Regular User Access

1. Login as regular (non-admin) user

2. Try to access app_config:
```typescript
const { data, error } = await supabase
  .from('app_config')
  .select('*');

console.log('User sees configs:', data?.length);
// Should see ONLY public configs (fewer than admin)
```

3. Try to update config:
```typescript
const { error } = await supabase
  .from('app_config')
  .update({ value: 'test' })
  .eq('key', 'test.key');

console.log('User can update:', !error);
// Should be false
console.log('Error:', error?.message);
// Should see: "new row violates row-level security policy"
```

**Expected:**
- ✅ User sees only public data
- ✅ User CANNOT modify configs

---

### Test 3: Audit Logs

1. Make a change as any user:
```typescript
await supabase
  .from('candidates')
  .update({ status: 'INTERVIEW' })
  .eq('id', 'some-id');
```

2. Check audit logs (as admin):
```sql
SELECT
  user_email,
  table_name,
  action,
  changed_fields,
  timestamp
FROM audit_logs
WHERE table_name = 'candidates'
ORDER BY timestamp DESC
LIMIT 5;
```

**Expected:** ✅ Change is logged with user email and timestamp

---

### Test 4: Application Still Works

1. Open app: http://localhost:5173

2. Check console for errors (F12)

3. Test key features:
   - [ ] Login works
   - [ ] Dashboard loads
   - [ ] Can view candidates (if HR/admin)
   - [ ] Can create/edit records (if has permission)
   - [ ] No RLS policy errors
   - [ ] NotificationBell shows no errors

**Expected:** ✅ All features work, no errors

---

## ✅ DEPLOYMENT COMPLETE CHECKLIST

After completing all steps:

- [ ] Database backed up
- [ ] Production RLS policies applied
- [ ] Audit logging enabled and working
- [ ] Rate limiting enabled
- [ ] Admin user tested - full access
- [ ] Regular user tested - restricted access
- [ ] Audit logs capturing changes
- [ ] Application works without errors
- [ ] NotificationBell fixed (no console errors)
- [ ] Team notified of changes

---

## 🚨 IF SOMETHING GOES WRONG

### Issue: Policy Violation Errors for Legitimate Users

**Fix:**
```sql
-- Check user's role
SELECT id, email, role, department FROM profiles WHERE email = 'user@example.com';

-- If role is NULL or wrong, update:
UPDATE profiles SET role = 'admin' WHERE email = 'admin@kienthanhtin.com';
UPDATE profiles SET role = 'user' WHERE role IS NULL;
```

---

### Issue: Cannot Access ANY Data

**Emergency Rollback:**
```sql
-- Temporarily allow all access (5 minutes to fix)
DROP POLICY IF EXISTS app_config_read_public ON app_config;
DROP POLICY IF EXISTS app_config_read_private ON app_config;
DROP POLICY IF EXISTS app_config_write ON app_config;

CREATE POLICY "app_config_temp_all"
  ON app_config FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

-- Then check what's wrong with user accounts
SELECT * FROM profiles WHERE is_active = true;
```

---

### Issue: Audit Logs Not Working

**Check:**
```sql
-- Verify triggers exist
SELECT trigger_name FROM information_schema.triggers
WHERE trigger_name LIKE 'audit_%';

-- If missing, re-run add-audit-logging.sql
```

---

### Issue: Rate Limiting Blocks Everyone

**Quick Fix:**
```sql
-- Clear all blocks
UPDATE access_rate_limits SET blocked_until = NULL;

-- Or increase limits
UPDATE app_config
SET value = '1000'
WHERE key = 'rate_limit.default.requests_per_minute';
```

---

## 📞 SUPPORT

If stuck:
1. Screenshot the error
2. Check Messages tab in SQL Editor
3. Review recent changes in audit_logs
4. Check user roles in profiles table

**Contact:**
- DevOps: devops@kienthanhtin.com
- Security: security@kienthanhtin.com

---

## 🎉 SUCCESS!

When all tests pass, your system is now secure!

**Next steps:**
1. Monitor application for 24 hours
2. Review audit logs daily
3. Check rate limiting effectiveness
4. Update team documentation
5. Schedule next security review (1 month)

---

**Deployment Time:** __________
**Deployed By:** __________
**Tested By:** __________
**Status:** ⬜ Success  ⬜ Partial  ⬜ Rollback

**Notes:**
_______________________________________________
_______________________________________________
_______________________________________________
