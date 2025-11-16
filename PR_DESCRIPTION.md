# PR: Add Calendar Integration with Interview Scheduling and Email Notifications

## Summary

Comprehensive calendar integration with interview scheduling, email notifications, and Google Calendar sync support.

### Major Features
- **Calendar Event Management**: Create, update, delete calendar events with automatic interview scheduling
- **Email Notifications**: Configurable email notifications for interviewers and candidates (candidate OFF by default)
- **Google Calendar OAuth**: Store OAuth tokens in app_config (not separate table) per user requirements
- **Duplicate Prevention**: Prevent duplicate evaluations (1 hour window) and calendar events
- **Delete Evaluation**: Single and bulk deletion with proper verification and reload
- **Auto Interview Stage Detection**: Automatically detect next interview stage from evaluation history

### Database Changes
- Add `can_be_interviewer` and `can_be_hr_contact` columns to `company_contacts`
- Create `calendar_events` table with RLS policies
- Create `calendar_shares` table for sharing functionality
- Store Google Calendar OAuth tokens in `app_config` table (user-specific keys)

### Key Files Modified
- `src/services/googleCalendarService.ts`: OAuth now uses app_config (no separate table)
- `src/services/interviewSchedulingService.ts`: Respect routing template rules for interviewer selection
- `src/services/calendarEventService.ts`: Duplicate event prevention
- `src/components/CandidateEvaluationDialog.tsx`: Auto-create calendar events, duplicate prevention
- `src/pages/EvaluationReport.tsx`: Delete single and bulk duplicate evaluations

### Bug Fixes
- **406 Error**: Remove google_calendar_config table queries (uses app_config)
- **400 Error**: Add can_be_interviewer column to company_contacts
- **Duplicate Events**: Check before creating calendar events
- **Duplicate Evaluations**: Prevent within 1 hour window
- **Interview Stage**: Auto-detect from previous evaluation history

## Test plan
- [ ] Run SQL migrations in Supabase Dashboard:
  - [ ] `supabase/migrations/20251116120000_ensure_calendar_tables_exist.sql`
  - [ ] `supabase/migrations/20251116130000_add_interviewer_fields_to_company_contacts.sql`
- [ ] Verify no 406/400 database errors after migrations
- [ ] Test creating evaluation with next interview date → auto-creates calendar event
- [ ] Test interview scheduling dialog loads interviewers from routing template
- [ ] Test duplicate evaluation prevention (within 1 hour)
- [ ] Test duplicate calendar event prevention
- [ ] Test delete single evaluation and bulk duplicate cleanup
- [ ] Test email notification toggles (interviewer ON, candidate OFF by default)
- [ ] Test Google Calendar Settings dialog shows "not configured" warning without errors

## Commits (17 total)

1. `feat: Add calendar functionality and interview email notifications`
2. `fix: Disable automatic candidate emails (HR sends manually)`
3. `feat: Add UI config to toggle email notifications`
4. `feat: Add resend email button`
5. `feat: Add calendar sharing email notification`
6. `fix: Pre-fill interview date from evaluation`
7. `fix: Add can_be_interviewer column`
8. `feat: Remove hardcoded .env config for Google Calendar`
9. `feat: Auto-create calendar event when saving evaluation`
10. `fix: Improve interview scheduling and prevent duplicate evaluations`
11. `fix: Respect routing template rules in interviewer selection`
12. `feat: Add delete evaluation and clean duplicates functionality`
13. `fix: Improve delete evaluation with proper error handling`
14. `fix: Prevent duplicate calendar events`
15. `docs: Add SQL scripts to fix 406/400 database errors`
16. `docs: Add RLS policy fix script for 406/400 errors`
17. `fix: Migrate Google Calendar OAuth to app_config table`
