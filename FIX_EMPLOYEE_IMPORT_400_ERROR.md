# 🚨 FIX: 400 Bad Request on Employee Import

## Problem
Employee import at `/employees` is failing with 400 Bad Request errors:
```
POST https://gfsokdunlgahmjdarwaf.supabase.co/rest/v1/profiles?columns="full_name"..."position"... 400 (Bad Request)
```

## Root Cause
The `profiles` table is **missing employee management columns** that the frontend is trying to insert:
- `position`
- `department`
- `phone`
- `employee_code`
- `office_location`
- `manager_id`
- `job_title`
- `team`
- `hire_date`
- `employment_status`

### Current Database Schema (INCOMPLETE)
```sql
profiles table currently has ONLY:
- id
- email
- full_name
- role
- role_code
- is_active
- created_at
- updated_at
```

### Expected Schema (MISSING COLUMNS)
The code expects these additional columns (from documentation):
```sql
- phone VARCHAR(20)
- department VARCHAR(50)
- position VARCHAR(100)  <-- THIS IS CAUSING THE 400 ERROR
- employee_code VARCHAR(50) UNIQUE
- office_location VARCHAR(100)
- manager_id UUID
- job_title VARCHAR(100)
- team VARCHAR(50)
- hire_date DATE
- employment_status VARCHAR(20)
```

## Solution

### Step 1: Apply Database Migration Immediately

**Option A: Using Supabase Dashboard (RECOMMENDED)**

1. Open Supabase SQL Editor:
   ```
   https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql
   ```

2. Copy and paste the contents of `APPLY_EMPLOYEE_COLUMNS_FIX.sql`

3. Click "Run" to execute the migration

4. Verify the columns were added:
   ```sql
   SELECT column_name, data_type 
   FROM information_schema.columns 
   WHERE table_name = 'profiles' AND table_schema = 'public'
   ORDER BY ordinal_position;
   ```

**Option B: Using Supabase CLI**

```powershell
# Login to Supabase first
npx supabase login

# Push the migration
npx supabase db push
```

### Step 2: Verify Fix

After applying the migration:

1. Go to https://hrflow.kienthanhtin.com/employees

2. Try importing an employee CSV file

3. Expected result: **Import should now succeed** without 400 errors

### Step 3: Update TypeScript Types

After the migration is applied, regenerate TypeScript types:

```powershell
npx supabase gen types typescript --project-id gfsokdunlgahmjdarwaf > src/integrations/supabase/types.ts
```

This will update the `profiles` interface to include the new employee columns.

## Files Created

1. **`supabase/migrations/20251215000000_add_employee_columns_to_profiles.sql`**
   - Full migration with indexes, comments, and rollback instructions
   - Will be applied on next `supabase db push`

2. **`APPLY_EMPLOYEE_COLUMNS_FIX.sql`**
   - Quick-fix SQL for immediate manual application
   - Same content as migration, formatted for dashboard

## Why This Happened

The documentation in `docs/FINAL_COMPLETION_REPORT.md` and `docs/ASSET_SYSTEM_REBUILD_SUMMARY.md` referenced a migration file `20251214000000_clean_rebuild_asset_system.sql` that **never existed** in the migrations folder. The employee management columns were documented as "completed" but were never actually added to the production database.

## Testing After Fix

Test these scenarios after applying the migration:

1. **Import CSV**: Upload employee CSV file at `/employees`
2. **Add Employee**: Create a new employee manually
3. **Edit Employee**: Update employee information
4. **Delete Employee**: Remove an employee record
5. **Search/Filter**: Test department filter and search

## Rollback (if needed)

If you need to remove these columns:

```sql
ALTER TABLE profiles DROP COLUMN IF EXISTS phone;
ALTER TABLE profiles DROP COLUMN IF EXISTS department;
ALTER TABLE profiles DROP COLUMN IF EXISTS position;
ALTER TABLE profiles DROP COLUMN IF EXISTS employee_code;
ALTER TABLE profiles DROP COLUMN IF EXISTS office_location;
ALTER TABLE profiles DROP COLUMN IF EXISTS manager_id;
ALTER TABLE profiles DROP COLUMN IF EXISTS job_title;
ALTER TABLE profiles DROP COLUMN IF EXISTS team;
ALTER TABLE profiles DROP COLUMN IF EXISTS hire_date;
ALTER TABLE profiles DROP COLUMN IF EXISTS employment_status;

DROP INDEX IF EXISTS idx_profiles_department;
DROP INDEX IF EXISTS idx_profiles_position;
DROP INDEX IF EXISTS idx_profiles_employee_code;
DROP INDEX IF EXISTS idx_profiles_employment_status;
DROP INDEX IF EXISTS idx_profiles_manager_id;
```

## Related Code

- **Import Service**: `src/services/employeeImportService.ts` (file may not exist - check docs references)
- **Employee Component**: `src/components/EmployeeManagement.tsx` (file may not exist - check docs references)
- **Route**: `/employees` - Employee management page
- **Documentation**: 
  - `docs/FINAL_COMPLETION_REPORT.md`
  - `docs/ASSET_SYSTEM_REBUILD_SUMMARY.md`
  - `templates/EMPLOYEE_IMPORT_GUIDE.md`

---

**Last Updated**: 2025-12-15
**Urgency**: HIGH - Blocking employee import functionality
**Impact**: All employee import operations failing with 400 errors
