# Apply Required Migrations

## Current Errors (406/400)

You are seeing these errors because database tables/columns are missing:

1. **406 Not Acceptable** on `candidate_evaluations` - RLS policies blocking
2. **406 Not Acceptable** on `google_calendar_config` - Table doesn't exist
3. **400 Bad Request** on `company_contacts` - Column `can_be_interviewer` doesn't exist

## Quick Fix - Apply SQL in Supabase Dashboard

### Step 1: Open Supabase Dashboard
Go to: https://supabase.com/dashboard → Your Project → SQL Editor

### Step 2: Run Migration 1 - Calendar Tables

Copy and run the contents of:
```
supabase/migrations/20251116120000_ensure_calendar_tables_exist.sql
```

This creates:
- `calendar_events` table
- `google_calendar_config` table
- `calendar_shares` table
- RLS policies for all tables
- `get_accessible_calendar_events` RPC function

### Step 3: Run Migration 2 - Company Contacts Interviewer Fields

Copy and run the contents of:
```
supabase/migrations/20251116130000_add_interviewer_fields_to_company_contacts.sql
```

This adds:
- `can_be_interviewer` column to `company_contacts`
- `can_be_hr_contact` column to `company_contacts`
- Auto-marks managers/leads as interviewers

### Step 4: Fix RLS for candidate_evaluations (if still 406)

Run this SQL:
```sql
-- Allow authenticated users to SELECT candidate_evaluations
CREATE POLICY IF NOT EXISTS "Users can view evaluations" ON public.candidate_evaluations
  FOR SELECT TO authenticated
  USING (true);

-- Allow authenticated users to INSERT candidate_evaluations
CREATE POLICY IF NOT EXISTS "Users can insert evaluations" ON public.candidate_evaluations
  FOR INSERT TO authenticated
  WITH CHECK (evaluator_id = auth.uid());

-- Allow authenticated users to DELETE their own evaluations
CREATE POLICY IF NOT EXISTS "Users can delete own evaluations" ON public.candidate_evaluations
  FOR DELETE TO authenticated
  USING (evaluator_id = auth.uid());
```

### Step 5: Fix RLS for company_contacts (if still 400)

Run this SQL:
```sql
-- Allow authenticated users to SELECT company_contacts
CREATE POLICY IF NOT EXISTS "Users can view company contacts" ON public.company_contacts
  FOR SELECT TO authenticated
  USING (true);
```

## After Applying Migrations

Refresh the page and the errors should be gone:
- Calendar page will load without 406 errors
- Interview scheduling will load interviewers
- Evaluation duplicate check will work
- Delete evaluation will work properly

## Alternative: Using Supabase CLI

If you have Supabase CLI installed:

```bash
npx supabase db push
```

This will apply all pending migrations in `supabase/migrations/`.
