# 🚀 Production Security Deployment Guide

**System:** HR Automation (External Connections)
**Date:** 2025-10-09
**Priority:** CRITICAL - Deploy ASAP

---

## 📋 Pre-Deployment Checklist

### Before Running Migrations:
- [ ] Backup current database
- [ ] Test migrations on staging environment
- [ ] Notify team of maintenance window
- [ ] Have rollback plan ready
- [ ] Confirm database access credentials

### Security Requirements:
- [ ] Review audit report: [`SECURITY_AUDIT_PRODUCTION.md`](SECURITY_AUDIT_PRODUCTION.md)
- [ ] Read RLS explanation: [`RLS_SECURITY_EXPLAINED.md`](RLS_SECURITY_EXPLAINED.md)
- [ ] Understand security implications
- [ ] Get sign-off from CTO/Security Lead

---

## 🎯 Deployment Steps

### Step 1: Database Backup (CRITICAL!)

```bash
# Backup via Supabase Dashboard
# Go to: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/database/backups
# Click "Create manual backup"

# Or via CLI (if configured)
supabase db dump -f backup-$(date +%Y%m%d).sql
```

**⚠️ DO NOT PROCEED without backup!**

---

### Step 2: Apply Production RLS Policies

**File:** [`database/migrations/production-rls-secure.sql`](database/migrations/production-rls-secure.sql)

**Option A: Supabase SQL Editor** (Recommended)

1. Go to: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/editor
2. Click "New Query"
3. Copy contents of `production-rls-secure.sql`
4. Click "Run"
5. Verify: Check "Messages" tab for any errors

**Option B: Supabase CLI**

```bash
# Link project first
supabase link --project-ref gfsokdunlgahmjdarwaf

# Apply migration
supabase db push --file database/migrations/production-rls-secure.sql
```

**Expected Output:**
```
✅ Policies created for 11 tables
✅ Helper function is_admin() created
✅ Indexes created for performance
```

**Verification:**
```sql
-- Check policies
SELECT tablename, policyname FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename;

-- Should see:
-- app_config_read_public
-- app_config_read_private
-- app_config_write
-- candidates_read
-- candidates_write
-- ... (3+ policies per sensitive table)
```

---

### Step 3: Enable Audit Logging

**File:** [`database/migrations/add-audit-logging.sql`](database/migrations/add-audit-logging.sql)

**Apply via SQL Editor:**

1. Copy contents of `add-audit-logging.sql`
2. Run in SQL Editor
3. Verify triggers created

**Verification:**
```sql
-- Check audit_logs table exists
SELECT * FROM audit_logs LIMIT 1;

-- Check triggers
SELECT trigger_name, event_object_table
FROM information_schema.triggers
WHERE trigger_name LIKE 'audit_%';

-- Should see:
-- audit_app_config on app_config
-- audit_candidates on candidates
-- audit_profiles on profiles
-- ... (6+ triggers)
```

**Test Audit Logging:**
```sql
-- Make a test change
UPDATE profiles SET full_name = full_name WHERE id = auth.uid();

-- Check it was logged
SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 5;

-- Should see the UPDATE with:
-- ✅ user_email
-- ✅ old_data and new_data
-- ✅ changed_fields array
-- ✅ timestamp
```

---

### Step 4: Enable Rate Limiting

**File:** [`database/migrations/add-rate-limiting.sql`](database/migrations/add-rate-limiting.sql)

**Apply via SQL Editor:**

1. Copy contents of `add-rate-limiting.sql`
2. Run in SQL Editor
3. Verify rate limit configs created

**Verification:**
```sql
-- Check rate limit configs
SELECT * FROM app_config WHERE category = 'rate_limit';

-- Should see configs for:
-- ✅ default.requests_per_minute: 60
-- ✅ auth.requests_per_minute: 5
-- ✅ api.requests_per_minute: 100
-- ✅ block_duration_minutes: 30
```

**Test Rate Limiting:**
```sql
-- Simulate rate limit check
SELECT check_rate_limit(
  auth.uid(),
  inet_client_addr(),
  '/api/test',
  60,   -- requests per minute
  1000  -- requests per hour
);

-- Should return: true
```

---

### Step 5: Fix Notification Component

The `NotificationBell` component has already been updated with better error handling. Just verify:

```bash
# Check file was modified
git status src/components/NotificationBell.tsx

# Restart dev server
npm run dev
```

**Verification:**
- Open browser DevTools Console (F12)
- Should NOT see `contract_notifications` errors anymore
- Bell icon should appear without errors

---

## 🧪 Testing Security

### Test 1: Role-Based Access Control

**As Admin:**
```sql
-- Login as admin user
-- Should see ALL configs
SELECT count(*) FROM app_config;  -- Should return total count

-- Can modify configs
UPDATE app_config SET value = 'test' WHERE key = 'test.key';
```

**As Regular User:**
```sql
-- Login as regular user
-- Should see ONLY public configs
SELECT count(*) FROM app_config;  -- Should return smaller count
SELECT count(*) FROM app_config WHERE is_public = true;  -- Same as above

-- Cannot modify configs
UPDATE app_config SET value = 'test' WHERE key = 'test.key';
-- Should FAIL with "policy violation"
```

### Test 2: Audit Logging

```sql
-- Make changes as different users
UPDATE candidates SET status = 'INTERVIEW' WHERE id = 'test-id';

-- Check audit log
SELECT
  user_email,
  action,
  table_name,
  changed_fields,
  timestamp
FROM audit_logs
WHERE table_name = 'candidates'
ORDER BY timestamp DESC
LIMIT 5;

-- Verify:
-- ✅ Correct user_email
-- ✅ Action = 'UPDATE'
-- ✅ changed_fields = {status}
-- ✅ Recent timestamp
```

### Test 3: Rate Limiting

```bash
# Test rapid requests (use curl or Postman)
for i in {1..65}; do
  curl -H "Authorization: Bearer $TOKEN" \
    https://gfsokdunlgahmjdarwaf.supabase.co/rest/v1/candidates
done

# After 60 requests in 1 minute:
# Should get: 429 Too Many Requests
# Response: "Rate limit exceeded"
```

### Test 4: Department Isolation

```sql
-- As HR user
SELECT count(*) FROM candidates;
-- Should see all candidates

-- As non-HR user
SELECT count(*) FROM candidates;
-- Should see 0 or only own department's candidates
```

---

## 🔧 Application Code Integration

### Add Rate Limiting Middleware

Create: `src/middleware/rateLimiter.ts`

```typescript
import { supabase } from '@/integrations/supabase/client';

export async function checkRateLimit(
  endpoint: string,
  limitPerMinute: number = 60,
  limitPerHour: number = 1000
): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();

  try {
    const { error } = await supabase.rpc('check_rate_limit', {
      p_user_id: user?.id || null,
      p_ip_address: null,  // Will use inet_client_addr()
      p_endpoint: endpoint,
      p_limit_per_minute: limitPerMinute,
      p_limit_per_hour: limitPerHour
    });

    if (error) {
      if (error.code === '42P03') {
        throw new Error('Rate limit exceeded. Please try again later.');
      }
      throw error;
    }
  } catch (err) {
    console.error('Rate limit check failed:', err);
    // Fail open - don't block user if rate limit check fails
  }
}
```

**Usage in API calls:**

```typescript
// Before making API request
await checkRateLimit('/api/candidates', 100, 2000);

// Then make request
const { data } = await supabase.from('candidates').select();
```

---

## 📊 Monitoring & Alerts

### Daily Checks (10 minutes)

```sql
-- 1. Check blocked users
SELECT * FROM blocked_access;

-- 2. Check high-frequency access
SELECT * FROM high_frequency_access WHERE severity = 'CRITICAL';

-- 3. Check suspicious activity
SELECT * FROM detect_suspicious_activity();

-- 4. Recent audit logs
SELECT
  user_email,
  table_name,
  action,
  COUNT(*) as operations
FROM audit_logs
WHERE timestamp > NOW() - INTERVAL '24 hours'
GROUP BY user_email, table_name, action
ORDER BY operations DESC
LIMIT 20;
```

### Weekly Review (30 minutes)

- Review audit logs for unusual patterns
- Check rate limit effectiveness
- Verify RLS policies still appropriate
- Update security configs if needed
- Test access with different user roles

### Monthly Audit (2 hours)

- Full security audit
- Review all policy changes
- Check for security updates
- Penetration testing
- Update documentation

---

## 🚨 Rollback Procedure

If anything goes wrong:

### Rollback RLS Policies

```sql
-- Drop new policies
DROP POLICY IF EXISTS app_config_read_public ON app_config;
DROP POLICY IF EXISTS app_config_read_private ON app_config;
-- ... (drop all new policies)

-- Restore simple policies
CREATE POLICY "app_config_all_authenticated"
  ON app_config FOR ALL TO authenticated
  USING (true) WITH CHECK (true);
-- ... (restore for all tables)
```

### Restore from Backup

```bash
# Via Supabase Dashboard
# Go to: Backups → Select backup → Click "Restore"

# Or via pg_restore
pg_restore -d postgres backup-YYYYMMDD.sql
```

---

## ✅ Post-Deployment Verification

### Immediate (Within 1 hour)

- [ ] All migrations applied successfully
- [ ] No errors in application logs
- [ ] Users can login and access data
- [ ] Admin can access all configs
- [ ] Regular users have restricted access
- [ ] Audit logs are being created
- [ ] Rate limiting is working

### Short-term (Within 24 hours)

- [ ] Monitor application performance
- [ ] Check for any permission errors
- [ ] Review audit logs for anomalies
- [ ] Verify external users cannot access internal data
- [ ] Test all critical user flows

### Long-term (Within 1 week)

- [ ] Full security audit passed
- [ ] Team trained on new security features
- [ ] Documentation updated
- [ ] Monitoring alerts configured
- [ ] Incident response plan documented

---

## 📞 Support & Escalation

### If Issues Occur:

**Level 1: Application Errors**
- Check application logs
- Review recent audit logs
- Verify user permissions
- Check rate limit blocks

**Level 2: Permission Denied Errors**
- Review RLS policies for affected table
- Check user role in profiles table
- Verify is_admin() function works
- Test with admin account

**Level 3: System-wide Issues**
- Consider rollback (see above)
- Restore from backup if needed
- Contact Supabase support
- Review deployment steps

### Contact:
- DevOps: devops@kienthanhtin.com
- Security: security@kienthanhtin.com
- Database: dba@kienthanhtin.com

---

## 📚 Additional Resources

- [SECURITY_AUDIT_PRODUCTION.md](SECURITY_AUDIT_PRODUCTION.md) - Detailed audit
- [RLS_SECURITY_EXPLAINED.md](RLS_SECURITY_EXPLAINED.md) - RLS explanation
- [FIX_RLS_ERRORS.md](FIX_RLS_ERRORS.md) - Quick fixes
- [Supabase RLS Docs](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL Security](https://www.postgresql.org/docs/current/security.html)

---

## 🎯 Success Metrics

System is secure when:

- ✅ All critical vulnerabilities fixed
- ✅ Role-based access control working
- ✅ Audit logs capturing all changes
- ✅ Rate limiting preventing abuse
- ✅ No permission errors for legitimate users
- ✅ External users properly isolated
- ✅ Team trained and confident
- ✅ Monitoring and alerts active

---

**Deployment Date:** _____________
**Deployed By:** _____________
**Verified By:** _____________
**Sign-off:** _____________

---

**Next Security Review:** 2025-11-09
