-- Drop old restrictive select/insert/update/delete policies
DROP POLICY IF EXISTS "Users can view scheduled candidate emails" ON public.notification_queue;
DROP POLICY IF EXISTS "Users can insert scheduled candidate emails" ON public.notification_queue;
DROP POLICY IF EXISTS "Users can update pending scheduled emails" ON public.notification_queue;
DROP POLICY IF EXISTS "Users can delete pending scheduled emails" ON public.notification_queue;

-- Create new policies that support both candidate emails and calendar events
CREATE POLICY "Users can view scheduled notifications"
  ON public.notification_queue
  FOR SELECT
  TO authenticated
  USING (
    notification_type = 'SCHEDULED_CANDIDATE_EMAIL' OR entity_type = 'calendar_event'
  );

CREATE POLICY "Users can insert scheduled notifications"
  ON public.notification_queue
  FOR INSERT
  TO authenticated
  WITH CHECK (
    notification_type = 'SCHEDULED_CANDIDATE_EMAIL' OR entity_type = 'calendar_event'
  );

CREATE POLICY "Users can update pending notifications"
  ON public.notification_queue
  FOR UPDATE
  TO authenticated
  USING (
    (notification_type = 'SCHEDULED_CANDIDATE_EMAIL' OR entity_type = 'calendar_event')
    AND status = 'PENDING'
  )
  WITH CHECK (
    notification_type = 'SCHEDULED_CANDIDATE_EMAIL' OR entity_type = 'calendar_event'
  );

CREATE POLICY "Users can delete pending notifications"
  ON public.notification_queue
  FOR DELETE
  TO authenticated
  USING (
    (notification_type = 'SCHEDULED_CANDIDATE_EMAIL' OR entity_type = 'calendar_event')
    AND status = 'PENDING'
  );
