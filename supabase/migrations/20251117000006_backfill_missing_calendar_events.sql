/**
 * Backfill missing calendar events for existing interview schedules
 *
 * This script creates calendar events for interview schedules that don't have one yet.
 * This is needed because the original trigger was failing silently.
 */

-- Create calendar events for all interview schedules that don't have one
INSERT INTO calendar_events (
  title,
  description,
  event_type,
  start_date,
  start_time,
  end_date,
  end_time,
  location,
  location_type,
  meeting_link,
  organizer_id,
  organizer_name,
  organizer_email,
  attendees,
  interview_schedule_id,
  candidate_id,
  application_id,
  reminders,
  created_by,
  status,
  visibility
)
SELECT
  'Phỏng vấn: ' || COALESCE(c.full_name, 'Ứng viên') || ' - ' || COALESCE(a.position, c.position, s.interview_round) as title,
  'Phỏng vấn vòng ' || s.interview_round || ' cho vị trí ' || COALESCE(a.position, c.position, 'N/A') as description,
  'interview' as event_type,
  s.scheduled_date as start_date,
  s.scheduled_time as start_time,
  s.scheduled_date as end_date,
  (s.scheduled_time::time + (s.duration_minutes || ' minutes')::interval)::time as end_time,
  s.location,
  s.location_type,
  s.meeting_link,
  s.created_by as organizer_id,
  COALESCE(s.interviewer_name, 'HR Department') as organizer_name,
  COALESCE(s.interviewer_email, 'nhansu@kienthanhtin.com') as organizer_email,
  jsonb_build_array(
    jsonb_build_object(
      'user_id', COALESCE(s.interviewer_id::text, ''),
      'name', s.interviewer_name,
      'email', s.interviewer_email,
      'status', 'pending'
    )
  ) as attendees,
  s.id as interview_schedule_id,
  s.candidate_id,
  s.application_id,
  '[{"minutes_before": 1440, "method": "email"}, {"minutes_before": 60, "method": "notification"}]'::jsonb as reminders,
  s.created_by,
  CASE
    WHEN s.status = 'cancelled' THEN 'cancelled'
    WHEN s.status = 'completed' THEN 'completed'
    ELSE 'scheduled'
  END as status,
  'public' as visibility
FROM interview_schedules s
LEFT JOIN candidates c ON s.candidate_id = c.id
LEFT JOIN applications a ON a.candidate_id = c.id AND a.id = s.application_id
LEFT JOIN calendar_events ce ON ce.interview_schedule_id = s.id
WHERE ce.id IS NULL;  -- Only for schedules without calendar events

-- Log how many were created
DO $$
DECLARE
  count_created INTEGER;
BEGIN
  SELECT COUNT(*) INTO count_created
  FROM interview_schedules s
  INNER JOIN calendar_events ce ON ce.interview_schedule_id = s.id
  WHERE ce.created_at >= NOW() - INTERVAL '1 minute';

  RAISE NOTICE '✅ Backfilled % calendar events for existing interview schedules', count_created;
END $$;
