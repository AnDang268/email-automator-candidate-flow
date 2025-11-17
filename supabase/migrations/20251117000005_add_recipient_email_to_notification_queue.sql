/**
 * Add recipient_email column to notification_queue table
 *
 * Problem:
 * The UnifiedEmailService and other services are inserting into notification_queue
 * using 'recipient_email' column, but the table only has 'recipients' (array).
 * This causes error: "column 'recipient_email' does not exist" (42703)
 *
 * Solution:
 * Add recipient_email column for backward compatibility.
 * Keep recipients array for batch emails.
 */

-- Add recipient_email column if it doesn't exist
ALTER TABLE notification_queue
  ADD COLUMN IF NOT EXISTS recipient_email TEXT;

-- Add index for faster lookups by recipient
CREATE INDEX IF NOT EXISTS idx_notification_queue_recipient_email
  ON notification_queue(recipient_email)
  WHERE recipient_email IS NOT NULL;

-- Make recipients column nullable (since we now have recipient_email as alternative)
ALTER TABLE notification_queue
  ALTER COLUMN recipients DROP NOT NULL;

-- Add comment
COMMENT ON COLUMN notification_queue.recipient_email IS
  'Single recipient email address (alternative to recipients array for single-recipient emails)';

-- Log the change
DO $$
BEGIN
  RAISE NOTICE '✅ Added recipient_email column to notification_queue table';
  RAISE NOTICE '📝 Services can now use either recipient_email (single) or recipients (array)';
END $$;
