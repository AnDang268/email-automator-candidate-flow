# Bug Fix: NotificationBell 404 Error - RESOLVED

## 🐛 Issue Identified

**Error**: `404 (Not Found)` when accessing `contract_notifications` table
**Location**: [NotificationBell.tsx](src/components/NotificationBell.tsx)
**Root Cause**: The `contract_notifications` table doesn't exist in the database

## ✅ Solution Implemented

Created database migration: [003_create_contract_notifications.sql](database/migrations/003_create_contract_notifications.sql)

### What the Migration Creates

1. **Table Structure**:
   - `id` (uuid, primary key)
   - `contract_id` (uuid, foreign key to contracts)
   - `notification_type` (EXPIRY_WARNING | RENEWAL_DUE | PAYMENT_DUE)
   - `alert_date` (date)
   - `days_before_expiry` (integer)
   - `status` (PENDING | SENT | FAILED)
   - `notification_title` (text)
   - `notification_message` (text)
   - `email_recipients` (text array)
   - `email_sent_at`, `email_error` (tracking fields)
   - `created_at`, `updated_at` (timestamps)

2. **Performance Indexes**:
   - `idx_contract_notifications_contract_id`
   - `idx_contract_notifications_status`
   - `idx_contract_notifications_alert_date`

3. **Security**:
   - Row Level Security (RLS) enabled
   - Policy: `contract_notifications_all_authenticated` for authenticated users

4. **Automation**:
   - Trigger function for auto-updating `updated_at` field

## 📋 How to Apply the Fix

### Method 1: Supabase SQL Editor (Recommended) ⭐

1. Open: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql
2. Click "New Query"
3. Copy entire contents of `database/migrations/003_create_contract_notifications.sql`
4. Paste and click "Run" (or `Ctrl+Enter`)
5. Verify with:
   ```sql
   SELECT COUNT(*) FROM contract_notifications;
   ```

### Method 2: Command Line

```bash
# If you have correct DB password
export DB_PASSWORD="your_password"
npm run db:create-notifications
```

## 🔍 Verification Steps

After running the migration:

1. **Check table exists**:
   ```sql
   SELECT table_name
   FROM information_schema.tables
   WHERE table_name = 'contract_notifications';
   ```

2. **Check RLS enabled**:
   ```sql
   SELECT tablename, rowsecurity
   FROM pg_tables
   WHERE tablename = 'contract_notifications';
   ```

3. **Test in browser**:
   - Refresh the Asset Management page
   - Check browser console - 404 error should be gone
   - NotificationBell icon should work without errors

## 📁 Files Created/Modified

### New Files
- ✅ `database/migrations/003_create_contract_notifications.sql` - Main migration
- ✅ `scripts/create-contract-notifications.ts` - Migration runner (PostgreSQL)
- ✅ `scripts/create-notifications-supabase.ts` - Migration runner (Supabase)
- ✅ `FIX_NOTIFICATION_BUG.md` - Detailed fix instructions
- ✅ `BUG_FIX_SUMMARY.md` - This file

### Modified Files
- ✅ `package.json` - Added `db:create-notifications` script

## 🎯 Expected Outcome

After applying this fix:
- ✅ No more 404 errors in browser console
- ✅ NotificationBell component loads without errors
- ✅ Contract expiry notifications system ready to use
- ✅ Database properly structured for notification tracking

## 📊 Component Behavior

The [NotificationBell](src/components/NotificationBell.tsx) component:
- Queries `contract_notifications` table for PENDING notifications
- Shows alerts for contracts expiring in 90, 30, 7, and 1 days
- Auto-generates notifications based on contract end dates
- Allows marking notifications as read
- Links to contracts management page

## 🔐 Security Notes

- RLS policies ensure only authenticated users can access notifications
- All queries are permission-checked
- Error handling includes graceful degradation for missing permissions

## 📝 Next Steps

1. Run the migration via Supabase SQL Editor (Method 1 above)
2. Refresh your browser
3. Verify the bug is fixed
4. (Optional) Test contract notifications by:
   - Creating a contract with an end date 30 days from now
   - NotificationBell should show an alert

## 🔗 Related Files

- Component: [src/components/NotificationBell.tsx](src/components/NotificationBell.tsx)
- Migration: [database/migrations/003_create_contract_notifications.sql](database/migrations/003_create_contract_notifications.sql)
- Contracts Table: See `.claude/alltable` for schema reference

---

**Status**: ✅ Fix ready to deploy
**Created**: 2025-10-10
**Migration Number**: 003
**Priority**: High (fixes visible error in production)
