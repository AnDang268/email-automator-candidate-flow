# 🔧 Fix Production Errors - Manual Migration Guide

## 📊 Problem Summary

Production site at `hrflow.kienthanhtin.com/system-admin` is experiencing errors:
- ❌ **Runtime Error:** "The message port closed before a response was received"
- ❌ **406 Errors:** Failed to load Supabase resources
- ❌ **400 Errors:** Bad request from Supabase API

**Root Cause:** Incomplete or missing RLS (Row Level Security) policies on many tables.

---

## ✅ Solution

Apply the comprehensive RLS fix migration that covers ALL 19 tables in the system.

### Migration File
```
supabase/migrations/20251011160000_comprehensive_rls_fix.sql
```

---

## 📝 Manual Migration Steps

### Step 1: Open Supabase Dashboard SQL Editor

🌐 **URL:** https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql/new

### Step 2: Copy Migration SQL

Open the migration file in your code editor or on GitHub:
```
d:\Document\SOURCE\email-automator-candidate-flow\supabase\migrations\20251011160000_comprehensive_rls_fix.sql
```

Or view on GitHub:
```
https://github.com/AnDang268/email-automator-candidate-flow/blob/main/supabase/migrations/20251011160000_comprehensive_rls_fix.sql
```

### Step 3: Paste and Execute

1. **Copy** the entire SQL content from the migration file
2. **Paste** into Supabase SQL Editor
3. Click **"Run"** button (bottom right)
4. Wait for execution to complete

### Step 4: Verify Policies

Run this verification query in SQL Editor:

```sql
SELECT
  tablename,
  COUNT(*) as policy_count,
  string_agg(policyname, ', ') as policies
FROM pg_policies
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY tablename;
```

**Expected Result:** Each table should have at least 1 policy (usually 1-2 policies)

---

## 🎯 What This Migration Does

### 1. Drops All Existing Policies
Removes conflicting or incomplete policies from:
- ✅ Core config tables (app_config, email_configs, ai_provider_configs)
- ✅ Candidate tables (candidates, applications, sharelinks)
- ✅ Asset tables (basic_assets, user_resources, contracts)
- ✅ User tables (users, departments, interviewers)
- ✅ Voting tables (voting_sessions, votes, interview_rounds)
- ✅ Log tables (email_logs, email_templates)

### 2. Enables RLS on All Tables
Ensures RLS is enabled for security compliance.

### 3. Creates Simple, Consistent Policies

**For Authenticated Users:**
- ✅ Full access (SELECT, INSERT, UPDATE, DELETE)
- Applies to all 19 tables

**For Anonymous Users (Public Access):**
- ✅ Read-only access to:
  - `app_config` (where `is_public = true`)
  - `email_templates` (for sharelink pages)
  - `sharelinks` & `share_link_candidates` (for public voting)

---

## 📋 Tables Covered (19 Total)

### Core Configuration (4 tables)
- `app_config`
- `email_configs`
- `ai_provider_configs`
- `email_templates`

### Candidate Management (4 tables)
- `candidates`
- `applications`
- `sharelinks`
- `share_link_candidates`

### Asset Management (3 tables)
- `basic_assets`
- `user_resources`
- `contracts`

### User & Department (3 tables)
- `users`
- `departments`
- `interviewers`

### Interview & Voting (4 tables)
- `voting_sessions`
- `votes`
- `interview_rounds`
- `application_interview_rounds`

### Logs (1 table)
- `email_logs`

---

## 🚀 After Migration

### Step 1: Verify in Production

Visit: https://hrflow.kienthanhtin.com/system-admin

**Expected:**
- ✅ No more 406/400 errors
- ✅ System status loads correctly
- ✅ All tabs functional

### Step 2: Check Browser Console

Press `F12` → Console tab

**Expected:**
- ✅ No red errors
- ✅ Successful Supabase queries
- ✅ Clean page load

### Step 3: Test Functionality

1. **System Admin:**
   - ✅ Overview tab loads
   - ✅ Email tab shows configs
   - ✅ AI tab shows status
   - ✅ Database tab works

2. **Other Pages:**
   - ✅ Candidates list loads
   - ✅ Sharelinks work
   - ✅ Asset management functional

---

## 🔍 Troubleshooting

### Issue: Migration fails with permission error

**Solution:** Make sure you're logged into Supabase Dashboard with admin access.

### Issue: Policies already exist error

**Solution:** The migration drops existing policies first. If it still fails, manually delete policies:

```sql
-- Check existing policies
SELECT tablename, policyname
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN ('candidates', 'applications', 'basic_assets')
ORDER BY tablename;

-- Manually drop if needed (example)
DROP POLICY IF EXISTS "old_policy_name" ON public.candidates;
```

### Issue: Still seeing errors after migration

1. **Hard refresh browser:** `Ctrl+Shift+R` (or `Cmd+Shift+R` on Mac)
2. **Clear cache and reload**
3. **Check if migration completed successfully:**
   ```sql
   SELECT COUNT(*) FROM pg_policies WHERE schemaname = 'public';
   ```
   Should show ~25-30 policies total

---

## 📊 Before vs After

### Before (Broken State)
```
- app_config: ❌ No policies or conflicting policies
- candidates: ⚠️  Partial policies
- basic_assets: ⚠️  Incomplete policies
- email_logs: ❌ No policies
- votes: ❌ No policies
→ Result: 406/400 errors, page crashes
```

### After (Fixed State)
```
- app_config: ✅ Full policies (auth + anon read)
- candidates: ✅ Full policies
- basic_assets: ✅ Full policies
- email_logs: ✅ Full policies
- votes: ✅ Full policies
→ Result: Clean, functional application
```

---

## 📞 Support

If issues persist after migration:

1. **Check Supabase logs:**
   - Dashboard → Logs → Database
   - Look for permission errors

2. **Verify environment variables:**
   - Vercel Dashboard → Settings → Environment Variables
   - Ensure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set

3. **Check GitHub Issues:**
   - https://github.com/AnDang268/email-automator-candidate-flow/issues

---

## ✅ Checklist

- [ ] Opened Supabase Dashboard SQL Editor
- [ ] Copied migration SQL from file
- [ ] Pasted into SQL Editor
- [ ] Clicked "Run" button
- [ ] Verified policies created (verification query)
- [ ] Tested production site
- [ ] Checked browser console for errors
- [ ] Confirmed all tabs working

---

**Date Created:** 2025-10-11
**Migration File:** `20251011160000_comprehensive_rls_fix.sql`
**Status:** ✅ Ready to apply
