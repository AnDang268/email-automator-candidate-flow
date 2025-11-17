/**
 * Add missing columns to notification_queue table
 *
 * Problem:
 * Various services are inserting into notification_queue using columns that don't exist:
 * - recipient_email (single recipient)
 * - recipient_name (recipient's name)
 * - template_code (email template code)
 * - candidate_id (reference to candidate)
 * This causes errors: "column does not exist" (42703)
 *
 * Solution:
 * Add all potentially missing columns for backward compatibility.
 */

-- Add recipient_email column if it doesn't exist
ALTER TABLE notification_queue
  ADD COLUMN IF NOT EXISTS recipient_email TEXT;

-- Add recipient_name column if it doesn't exist
ALTER TABLE notification_queue
  ADD COLUMN IF NOT EXISTS recipient_name TEXT;

-- Add template_code column if it doesn't exist
ALTER TABLE notification_queue
  ADD COLUMN IF NOT EXISTS template_code TEXT;

-- Add candidate_id column if it doesn't exist
ALTER TABLE notification_queue
  ADD COLUMN IF NOT EXISTS candidate_id UUID;

-- Add sender_email column if it doesn't exist
ALTER TABLE notification_queue
  ADD COLUMN IF NOT EXISTS sender_email TEXT;

-- Add sender_name column if it doesn't exist
ALTER TABLE notification_queue
  ADD COLUMN IF NOT EXISTS sender_name TEXT;

-- Add notification_type column if it doesn't exist
ALTER TABLE notification_queue
  ADD COLUMN IF NOT EXISTS notification_type TEXT;

-- Add variables/metadata column if it doesn't exist
ALTER TABLE notification_queue
  ADD COLUMN IF NOT EXISTS variables JSONB;

-- Add metadata column if it doesn't exist
ALTER TABLE notification_queue
  ADD COLUMN IF NOT EXISTS metadata JSONB;

-- Add template_variables column if it doesn't exist
ALTER TABLE notification_queue
  ADD COLUMN IF NOT EXISTS template_variables JSONB;

-- Add related_entity_type column if it doesn't exist
ALTER TABLE notification_queue
  ADD COLUMN IF NOT EXISTS related_entity_type TEXT;

-- Add related_entity_id column if it doesn't exist
ALTER TABLE notification_queue
  ADD COLUMN IF NOT EXISTS related_entity_id UUID;

-- Add index for faster lookups by recipient
CREATE INDEX IF NOT EXISTS idx_notification_queue_recipient_email
  ON notification_queue(recipient_email)
  WHERE recipient_email IS NOT NULL;

-- Make recipients column nullable (since we now have recipient_email as alternative)
ALTER TABLE notification_queue
  ALTER COLUMN recipients DROP NOT NULL;

-- Add comments
COMMENT ON COLUMN notification_queue.recipient_email IS
  'Single recipient email address (alternative to recipients array)';
COMMENT ON COLUMN notification_queue.recipient_name IS
  'Recipient display name';
COMMENT ON COLUMN notification_queue.template_code IS
  'Email template code for rendering';
COMMENT ON COLUMN notification_queue.candidate_id IS
  'Reference to candidate if applicable';

-- Log the change
DO $$
BEGIN
  RAISE NOTICE '✅ Added missing columns to notification_queue table:';
  RAISE NOTICE '   - recipient_email, recipient_name';
  RAISE NOTICE '   - template_code, candidate_id';
  RAISE NOTICE '   - sender_email, sender_name';
END $$;
