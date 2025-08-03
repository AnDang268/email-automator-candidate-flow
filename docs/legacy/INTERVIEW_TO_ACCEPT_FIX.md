# Fix for Interview to Accept Status Transition Issue

## Problem Description

The status update from "INTERVIEW" to "ACCEPT" was not working properly:

- Status was not updating in the applications table
- No webhook was being inserted into the queue for sending emails
- Email automation was not triggering

## Root Causes Identified

1. **Webhook Constraint Issue**: The `webhook_queue_operation_check` constraint may not have included the `SEND_EMAIL` operation
2. **Trigger Logic Inconsistency**: Some migration files had inconsistent logic for checking `email_sent` flags (`NOT NEW.email_sent` vs `(NEW.email_sent IS NULL OR NEW.email_sent = false)`)
3. **Race Condition Potential**: Between frontend service updates and database triggers
4. **Missing Error Handling**: Limited debugging information when triggers fail

## Solution Implemented

### 1. Database Migration (`20250131030000_fix_interview_to_accept_transition.sql`)

#### A. Fixed Webhook Constraint

```sql
ALTER TABLE public.webhook_queue
ADD CONSTRAINT webhook_queue_operation_check
CHECK (operation IN (
    'INSERT', 'UPDATE', 'DELETE',
    'SEND_EMAIL', 'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET',
    'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME', 'UPDATE_STATUS'
));
```

#### B. Enhanced Auto Email Trigger

- **Robust Email Flag Checking**: `(NEW.email_sent IS NULL OR NEW.email_sent = false)`
- **Enhanced Error Handling**: Detailed logging and graceful error recovery
- **Race Condition Prevention**: Updates email flags in the same transaction
- **Comprehensive Logging**: Debug information for troubleshooting

#### C. Added Debugging Function

```sql
SELECT * FROM debug_status_transition('application-id', 'ACCEPT');
```

### 2. Frontend Service Updates (`src/services/candidateService.ts`)

#### A. Enhanced Logging

- Added detailed logging for status transitions
- Post-update verification logging
- Email flag reset confirmation

#### B. Maintained Robust Logic

- Proper email flag reset (`email_sent = false, auto_processed = false`)
- Status change detection
- Comprehensive error handling

### 3. Debugging Tools

#### A. Debug Script (`debug_status_transition.sql`)

- Step-by-step verification process
- Manual testing capabilities
- System state checking

#### B. Debug Function

- Real-time status transition testing
- Email condition validation
- Candidate and application state verification

## How to Apply the Fix

### 1. Run the Database Migration

```bash
# Apply the migration to your database
supabase db push
```

### 2. Verify the Fix is Applied

```sql
-- Check trigger exists
SELECT trigger_name FROM information_schema.triggers
WHERE trigger_name = 'trigger_auto_email';

-- Check function exists
SELECT proname FROM pg_proc WHERE proname = 'auto_email_trigger';

-- Check constraint
SELECT conname FROM pg_constraint
WHERE conname = 'webhook_queue_operation_check';
```

### 3. Test the Status Transition

1. Find an application with INTERVIEW status
2. Use the debug function to test: `SELECT * FROM debug_status_transition('app-id', 'ACCEPT');`
3. Update status through the UI or manually
4. Verify webhook queue entry is created

## Testing the Fix

### Manual Testing Process

1. **Find Test Application**:

```sql
SELECT a.id, c.full_name, a.status
FROM applications a
JOIN candidates c ON c.id = a.candidate_id
WHERE a.status = 'INTERVIEW'
LIMIT 1;
```

2. **Test Transition**:

```sql
SELECT * FROM debug_status_transition('your-app-id', 'ACCEPT');
```

3. **Update Status** (through UI or manually):

```sql
UPDATE applications
SET status = 'ACCEPT', email_sent = false, auto_processed = false
WHERE id = 'your-app-id';
```

4. **Verify Results**:

```sql
-- Check webhook was created
SELECT * FROM webhook_queue
WHERE payload->>'application_id' = 'your-app-id'
ORDER BY created_at DESC;

-- Check application updated
SELECT status, email_sent, auto_processed, email_template
FROM applications WHERE id = 'your-app-id';
```

## Expected Behavior After Fix

1. **Status Update**: Application status changes from "INTERVIEW" to "ACCEPT"
2. **Webhook Creation**: Entry created in `webhook_queue` with operation `SEND_EMAIL`
3. **Email Flags Updated**: `email_sent = true`, `auto_processed = true`
4. **Template Set**: `email_template = 'TEMPLATE_JOB_OFFER'`
5. **Audit Log**: Entry in `hr_actions` table

## Troubleshooting

### If Status Still Doesn't Update

1. **Check Trigger Attachment**:

```sql
SELECT * FROM information_schema.triggers
WHERE trigger_name = 'trigger_auto_email';
```

2. **Check Function Definition**:

```sql
SELECT proname, prosrc FROM pg_proc
WHERE proname = 'auto_email_trigger';
```

3. **Test Transition Validation**:

```sql
SELECT validate_status_transition('INTERVIEW', 'ACCEPT');
```

### If No Webhook is Created

1. **Check Constraint**:

```sql
SELECT consrc FROM pg_constraint
WHERE conname = 'webhook_queue_operation_check';
```

2. **Manual Webhook Test**:

```sql
INSERT INTO webhook_queue (table_name, operation, payload)
VALUES ('test', 'SEND_EMAIL', '{}'::jsonb);
```

3. **Check Trigger Execution**:

```sql
-- Enable debug logging
SET log_min_messages = 'debug1';
-- Then test the update
```

## Key Files Modified

1. `supabase/migrations/20250131030000_fix_interview_to_accept_transition.sql` - Main fix
2. `src/services/candidateService.ts` - Enhanced logging
3. `debug_status_transition.sql` - Debug script
4. `INTERVIEW_TO_ACCEPT_FIX.md` - This documentation

## Prevention for Future

1. **Always test status transitions** in development before deploying
2. **Use the debug function** to validate transitions work correctly
3. **Monitor webhook queue** for email automation entries
4. **Check application audit logs** for status change tracking

## Support

If the issue persists after applying this fix:

1. Run the debug script step by step
2. Check application logs for detailed error messages
3. Verify database permissions and constraints
4. Test with a fresh application in INTERVIEW status
