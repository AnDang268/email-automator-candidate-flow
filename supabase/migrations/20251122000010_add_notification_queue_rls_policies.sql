-- Migration: Add RLS policies for notification_queue
-- Date: 2025-11-22
-- Purpose: Allow authenticated users to manage scheduled emails in notification_queue

-- Enable RLS on notification_queue if not already enabled
ALTER TABLE notification_queue ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Users can view their own scheduled emails" ON notification_queue;
DROP POLICY IF EXISTS "Users can insert scheduled emails" ON notification_queue;
DROP POLICY IF EXISTS "Users can update their own scheduled emails" ON notification_queue;
DROP POLICY IF EXISTS "Users can delete their own scheduled emails" ON notification_queue;
DROP POLICY IF EXISTS "Admins can view all scheduled emails" ON notification_queue;
DROP POLICY IF EXISTS "Admins can manage all scheduled emails" ON notification_queue;

-- Policy 1: Authenticated users can view scheduled candidate emails
CREATE POLICY "Users can view scheduled candidate emails"
  ON notification_queue
  FOR SELECT
  TO authenticated
  USING (
    notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
  );

-- Policy 2: Authenticated users can insert scheduled candidate emails
CREATE POLICY "Users can insert scheduled candidate emails"
  ON notification_queue
  FOR INSERT
  TO authenticated
  WITH CHECK (
    notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
  );

-- Policy 3: Authenticated users can update PENDING scheduled emails
CREATE POLICY "Users can update pending scheduled emails"
  ON notification_queue
  FOR UPDATE
  TO authenticated
  USING (
    notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
    AND status = 'PENDING'
  )
  WITH CHECK (
    notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
  );

-- Policy 4: Authenticated users can delete PENDING scheduled emails
CREATE POLICY "Users can delete pending scheduled emails"
  ON notification_queue
  FOR DELETE
  TO authenticated
  USING (
    notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
    AND status = 'PENDING'
  );

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON notification_queue TO authenticated;

-- Add comments
COMMENT ON POLICY "Users can view scheduled candidate emails" ON notification_queue IS
  'Allow authenticated users to view scheduled candidate emails';

COMMENT ON POLICY "Users can insert scheduled candidate emails" ON notification_queue IS
  'Allow authenticated users to create scheduled candidate emails';

COMMENT ON POLICY "Users can update pending scheduled emails" ON notification_queue IS
  'Allow authenticated users to update only PENDING scheduled emails';

COMMENT ON POLICY "Users can delete pending scheduled emails" ON notification_queue IS
  'Allow authenticated users to delete only PENDING scheduled emails';

-- Verification
DO $$
BEGIN
  RAISE NOTICE '✅ RLS policies added for notification_queue table';
  RAISE NOTICE '📋 Policies created:';
  RAISE NOTICE '   - Users can view scheduled candidate emails (SELECT)';
  RAISE NOTICE '   - Users can insert scheduled candidate emails (INSERT)';
  RAISE NOTICE '   - Users can update pending scheduled emails (UPDATE)';
  RAISE NOTICE '   - Users can delete pending scheduled emails (DELETE)';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  Note: Only PENDING emails can be updated/deleted';
  RAISE NOTICE '⚠️  Note: Only SCHEDULED_CANDIDATE_EMAIL type is accessible';
END $$;
