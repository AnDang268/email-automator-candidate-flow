## Summary

Fixed three critical API errors preventing the Calendar Management page from loading:

### 🐛 Issues Fixed

1. **Meeting Rooms API - 400 Error**
   - **Problem**: Query used `is_active` column which doesn't exist
   - **Solution**: Changed to `is_available` column in `calendarEventService.ts`
   - **Error**: `GET /rest/v1/meeting_rooms?select=*&is_active=eq.true` → 400

2. **Calendar Events RPC - 400 Error**
   - **Problem**: `is_room_available()` function had incorrect signature
   - **Solution**: Updated function parameters to match TypeScript service calls
   - **Missing**: `p_exclude_event_id` parameter was not in original function
   - **Error**: `POST /rest/v1/rpc/get_accessible_calendar_events` → 400

3. **Google Calendar Config - 406 Error**
   - **Problem**: Overly restrictive RLS policy blocking legitimate queries
   - **Solution**: Split single `all_policy` into separate SELECT/INSERT/UPDATE/DELETE policies
   - **Error**: `GET /rest/v1/google_calendar_config?select=sync_enabled&user_id=eq.*` → 406

### 📝 Changes Made

- **TypeScript Service** (`src/services/calendarEventService.ts`)
  - Line 480: `is_active` → `is_available`

- **Database Migration** (`supabase/migrations/20251115210000_fix_calendar_rpc_functions.sql`)
  - Fixed `is_room_available()` function signature
  - Added missing `p_exclude_event_id` parameter
  - Recreated `google_calendar_config` RLS policies
  - Added verification checks for all dependencies

- **Documentation** (`FIX_CALENDAR_LOADING.md`)
  - Detailed explanation of each issue
  - Step-by-step migration instructions
  - Verification commands
  - Multiple application methods (Dashboard/CLI/psql)

- **Helper Scripts**
  - `apply-calendar-fix-migration.mjs` - Node.js migration script
  - `apply-calendar-fix-migration.ts` - TypeScript migration script

## Test Plan

### Prerequisites
- [ ] Apply the database migration first (see instructions in `FIX_CALENDAR_LOADING.md`)

### Manual Testing Steps

1. **Apply Database Migration**
   ```bash
   # Option 1: Supabase Dashboard
   # Go to https://gfsokdunlgahmjdarwaf.supabase.co/project/_/sql
   # Copy content from: supabase/migrations/20251115210000_fix_calendar_rpc_functions.sql
   # Paste and run

   # Option 2: CLI
   npx supabase db push
   ```

2. **Verify Migration Applied**
   - [ ] Check `is_room_available` function exists with 6 parameters
   - [ ] Check `google_calendar_config` has 4 separate RLS policies
   - [ ] Check `get_accessible_calendar_events` function exists

3. **Test Calendar Page Loading**
   - [ ] Navigate to `/calendar` page
   - [ ] Open browser DevTools → Network tab
   - [ ] Reload page
   - [ ] Verify NO 400/406 errors in network requests:
     - ✅ `GET /rest/v1/meeting_rooms` → 200 OK
     - ✅ `POST /rest/v1/rpc/get_accessible_calendar_events` → 200 OK
     - ✅ `GET /rest/v1/google_calendar_config` → 200 OK

4. **Test Calendar Functionality**
   - [ ] Page loads without errors
   - [ ] Calendar events display correctly
   - [ ] Event type filter dropdown works
   - [ ] Month/Week/Day/List views all load
   - [ ] "Create Event" dialog opens
   - [ ] Meeting room dropdown populates (if rooms exist)
   - [ ] Date navigation (prev/next/today) works

5. **Test Meeting Room Availability**
   - [ ] Create a new event with a meeting room
   - [ ] Verify room availability check works
   - [ ] Try to create overlapping event → should show error

6. **Test Google Calendar Integration** (if configured)
   - [ ] Google Calendar connection status displays correctly
   - [ ] Settings dialog opens without errors

### Expected Results

- ✅ All network requests return 2xx status codes
- ✅ Calendar page loads completely
- ✅ No console errors related to calendar
- ✅ All calendar features functional
- ✅ Meeting room queries work correctly

### Regression Testing

- [ ] Test other pages to ensure no breakage
- [ ] Test interview scheduling (uses calendar events)
- [ ] Test user permissions (RLS policies)

## Migration Instructions

**IMPORTANT**: The database migration MUST be applied for this fix to work.

See detailed instructions in `FIX_CALENDAR_LOADING.md`

Quick steps:
1. Go to Supabase SQL Editor: https://gfsokdunlgahmjdarwaf.supabase.co/project/_/sql
2. Copy migration file content from: `supabase/migrations/20251115210000_fix_calendar_rpc_functions.sql`
3. Paste and click "Run"
4. Verify success messages
5. Test the calendar page

---

**Related Issues**: Fixes calendar page not loading with multiple API errors
**Breaking Changes**: None (backward compatible)
**Dependencies**: Requires migrations 20251115000003 and 20251115120000
