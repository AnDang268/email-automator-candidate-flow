# Fix for Status Change and Email Automation Issues

## Problem Identified

The main issue is that the `auto_email_trigger` function exists in the database but was **never attached to the applications table**. This means:

1. When application status changes, no webhook queue entries are created
2. No emails are sent because the automation trigger never fires
3. Users see the "Lỗi cập nhật" (Update Error) message

## Root Cause

The migration files contain:

- ✅ `auto_email_trigger()` function definition
- ❌ Missing `CREATE TRIGGER` statement to attach the function to the applications table

## Solution

### 1. Apply Database Migration

Execute this SQL in your Supabase database (SQL Editor):

```sql
-- Fix missing email automation trigger
-- The auto_email_trigger function exists but was never attached to the applications table

-- Drop any existing trigger first (in case it exists with different name)
DROP TRIGGER IF EXISTS trigger_auto_email ON public.applications;
DROP TRIGGER IF EXISTS trigger_email_automation ON public.applications;
DROP TRIGGER IF EXISTS auto_email_trigger_applications ON public.applications;

-- Create the missing trigger to attach auto_email_trigger function to applications table
CREATE TRIGGER trigger_auto_email
    AFTER UPDATE ON public.applications
    FOR EACH ROW
    EXECUTE FUNCTION public.auto_email_trigger();

-- Add comment to document the fix
COMMENT ON TRIGGER trigger_auto_email ON public.applications IS
'Triggers email automation when application status changes. Fixed missing trigger attachment.';
```

### 2. Verify the Fix

After applying the SQL:

1. **Check trigger exists:**

```sql
SELECT * FROM information_schema.triggers
WHERE trigger_name = 'trigger_auto_email'
AND event_object_table = 'applications';
```

2. **Test status change:**
   - Update a candidate's status in the UI
   - Check if webhook_queue entries are created:

```sql
SELECT * FROM webhook_queue
WHERE operation = 'SEND_EMAIL'
ORDER BY created_at DESC LIMIT 5;
```

### 3. Test Email Automation

1. Go to the Email Automation Test component
2. Click "Kiểm tra Queue" to see unprocessed webhooks
3. Click "Xử lý Email" to process the queue
4. Check Email Logs for sent emails

## Additional Improvements Made

### Enhanced Error Handling

Updated `StatusUpdateDialog.tsx` with better error messages:

- RLS permission errors
- Network connection issues
- Duplicate data errors
- Generic error fallbacks

### Debugging

The app has extensive console logging. Check browser DevTools Console for:

- Status update flow
- Authentication state
- Database operation results
- Error details

## Expected Behavior After Fix

1. **Status Change:** Candidate status updates successfully
2. **Webhook Creation:** Entry appears in `webhook_queue` table
3. **Email Processing:** Background function processes webhooks
4. **Email Sent:** Entry appears in `email_logs` table
5. **User Feedback:** Success toast notification

## Troubleshooting

If issues persist after applying the fix:

1. **Check Authentication:**
   - Ensure user is properly logged in
   - Verify RLS policies allow the operation

2. **Check Network:**
   - Verify connection to Supabase
   - Check for CORS issues

3. **Check Logs:**
   - Browser console for frontend errors
   - Supabase logs for backend errors
   - Database logs for trigger execution

## Testing Scenarios

Test these scenarios after applying the fix:

1. ✅ Change status to INTERVIEW → Should create webhook + send interview invitation
2. ✅ Change status to ACCEPT → Should create webhook + send job offer
3. ✅ Change status to REJECT → Should create webhook + send polite rejection
4. ✅ Change status to PENDING → Should update but not trigger email
5. ✅ Update other fields (position, notes) → Should update without email trigger

## Files Modified

1. `supabase/migrations/20250130000000_fix_missing_email_trigger.sql` - Database trigger fix
2. `src/components/StatusUpdateDialog.tsx` - Enhanced error handling
3. `DATABASE_FIX_INSTRUCTIONS.md` - This documentation
