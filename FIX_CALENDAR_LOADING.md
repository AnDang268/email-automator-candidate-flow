# Fix: Calendar Loading Errors

## Problem
Calendar page was failing to load with the following errors:
- ❌ `meeting_rooms` - 400 error (column `is_active` does not exist)
- ❌ `get_accessible_calendar_events` - 400 error (RPC function issues)
- ❌ `google_calendar_config` - 406 error (RLS policy issues)

## Root Causes

### 1. Meeting Rooms Query Error
**Issue**: Code was querying `meeting_rooms.is_active` but the table only has `is_available` column.

**Fix**: Updated `src/services/calendarEventService.ts:480` to use `is_available` instead of `is_active`.

### 2. RPC Function Signature Mismatch
**Issue**: `is_room_available()` function had incorrect parameter names and was missing the `p_exclude_event_id` parameter.

**Fix**: Created migration `20251115210000_fix_calendar_rpc_functions.sql` to update the function signature.

### 3. Google Calendar Config RLS
**Issue**: `google_calendar_config` table had overly restrictive RLS policy causing 406 errors.

**Fix**: Updated RLS policies in the migration to properly allow SELECT/INSERT/UPDATE/DELETE operations.

## How to Apply the Fix

### Option 1: Using Supabase Dashboard (Recommended)

1. Go to your Supabase SQL Editor:
   https://gfsokdunlgahmjdarwaf.supabase.co/project/_/sql

2. Copy the entire content of the migration file:
   `supabase/migrations/20251115210000_fix_calendar_rpc_functions.sql`

3. Paste it into the SQL Editor

4. Click **Run** to execute the migration

5. You should see success messages:
   ```
   ✅ Calendar RPC Functions Migration Completed
   Fixed Issues:
     ✓ is_room_available function signature updated
     ✓ google_calendar_config RLS policies recreated
     ✓ meeting_rooms.is_available column verified
     ✓ get_accessible_calendar_events function verified
   ```

### Option 2: Using Supabase CLI

```bash
# If you have Supabase CLI installed
npx supabase db push

# Or use specific migration
npx supabase migration up
```

### Option 3: Using psql (if you have database URL)

```bash
psql YOUR_DATABASE_URL -f supabase/migrations/20251115210000_fix_calendar_rpc_functions.sql
```

## Verification

After applying the migration, verify the fixes:

1. Check if `is_room_available` function exists with correct signature:
   ```sql
   SELECT proname, pg_get_functiondef(oid)
   FROM pg_proc
   WHERE proname = 'is_room_available';
   ```

2. Check if `get_accessible_calendar_events` function exists:
   ```sql
   SELECT proname FROM pg_proc
   WHERE proname = 'get_accessible_calendar_events';
   ```

3. Check `google_calendar_config` policies:
   ```sql
   SELECT policyname, cmd
   FROM pg_policies
   WHERE tablename = 'google_calendar_config';
   ```

## Testing

After applying the migration:

1. Reload the Calendar page: `/calendar`
2. Check the browser console - all 3 errors should be gone
3. Verify you can:
   - View calendar events
   - Create new events
   - Select meeting rooms
   - (If configured) Google Calendar integration works

## Changes Made

### Files Modified
1. `src/services/calendarEventService.ts`
   - Line 480: Changed `is_active` → `is_available`

### Files Created
1. `supabase/migrations/20251115210000_fix_calendar_rpc_functions.sql`
   - Fixed `is_room_available()` function signature
   - Updated `google_calendar_config` RLS policies
   - Added verification checks

## Notes

- The migration is **idempotent** - safe to run multiple times
- All changes are backward compatible
- No data loss or modification
- Only function signatures and RLS policies are updated
