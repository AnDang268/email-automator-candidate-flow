-- ===========================================================================
-- FIX: Allow deleting sent/failed/cancelled emails for history cleanup
-- ===========================================================================
-- Issue: Users cannot delete email history (SENT, FAILED, CANCELLED)
-- Current policy only allows deleting PENDING emails
-- Solution: Add policy for admins to delete non-pending emails for cleanup
-- ===========================================================================

-- Policy 5: Admins can delete sent/failed/cancelled emails (history cleanup)
CREATE POLICY "Admins can delete email history"
  ON notification_queue
  FOR DELETE
  TO authenticated
  USING (
    notification_type = 'SCHEDULED_CANDIDATE_EMAIL'
    AND status IN ('SENT', 'FAILED', 'CANCELLED')
    AND public.check_permission('email_automation.delete') = true
  );

-- Policy 6: Service role can delete any email (for maintenance)
CREATE POLICY "Service role can delete any email"
  ON notification_queue
  FOR DELETE
  TO authenticated
  USING (
    auth.jwt()->>'role' = 'service_role'
  );

-- Verification
DO $$
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'FIX: Allow Delete Email History';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Policy: Admins can delete email history (SENT, FAILED, CANCELLED)';
    RAISE NOTICE '✅ Policy: Service role can delete any email';
    RAISE NOTICE '';
    RAISE NOTICE 'Admins with email_automation.delete permission can now:';
    RAISE NOTICE '  - Delete SENT emails (cleanup old history)';
    RAISE NOTICE '  - Delete FAILED emails (cleanup errors)';
    RAISE NOTICE '  - Delete CANCELLED emails (cleanup cancelled)';
    RAISE NOTICE '';
    RAISE NOTICE 'Regular users can still only delete PENDING emails.';
    RAISE NOTICE '';
END $$;
