# Fix for Missing start_date Column Error

## Problem
The application shows an error: "Could not find the 'start_date' column of 'applications' in the schema cache"

This occurs because the `start_date` column is referenced in the code but doesn't exist in the database.

## Root Cause
- The `StatusUpdateDialog.tsx` component tries to set `start_date` when status is 'ACCEPT' (line 234)
- The column is defined in TypeScript types (`src/types/database.ts` line 76)
- However, the database table `applications` is missing this column

## Solution
A migration file has been created: `supabase/migrations/20250131040000_add_start_date_column.sql`

## How to Apply the Fix

### Option A: Using Supabase CLI (Recommended)
```bash
npx supabase db push
```

### Option B: Apply SQL Directly to Database
Run the following SQL against your Supabase database:

```sql
-- Add missing start_date column to applications table
-- This fixes the error: "column 'start_date' of relation 'applications' does not exist"

BEGIN;

-- Check if the column already exists before adding it
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'applications' 
        AND column_name = 'start_date'
        AND table_schema = 'public'
    ) THEN
        -- Add the start_date column
        ALTER TABLE public.applications 
        ADD COLUMN start_date TIMESTAMPTZ;
        
        RAISE NOTICE 'Added start_date column to applications table';
    ELSE
        RAISE NOTICE 'start_date column already exists in applications table';
    END IF;
END $$;

-- Add a comment to document the column purpose
COMMENT ON COLUMN public.applications.start_date IS 'Expected start date for accepted candidates';

COMMIT;
```

### Option C: Using psql Command Line
```bash
psql "your-database-connection-string" -f supabase/migrations/20250131040000_add_start_date_column.sql
```

## Verification

After applying the fix, verify it worked by checking:

1. **Column exists**:
```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'applications' 
AND column_name = 'start_date';
```

2. **Test the status update functionality** in the application without errors.

## What This Column Does
The `start_date` column stores the expected start date for candidates when their application status is changed to 'ACCEPT'. This allows HR to specify when an accepted candidate should begin work.

## ⚠️ IMPORTANT UPDATE
**This issue has been analyzed and a complete fix is available!**

👉 **See `START_DATE_COLUMN_FIX_COMPLETE.md` for the comprehensive solution**

The error has been confirmed and multiple fix options are documented with step-by-step instructions.