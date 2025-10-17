# Fix: NotificationBell 404 Error

## Problem
The NotificationBell component is trying to query a `contract_notifications` table that doesn't exist in the database, causing a 404 error.

## Solution
Create the `contract_notifications` table in the database.

## Steps to Fix

### Option 1: Run via Supabase SQL Editor (Recommended)

1. Open Supabase SQL Editor:
   https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql

2. Click "New Query"

3. Copy and paste the entire contents of:
   `database/migrations/003_create_contract_notifications.sql`

4. Click "Run" or press `Ctrl+Enter`

5. Verify the table was created by running:
   ```sql
   SELECT * FROM contract_notifications LIMIT 1;
   ```

### Option 2: Using Command Line (Alternative)

If you have the correct database password:

```bash
# Set password
export DB_PASSWORD="your_actual_password"

# Run migration
npm run db:create-notifications
```

## Migration File Location

`database/migrations/003_create_contract_notifications.sql`

## What This Migration Does

1. Creates `contract_notifications` table with:
   - Contract notification tracking
   - Alert types (EXPIRY_WARNING, RENEWAL_DUE, PAYMENT_DUE)
   - Status tracking (PENDING, SENT, FAILED)
   - Email recipient management

2. Sets up proper indexes for performance

3. Enables Row Level Security (RLS)

4. Creates policies for authenticated users

5. Adds automatic `updated_at` trigger

## After Running Migration

1. Refresh your browser
2. The 404 error should be gone
3. The NotificationBell component will work properly

## Verification

After running the migration, verify it worked:

```sql
-- Check table exists
SELECT table_name
FROM information_schema.tables
WHERE table_name = 'contract_notifications';

-- Check RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE tablename = 'contract_notifications';

-- Check policies exist
SELECT policyname
FROM pg_policies
WHERE tablename = 'contract_notifications';
```

Expected output:
- Table should exist
- `rowsecurity` should be `true`
- Policy `contract_notifications_all_authenticated` should exist
