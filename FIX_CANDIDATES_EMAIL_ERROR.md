# Fix: Candidates Email 400 Error

## Problem

When editing candidate information, you encounter a 400 error:
```
gfsokdunlgahmjdarwaf.supabase.co/rest/v1/candidates?id=eq.100eb5fe-f73a-4ed4-b678-17c961a28afb&select=*
Failed to load resource: the server responded with a status of 400
```

**Error:** Lỗi ko cập nhật được thông tin ứng viên khi edit

## Root Cause

Schema mismatch between database and frontend:

- **Database Schema:** `email TEXT UNIQUE NOT NULL`
- **Frontend Interface:** `email?: string;` (optional field)

When editing a candidate without providing an email, the update fails because:
1. The database expects `email` to be NOT NULL
2. The frontend allows `email` to be optional (undefined/null)
3. Supabase REST API rejects the update with a 400 error

## Solution

Make the `email` column nullable while maintaining uniqueness:

1. Drop the NOT NULL constraint on `email`
2. Create a UNIQUE index that allows multiple NULL values
3. Email must still be unique if provided

## How to Apply the Fix

### Option 1: Run SQL Script (Recommended)

1. Open Supabase Dashboard: https://gfsokdunlgahmjdarwaf.supabase.co
2. Go to **SQL Editor** → **+ New query**
3. Open file `FIX_CANDIDATES_EMAIL_NULLABLE.sql`
4. Copy the entire content
5. Paste into SQL Editor
6. Click **RUN**
7. Check the output for success message

### Option 2: Manual Migration

The migration file is already created at:
```
supabase/migrations/20251118100000_make_candidates_email_nullable.sql
```

To apply it:
```bash
# If using Supabase CLI
npx supabase db push

# Or run the migration script from the SQL file above
```

## Verification

After applying the fix, you should be able to:

1. ✅ Edit candidate without providing email
2. ✅ Create new candidate without email
3. ✅ Have multiple candidates with no email (NULL)
4. ❌ Cannot create two candidates with the same email (UNIQUE constraint still enforced)

## Test Cases

```typescript
// Test 1: Update candidate without email - Should work ✅
await supabase
  .from('candidates')
  .update({ full_name: 'John Doe', email: null })
  .eq('id', candidateId);

// Test 2: Update candidate with email - Should work ✅
await supabase
  .from('candidates')
  .update({ full_name: 'Jane Doe', email: 'jane@example.com' })
  .eq('id', candidateId);

// Test 3: Create two candidates with same email - Should fail ❌
await supabase
  .from('candidates')
  .insert([
    { full_name: 'Alice', email: 'test@example.com' },
    { full_name: 'Bob', email: 'test@example.com' }
  ]);
// Expected: Unique constraint violation

// Test 4: Create two candidates with no email - Should work ✅
await supabase
  .from('candidates')
  .insert([
    { full_name: 'Charlie', email: null },
    { full_name: 'David', email: null }
  ]);
```

## Files Changed

1. **Migration file:** `supabase/migrations/20251118100000_make_candidates_email_nullable.sql`
2. **Standalone SQL:** `FIX_CANDIDATES_EMAIL_NULLABLE.sql`
3. **Documentation:** `FIX_CANDIDATES_EMAIL_ERROR.md`

## Related Code

- **Component:** `src/components/CandidatesManager.tsx` (lines 302-314)
- **Service:** `src/services/candidateService.ts`
- **Schema:** `supabase/migrations/20250130000000_initial_schema.sql` (line 22)
