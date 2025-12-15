# Fix Employee Import 409 Conflict Errors

## 🔍 Problem Analysis

**Error Pattern:**
```
POST /rest/v1/profiles?columns=...&select=... 409 (Conflict)
```

**Root Cause:** 409 Conflict = **Duplicate email addresses**
- The `profiles` table has a UNIQUE constraint on the `email` column
- Your CSV file contains emails that already exist in the database
- OR the CSV file itself has duplicate emails within it

## ✅ Solution Steps

### Step 1: Check for Existing Data

Run this query in Supabase SQL Editor to see what's in your profiles table:

```sql
-- See all employees currently in database
SELECT 
  id,
  full_name,
  email,
  employee_code,
  department,
  position,
  created_at
FROM profiles
WHERE employee_code IS NOT NULL  -- Only show employee records
ORDER BY created_at DESC
LIMIT 100;

-- Count total employees
SELECT COUNT(*) as total_employees
FROM profiles
WHERE employee_code IS NOT NULL;
```

### Step 2: Choose Your Fix Strategy

#### **OPTION A: Clear Existing Employees & Re-import (RECOMMENDED if testing)**

```sql
-- ⚠️ WARNING: This deletes ALL employee records from profiles table
-- Only keeps profiles linked to auth.users (real user accounts)

DELETE FROM profiles 
WHERE employee_code IS NOT NULL  -- Only delete employee records
  AND id NOT IN (                 -- Don't delete auth user profiles
    SELECT id FROM auth.users
  );

-- Verify deletion
SELECT COUNT(*) as remaining_employees
FROM profiles
WHERE employee_code IS NOT NULL;
-- Should return 0
```

After running this, try your CSV import again. It should work without conflicts.

---

#### **OPTION B: Use UPSERT to Update Existing Records**

If you want to UPDATE existing employees instead of failing on duplicates, you need to modify the import logic to use UPSERT.

**Create this SQL function:**

```sql
-- Create an upsert function for employee import
CREATE OR REPLACE FUNCTION upsert_employee_profile(
  p_email TEXT,
  p_full_name TEXT,
  p_phone TEXT DEFAULT NULL,
  p_employee_code TEXT DEFAULT NULL,
  p_position TEXT DEFAULT NULL,
  p_department TEXT DEFAULT NULL,
  p_team TEXT DEFAULT NULL,
  p_office_location TEXT DEFAULT NULL,
  p_hire_date DATE DEFAULT NULL,
  p_employment_status TEXT DEFAULT 'active'
) RETURNS TABLE(id UUID, email TEXT, full_name TEXT) AS $$
BEGIN
  RETURN QUERY
  INSERT INTO profiles (
    email, 
    full_name, 
    phone, 
    employee_code, 
    position, 
    department, 
    team, 
    office_location, 
    hire_date, 
    employment_status
  )
  VALUES (
    p_email,
    p_full_name,
    p_phone,
    p_employee_code,
    p_position,
    p_department,
    p_team,
    p_office_location,
    p_hire_date,
    p_employment_status
  )
  ON CONFLICT (email) DO UPDATE
  SET
    full_name = EXCLUDED.full_name,
    phone = EXCLUDED.phone,
    employee_code = EXCLUDED.employee_code,
    position = EXCLUDED.position,
    department = EXCLUDED.department,
    team = EXCLUDED.team,
    office_location = EXCLUDED.office_location,
    hire_date = EXCLUDED.hire_date,
    employment_status = EXCLUDED.employment_status,
    updated_at = NOW()
  RETURNING profiles.id, profiles.email, profiles.full_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION upsert_employee_profile TO authenticated, anon;
```

Then modify your import to call this function for each employee row.

---

#### **OPTION C: Check Your CSV File for Duplicates**

Your CSV file itself might have duplicate emails. Open your CSV and check:

1. **Count emails in CSV:**
   - Open in Excel/Google Sheets
   - Select email column → Sort A-Z
   - Look for duplicate emails

2. **Remove duplicates in Excel:**
   - Select all data → Data tab → Remove Duplicates → Select "Email" column

---

### Step 3: Check for Invalid Data

Some 400 Bad Request errors might be due to missing required fields:

```sql
-- Check profiles table schema for NOT NULL constraints
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'profiles'
  AND table_schema = 'public'
ORDER BY ordinal_position;
```

**Required fields for employee import:**
- `email` (UNIQUE, NOT NULL)
- `full_name` (NOT NULL)

**Optional but recommended:**
- `employee_code`, `phone`, `department`, `position`, `team`, `office_location`, `hire_date`, `employment_status`

---

## 🔧 About the `columns=` URL Parameter

The URL showing `?columns=...&select=...` is likely coming from a custom wrapper or Supabase client build artifact. This is **NOT** the root cause of 409 errors.

The 409 Conflict errors are purely due to **duplicate emails**, not malformed URLs.

---

## 📋 Recommended Action Plan

1. **Run Step 1 query** to see existing data
2. **Choose OPTION A** (clear & re-import) if testing
3. **Check your CSV** for duplicate emails
4. **Try import again** after clearing old data
5. **If still failing**, share:
   - SQL query results from Step 1
   - First 5 rows of your CSV file
   - Full error message from browser console

---

## 🎯 Quick Test After Fix

After clearing old data and fixing CSV duplicates:

1. Go to https://hrflow.kienthanhtin.com/employees
2. Upload your CSV file
3. Check browser console - should see 200 OK instead of 409
4. Verify import succeeded with:

```sql
SELECT COUNT(*) FROM profiles WHERE employee_code IS NOT NULL;
```

Should match the number of rows in your CSV file (minus header).
