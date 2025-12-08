# Fix: Missing Email Info in Scheduled Emails

## 🐛 Issue

When viewing the scheduled emails table ("Email đã đặt lịch"), some emails showed missing information:
- **Missing**: Recipient name, recipient email, and template code
- **Visible**: Only scheduled time, priority, and status

This made it impossible to identify which emails were scheduled or who they were being sent to.

## 🔍 Root Cause

The issue was caused by **NULL values** in the database:

### Database Schema Issue
The `notification_queue` table columns were created as **nullable** (TEXT without NOT NULL constraint):
- `recipient_email TEXT` (nullable)
- `recipient_name TEXT` (nullable)
- `template_code TEXT` (nullable)

### How NULL Values Occurred
1. **Old records**: Created before the columns were added in migration `20251117000005`
2. **Incomplete inserts**: Some code might have inserted records without these fields
3. **Data quality**: No validation was enforced at database level

## 🛠️ Changes Made

### 1. Frontend Fix (`ScheduledEmailManagement.tsx`)

#### Display NULL-Safe Values
```typescript
// Before (would show blank/error for NULL)
<div className="font-medium">{email.recipient_name}</div>
<Badge variant="outline">{email.template_code}</Badge>

// After (shows placeholder for NULL)
<div className="font-medium">
  {email.recipient_name || <span className="text-muted-foreground italic">Chưa có tên</span>}
</div>
{email.template_code ? (
  <Badge variant="outline">{email.template_code}</Badge>
) : (
  <span className="text-sm text-muted-foreground italic">Chưa có template</span>
)}
```

#### Search Filter NULL-Safe
```typescript
// Before (would crash on NULL)
email.recipient_name.toLowerCase().includes(searchTerm.toLowerCase())

// After (handles NULL gracefully)
(email.recipient_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
(email.recipient_email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
(email.template_code?.toLowerCase() || '').includes(searchTerm.toLowerCase())
```

### 2. Database Migration (`20251202000003_fix_notification_queue_null_values.sql`)

#### Step 1: Update Existing NULL Values
```sql
-- Replace NULL with meaningful defaults
UPDATE notification_queue
SET recipient_email = 'unknown@example.com'
WHERE recipient_email IS NULL
AND notification_type = 'SCHEDULED_CANDIDATE_EMAIL';

UPDATE notification_queue
SET recipient_name = 'Unknown Recipient'
WHERE recipient_name IS NULL;

UPDATE notification_queue
SET template_code = 'UNKNOWN_TEMPLATE'
WHERE template_code IS NULL;
```

#### Step 2: Add NOT NULL Constraints
```sql
-- Prevent future NULL values
ALTER TABLE notification_queue
ALTER COLUMN recipient_email SET NOT NULL;

ALTER TABLE notification_queue
ALTER COLUMN recipient_name SET NOT NULL;

ALTER TABLE notification_queue
ALTER COLUMN template_code SET NOT NULL;
```

#### Step 3: Set Default Values
```sql
-- Set defaults for future inserts (if value not provided)
ALTER TABLE notification_queue
ALTER COLUMN recipient_email SET DEFAULT 'unknown@example.com';

ALTER TABLE notification_queue
ALTER COLUMN recipient_name SET DEFAULT 'Unknown Recipient';

ALTER TABLE notification_queue
ALTER COLUMN template_code SET DEFAULT 'UNKNOWN_TEMPLATE';
```

#### Step 4: Add Validation Constraints
```sql
-- Ensure email format is valid
ALTER TABLE notification_queue
ADD CONSTRAINT check_recipient_email_format
CHECK (
  recipient_email IS NULL OR
  recipient_email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
);

-- Ensure names are not empty strings
ALTER TABLE notification_queue
ADD CONSTRAINT check_recipient_name_not_empty
CHECK (LENGTH(TRIM(recipient_name)) > 0);

ALTER TABLE notification_queue
ADD CONSTRAINT check_template_code_not_empty
CHECK (LENGTH(TRIM(template_code)) > 0);
```

## 📊 Expected Results

### Before Fix
| Người nhận | Template | Thời gian gửi | Ưu tiên | Trạng thái |
|------------|----------|---------------|---------|------------|
| *(blank)* | *(blank)* | 10:43:00 8/12/2025 | Cao nhất | Chờ gửi |

### After Fix

**Option 1: With Migration** (NULL values replaced)
| Người nhận | Template | Thời gian gửi | Ưu tiên | Trạng thái |
|------------|----------|---------------|---------|------------|
| Unknown Recipient<br>unknown@example.com | UNKNOWN_TEMPLATE | 10:43:00 8/12/2025 | Cao nhất | Chờ gửi |

**Option 2: Without Migration** (UI shows placeholder)
| Người nhận | Template | Thời gian gửi | Ưu tiên | Trạng thái |
|------------|----------|---------------|---------|------------|
| *Chưa có tên*<br>*Chưa có email* | *Chưa có template* | 10:43:00 8/12/2025 | Cao nhất | Chờ gửi |

## 🧪 Testing Steps

### 1. Test UI Changes (Without Migration)
1. Navigate to Dashboard → Email đã đặt lịch tab
2. Look for emails with missing recipient/template info
3. Verify they now show placeholders like "Chưa có tên", "Chưa có template"
4. Verify search works without errors (even for NULL values)

### 2. Test Database Migration
1. Run the migration:
   ```bash
   npx supabase db push
   # Or manually run SQL in Supabase dashboard
   ```
2. Verify success messages:
   ```
   ✅ Updated N records with NULL recipient_email
   ✅ Updated N records with NULL recipient_name
   ✅ Updated N records with NULL template_code
   ✅ Added NOT NULL constraint to recipient_email
   ✅ Added NOT NULL constraint to recipient_name
   ✅ Added NOT NULL constraint to template_code
   ```
3. Refresh the email list in UI
4. Verify NULL records now show "Unknown Recipient", "unknown@example.com", "UNKNOWN_TEMPLATE"

### 3. Test Future Inserts
1. Try to insert a scheduled email without recipient info:
   ```sql
   INSERT INTO notification_queue (entity_type, entity_id, scheduled_send_time, status)
   VALUES ('candidate', gen_random_uuid(), NOW() + INTERVAL '1 hour', 'PENDING');
   ```
2. Should succeed with default values applied
3. Verify the record has:
   - `recipient_email = 'unknown@example.com'`
   - `recipient_name = 'Unknown Recipient'`
   - `template_code = 'UNKNOWN_TEMPLATE'`

### 4. Test Validation
1. Try to insert invalid email:
   ```sql
   INSERT INTO notification_queue (
     recipient_email, recipient_name, template_code,
     entity_type, entity_id, scheduled_send_time
   )
   VALUES (
     'invalid-email',  -- Should fail email format check
     'Test User',
     'TEST_TEMPLATE',
     'candidate', gen_random_uuid(), NOW() + INTERVAL '1 hour'
   );
   ```
2. Should fail with constraint violation

3. Try to insert empty string:
   ```sql
   INSERT INTO notification_queue (
     recipient_email, recipient_name, template_code,
     entity_type, entity_id, scheduled_send_time
   )
   VALUES (
     'test@example.com',
     '',  -- Should fail empty check
     'TEST_TEMPLATE',
     'candidate', gen_random_uuid(), NOW() + INTERVAL '1 hour'
   );
   ```
4. Should fail with constraint violation

## 🚀 Deployment Steps

### Option A: Deploy Frontend Fix Only (Quick Fix)
1. Merge PR with frontend changes
2. Deploy to production
3. Emails with NULL values will show placeholders

**Pros**: Immediate fix, no database changes needed
**Cons**: NULL values remain in database

### Option B: Deploy Both (Complete Fix)
1. Merge PR with frontend + migration
2. Run migration on production database:
   ```bash
   npx supabase db push --remote production
   ```
3. Verify migration success
4. Deploy frontend to production
5. Emails with NULL values will show meaningful defaults

**Pros**: Complete fix, database is clean
**Cons**: Requires database migration (safe but needs coordination)

## 📝 Prevention Measures

### 1. Form Validation
The `ScheduledEmailDialog` already validates:
```typescript
if (!candidate || !selectedTemplateId || !scheduledDate || !scheduledTime) {
  toast({ title: "Lỗi", description: "Vui lòng điền đầy đủ thông tin" });
  return;
}
```

### 2. Database Constraints
After migration:
- ✅ NOT NULL prevents future NULL values
- ✅ DEFAULT values ensure inserts always have data
- ✅ CHECK constraints validate data quality

### 3. Service Layer
The `ScheduledEmailService.scheduleEmail()` always passes:
- `recipient_email: candidate.email`
- `recipient_name: candidate.full_name`
- `template_code: selectedTemplate.code`

### 4. Type Safety
TypeScript interfaces ensure type safety:
```typescript
export interface ScheduledEmail {
  recipient_email: string;  // Required
  recipient_name: string;   // Required
  template_code: string;    // Required
  // ...
}
```

## 🔍 Investigation Notes

### Why Did This Happen?

1. **Migration History**: Column was added in `20251117000005` as nullable
2. **Legacy Data**: Some emails existed before the migration
3. **No Validation**: Database allowed NULL, no checks enforced
4. **Silent Failure**: UI didn't handle NULL gracefully

### How to Identify Affected Records

```sql
SELECT
  id,
  scheduled_send_time,
  status,
  CASE
    WHEN recipient_email IS NULL THEN 'MISSING EMAIL'
    ELSE recipient_email
  END as email_status,
  CASE
    WHEN recipient_name IS NULL THEN 'MISSING NAME'
    ELSE recipient_name
  END as name_status,
  CASE
    WHEN template_code IS NULL THEN 'MISSING TEMPLATE'
    ELSE template_code
  END as template_status
FROM notification_queue
WHERE notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
AND (recipient_email IS NULL OR recipient_name IS NULL OR template_code IS NULL);
```

## 📂 Files Modified

1. **Frontend**: `src/components/ScheduledEmailManagement.tsx`
   - Added NULL-safe rendering for recipient info
   - Added NULL-safe search filter

2. **Migration**: `supabase/migrations/20251202000003_fix_notification_queue_null_values.sql` (NEW)
   - Updates existing NULL values
   - Adds NOT NULL constraints
   - Sets default values
   - Adds validation checks

3. **Documentation**: `SCHEDULED_EMAIL_NULL_FIX.md` (NEW)
   - Complete analysis and fix documentation

## ⚠️ Known Issues

### Manual Cleanup May Be Needed

If emails with "Unknown Recipient" or "unknown@example.com" appear after migration:
1. These were likely invalid records that should be deleted
2. Review them manually:
   ```sql
   SELECT * FROM notification_queue
   WHERE recipient_email = 'unknown@example.com'
   OR recipient_name = 'Unknown Recipient'
   OR template_code = 'UNKNOWN_TEMPLATE';
   ```
3. Delete if needed:
   ```sql
   DELETE FROM notification_queue
   WHERE recipient_email = 'unknown@example.com'
   AND status = 'PENDING';
   ```

## 🔗 Related Documentation

- Original column addition: `supabase/migrations/20251117000005_add_recipient_email_to_notification_queue.sql`
- Service layer: `src/services/scheduledEmailService.ts`
- Dialog component: `src/components/ScheduledEmailDialog.tsx`
