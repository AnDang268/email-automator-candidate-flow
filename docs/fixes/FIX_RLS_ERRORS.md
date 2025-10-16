# Fix RLS Errors - Quick Guide

## Problem
Console shows errors for these tables:
- ❌ `app_config` (2 errors)
- ❌ `candidates` (1 error)
- ❌ `contract_notifications` (1 error)
- ❌ `system-admin` (1 error)

## Root Cause
These tables are missing Row Level Security (RLS) policies, preventing authenticated users from accessing them.

## Solution

### Option 1: Run SQL in Supabase Dashboard (RECOMMENDED ✅)

1. Open Supabase Dashboard: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/editor
2. Go to SQL Editor
3. Copy and paste the contents of [`database/migrations/fix-rls-simple.sql`](database/migrations/fix-rls-simple.sql)
4. Click "Run" button
5. Verify: You should see a success message and the policy list

### Option 2: Use Supabase CLI

```bash
# Install Supabase CLI if not installed
npm install -g supabase

# Link to your project
supabase link --project-ref gfsokdunlgahmjdarwaf

# Run migration
supabase db push --file database/migrations/fix-rls-simple.sql
```

### Option 3: Manual via psql (Advanced)

```bash
# Set your database password
export DB_PASSWORD="your_password_here"

# Connect and run
psql "postgresql://postgres.gfsokdunlgahmjdarwaf:$DB_PASSWORD@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres" -f database/migrations/fix-rls-simple.sql
```

## Verification

After running the fix:

1. Refresh your browser
2. Open DevTools Console (F12)
3. You should see NO errors for these tables:
   - ✅ `app_config`
   - ✅ `candidates`
   - ✅ `contract_notifications`

## What the Fix Does

The migration creates RLS policies that allow all authenticated users to:
- `SELECT` (read)
- `INSERT` (create)
- `UPDATE` (modify)
- `DELETE` (remove)

For these tables:
```sql
-- app_config: Application configuration
-- candidates: Candidate data
-- contract_notifications: Contract notification tracking
```

## Files Modified

### New Files Created
- ✅ `database/migrations/fix-rls-simple.sql` - Quick fix for missing tables
- ✅ `scripts/fix-rls-policies.ts` - Automated script (requires DB password)
- ✅ `scripts/fix-rls-supabase.ts` - Supabase client approach
- ✅ `FIX_RLS_ERRORS.md` - This guide

### Modified Files
- ✅ `database/migrations/fix-all-table-rls.sql` - Added policies for all tables
- ✅ `tsconfig.json` - Added `baseUrl` to fix tsx runner
- ✅ `package.json` - Added `fix:rls` script

## Troubleshooting

### Still seeing errors after running SQL?
1. Hard refresh browser: `Ctrl + Shift + R` (Windows) or `Cmd + Shift + R` (Mac)
2. Clear browser cache
3. Check Supabase Dashboard → Authentication → Users to ensure you're logged in

### SQL execution failed?
1. Make sure you're logged into Supabase Dashboard
2. Check that tables exist: Go to Table Editor and verify tables are present
3. Try running one policy at a time instead of all at once

### Can't access Supabase Dashboard?
1. Check your `.env` file for correct `VITE_SUPABASE_URL`
2. Verify project ref: `gfsokdunlgahmjdarwaf`
3. Ensure you have owner/admin access to the project

## Next Steps

After fixing RLS:
1. Test the System Admin page: http://localhost:5173/system-admin
2. Verify all tabs load without errors
3. Check that configurations are displayed correctly

## Need Help?

- Supabase RLS docs: https://supabase.com/docs/guides/auth/row-level-security
- Project Dashboard: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf
- Check `.env` file for credentials

---
**Last Updated**: 2025-10-09
**Status**: Ready to apply ✅
