# 🎯 Interview Routing System - Multi-Round Interview Workflow

**Comprehensive Design for Automated Interview Scheduling and Evaluation Flow**

---

## 📋 Table of Contents

1. [System Overview](#system-overview)
2. [Interview Stages & Flow](#interview-stages--flow)
3. [Database Schema](#database-schema)
4. [Routing Logic](#routing-logic)
5. [Email Automation](#email-automation)
6. [API Services](#api-services)
7. [UI Components](#ui-components)
8. [Implementation Plan](#implementation-plan)

---

## System Overview

### Current State
- ✅ Evaluation system with 4 stages: `screening`, `interview_r1`, `interview_r2`, `final_decision`
- ✅ Evaluation types: `accept`, `reject`, `hold`, `forward`
- ✅ Basic evaluation recording and history tracking
- ❌ No automated interview scheduling
- ❌ No automated email notifications to next interviewers
- ❌ No interview routing workflow

### Target State
- ✅ Automatic progression through interview rounds
- ✅ Auto-assign interviewers based on department/role
- ✅ Auto-send email invitations to interviewers
- ✅ Track interview schedules and completion
- ✅ Reminder emails for pending evaluations
- ✅ Candidate status updates with email notifications

---

## Interview Stages & Flow

### Stage Progression Map

```
┌─────────────────────────────────────────────────────────────────┐
│                    CANDIDATE APPLICATION                         │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
              ┌──────────────────────┐
              │  1. CV SCREENING     │ ← HR reviews CV
              │     (screening)       │
              └──────────┬───────────┘
                         │
                ┌────────┼────────┐
                │                 │
            ACCEPT            REJECT → END
                │
                ▼
     ┌──────────────────────┐
     │  2. INTERVIEW R1      │ ← Technical/Team Lead
     │   (interview_r1)      │
     └──────────┬───────────┘
                │
       ┌────────┼────────┐
       │                 │
   ACCEPT            REJECT → END
       │
       ▼
┌──────────────────────┐
│  3. INTERVIEW R2      │ ← Manager/Director
│   (interview_r2)      │
└──────────┬───────────┘
           │
  ┌────────┼────────┐
  │                 │
ACCEPT          REJECT → END
  │
  ▼
┌──────────────────────┐
│  4. FINAL DECISION    │ ← HR finalizes offer
│  (final_decision)     │
└──────────────────────┘
           │
  ┌────────┴────────┐
  │                 │
ACCEPT          REJECT
  │                 │
OFFER           REJECTION
SENT            SENT
```

### Stage Rules

| Stage | Who Evaluates | Decision Types | Next Action |
|-------|--------------|----------------|-------------|
| **CV Screening** | HR Admin/Staff | accept, reject, hold | If accept → Schedule R1 interview |
| **Interview R1** | Technical Lead/Senior | accept, reject, hold, forward | If accept → Schedule R2 interview |
| **Interview R2** | Manager/Director | accept, reject, hold, forward | If accept → Final decision |
| **Final Decision** | HR Admin + Manager | accept, reject | If accept → Send offer letter |

---

## Database Schema

### 1. New Table: `interview_schedules`

Tracks all scheduled interviews and their status.

```sql
CREATE TABLE interview_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Links
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  application_id UUID REFERENCES applications(id) ON DELETE SET NULL,
  evaluation_id UUID REFERENCES candidate_evaluations(id) ON DELETE SET NULL,

  -- Interview details
  interview_round VARCHAR(20) NOT NULL, -- 'interview_r1', 'interview_r2'
  scheduled_date TIMESTAMPTZ NOT NULL,
  scheduled_time TIME NOT NULL,
  duration_minutes INTEGER DEFAULT 60,
  location VARCHAR(255), -- 'Office', 'Google Meet', 'Zoom', etc.
  meeting_link TEXT,

  -- Interviewer assignment
  interviewer_id UUID REFERENCES company_contacts(id) ON DELETE SET NULL,
  interviewer_name VARCHAR(255) NOT NULL,
  interviewer_email VARCHAR(255) NOT NULL,
  interviewer_role VARCHAR(50), -- 'technical_lead', 'manager', 'director'

  -- Status tracking
  status VARCHAR(20) NOT NULL DEFAULT 'scheduled',
  -- 'scheduled', 'confirmed', 'completed', 'cancelled', 'rescheduled', 'no_show'

  -- Notifications
  invitation_sent_at TIMESTAMPTZ,
  reminder_sent_at TIMESTAMPTZ,
  confirmed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,

  -- Notes
  notes TEXT,
  cancellation_reason TEXT,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Indexes
CREATE INDEX idx_interview_schedules_candidate ON interview_schedules(candidate_id);
CREATE INDEX idx_interview_schedules_interviewer ON interview_schedules(interviewer_id);
CREATE INDEX idx_interview_schedules_date ON interview_schedules(scheduled_date);
CREATE INDEX idx_interview_schedules_status ON interview_schedules(status);
```

### 2. Extend `candidate_evaluations` Table

Add fields for next interview scheduling.

```sql
ALTER TABLE candidate_evaluations
ADD COLUMN next_interview_date TIMESTAMPTZ,
ADD COLUMN next_interview_round VARCHAR(20),
ADD COLUMN next_interviewer_id UUID REFERENCES company_contacts(id),
ADD COLUMN next_interviewer_name VARCHAR(255),
ADD COLUMN interview_schedule_id UUID REFERENCES interview_schedules(id);
```

### 3. Extend `candidates` Table

Track current interview stage.

```sql
ALTER TABLE candidates
ADD COLUMN current_stage VARCHAR(20) DEFAULT 'screening',
-- 'screening', 'interview_r1', 'interview_r2', 'final_decision', 'offered', 'hired', 'rejected'

ADD COLUMN current_stage_updated_at TIMESTAMPTZ,
ADD COLUMN next_interview_scheduled BOOLEAN DEFAULT FALSE;
```

---

## Routing Logic

### Interview Routing Rules

```typescript
// src/services/interviewRoutingService.ts

interface InterviewRouteConfig {
  currentStage: EvaluationStage;
  decision: EvaluationType;
  nextStage: EvaluationStage | null;
  requiresInterviewer: boolean;
  autoSchedule: boolean;
  defaultInterviewerRole: string[];
}

const INTERVIEW_ROUTING_RULES: InterviewRouteConfig[] = [
  // CV Screening → Interview R1
  {
    currentStage: 'screening',
    decision: 'accept',
    nextStage: 'interview_r1',
    requiresInterviewer: true,
    autoSchedule: true,
    defaultInterviewerRole: ['technical_lead', 'senior_developer', 'team_lead']
  },

  // Interview R1 → Interview R2
  {
    currentStage: 'interview_r1',
    decision: 'accept',
    nextStage: 'interview_r2',
    requiresInterviewer: true,
    autoSchedule: true,
    defaultInterviewerRole: ['manager', 'director', 'department_head']
  },

  // Interview R2 → Final Decision
  {
    currentStage: 'interview_r2',
    decision: 'accept',
    nextStage: 'final_decision',
    requiresInterviewer: false,
    autoSchedule: false,
    defaultInterviewerRole: ['hr_admin', 'hr_manager']
  },

  // Rejection at any stage
  {
    currentStage: 'screening',
    decision: 'reject',
    nextStage: null,
    requiresInterviewer: false,
    autoSchedule: false,
    defaultInterviewerRole: []
  }
];
```

### Auto-Assign Interviewer Logic

```typescript
async function autoAssignInterviewer(
  candidateId: string,
  interviewRound: EvaluationStage,
  departmentId: string | null
): Promise<InterviewerAssignment> {

  // 1. Get interviewer role requirements
  const route = INTERVIEW_ROUTING_RULES.find(
    r => r.nextStage === interviewRound
  );

  if (!route || !route.requiresInterviewer) {
    throw new Error('No interviewer required for this stage');
  }

  // 2. Query available interviewers
  const interviewers = await supabase
    .from('company_contacts')
    .select('*')
    .eq('can_be_interviewer', true)
    .eq('is_active', true)
    .in('position_code', route.defaultInterviewerRole);

  // 3. Filter by department if specified
  let filteredInterviewers = interviewers.data || [];
  if (departmentId) {
    filteredInterviewers = filteredInterviewers.filter(
      i => i.department_id === departmentId
    );
  }

  // 4. Load balancing: Select interviewer with fewest pending interviews
  const interviewerLoads = await Promise.all(
    filteredInterviewers.map(async (interviewer) => {
      const { count } = await supabase
        .from('interview_schedules')
        .select('*', { count: 'exact', head: true })
        .eq('interviewer_id', interviewer.id)
        .in('status', ['scheduled', 'confirmed']);

      return { interviewer, pendingCount: count || 0 };
    })
  );

  // 5. Sort by load (ascending) and return least busy
  interviewerLoads.sort((a, b) => a.pendingCount - b.pendingCount);

  return {
    interviewer: interviewerLoads[0].interviewer,
    pendingInterviews: interviewerLoads[0].pendingCount
  };
}
```

---

## Email Automation

### Email Templates Required

#### 1. **INTERVIEW_INVITATION_TO_INTERVIEWER**
Sent to interviewer when assigned to evaluate a candidate.

**Template Code:** `INTERVIEW_INVITATION_TO_INTERVIEWER`

**Variables:**
- `{{interviewer_name}}` - Interviewer's full name
- `{{candidate_name}}` - Candidate's full name
- `{{interview_round}}` - Round name (R1, R2)
- `{{interview_date}}` - Scheduled date
- `{{interview_time}}` - Scheduled time
- `{{interview_location}}` - Location/meeting link
- `{{candidate_cv_link}}` - Link to candidate profile
- `{{evaluation_form_link}}` - Link to evaluation form

**Sample:**
```
Subject: [Interview Assignment] {{candidate_name}} - {{interview_round}}

Dear {{interviewer_name}},

You have been assigned to interview candidate {{candidate_name}} for {{interview_round}}.

📅 Date: {{interview_date}}
⏰ Time: {{interview_time}}
📍 Location: {{interview_location}}

📄 Candidate Profile: {{candidate_cv_link}}
📝 Evaluation Form: {{evaluation_form_link}}

Please review the candidate's profile before the interview and complete the evaluation form after the interview.

Thank you,
HR Team
```

#### 2. **INTERVIEW_REMINDER_TO_INTERVIEWER**
Reminder sent 24h before interview.

#### 3. **INTERVIEW_SCHEDULED_TO_CANDIDATE**
Notify candidate about upcoming interview.

#### 4. **INTERVIEW_RESCHEDULE_NOTIFICATION**
When interview is rescheduled.

#### 5. **EVALUATION_COMPLETED_TO_HR**
Notify HR when interviewer completes evaluation.

### Email Workflow

```typescript
// After creating interview schedule
async function sendInterviewNotifications(scheduleId: string) {
  const schedule = await getInterviewSchedule(scheduleId);

  // 1. Send invitation to interviewer
  await sendEmail({
    templateCode: 'INTERVIEW_INVITATION_TO_INTERVIEWER',
    to: schedule.interviewer_email,
    variables: {
      interviewer_name: schedule.interviewer_name,
      candidate_name: schedule.candidate_name,
      interview_round: formatRound(schedule.interview_round),
      interview_date: formatDate(schedule.scheduled_date),
      interview_time: schedule.scheduled_time,
      interview_location: schedule.location,
      candidate_cv_link: getCandidateProfileLink(schedule.candidate_id),
      evaluation_form_link: getEvaluationFormLink(schedule.id)
    }
  });

  // 2. Send confirmation to candidate
  await sendEmail({
    templateCode: 'INTERVIEW_SCHEDULED_TO_CANDIDATE',
    to: schedule.candidate_email,
    variables: { /* ... */ }
  });

  // 3. Schedule reminder (24h before)
  await scheduleReminderEmail(scheduleId, schedule.scheduled_date);
}
```

---

## API Services

### New Service: `interviewSchedulingService.ts`

```typescript
export class InterviewSchedulingService extends BaseService {

  /**
   * Create interview schedule when evaluation is accepted
   */
  async scheduleNextInterview(
    evaluationId: string,
    interviewDate: Date,
    interviewTime: string,
    location: string,
    meetingLink?: string
  ): Promise<ServiceResult<InterviewSchedule>> {

    // 1. Get evaluation details
    const evaluation = await this.getEvaluation(evaluationId);

    // 2. Determine next interview round
    const nextRound = this.getNextInterviewRound(evaluation.evaluation_stage);

    // 3. Auto-assign interviewer
    const assignment = await autoAssignInterviewer(
      evaluation.candidate_id,
      nextRound,
      evaluation.department_id
    );

    // 4. Create interview schedule
    const schedule = await supabase
      .from('interview_schedules')
      .insert({
        candidate_id: evaluation.candidate_id,
        application_id: evaluation.application_id,
        evaluation_id: evaluationId,
        interview_round: nextRound,
        scheduled_date: interviewDate,
        scheduled_time: interviewTime,
        location: location,
        meeting_link: meetingLink,
        interviewer_id: assignment.interviewer.id,
        interviewer_name: assignment.interviewer.full_name,
        interviewer_email: assignment.interviewer.email,
        interviewer_role: assignment.interviewer.position_code,
        status: 'scheduled'
      })
      .select()
      .single();

    // 5. Update evaluation with next interview info
    await supabase
      .from('candidate_evaluations')
      .update({
        next_interview_date: interviewDate,
        next_interview_round: nextRound,
        next_interviewer_id: assignment.interviewer.id,
        next_interviewer_name: assignment.interviewer.full_name,
        interview_schedule_id: schedule.data.id
      })
      .eq('id', evaluationId);

    // 6. Update candidate stage
    await supabase
      .from('candidates')
      .update({
        current_stage: nextRound,
        current_stage_updated_at: new Date().toISOString(),
        next_interview_scheduled: true
      })
      .eq('id', evaluation.candidate_id);

    // 7. Send email notifications
    await sendInterviewNotifications(schedule.data.id);

    return this.success(schedule.data);
  }

  /**
   * Get pending interviews for an interviewer
   */
  async getInterviewerPendingInterviews(
    interviewerId: string
  ): Promise<ServiceResult<InterviewSchedule[]>> {

    const { data, error } = await supabase
      .from('interview_schedules')
      .select(`
        *,
        candidates (
          id,
          full_name,
          email,
          phone,
          position_applied
        )
      `)
      .eq('interviewer_id', interviewerId)
      .in('status', ['scheduled', 'confirmed'])
      .order('scheduled_date', { ascending: true });

    if (error) throw error;

    return this.success(data);
  }

  /**
   * Mark interview as completed and create evaluation
   */
  async completeInterview(
    scheduleId: string,
    evaluationData: CreateEvaluationInput
  ): Promise<ServiceResult<CandidateEvaluation>> {

    // 1. Get schedule
    const schedule = await this.getSchedule(scheduleId);

    // 2. Create evaluation
    const evaluation = await evaluationService.createEvaluation({
      ...evaluationData,
      candidate_id: schedule.candidate_id,
      evaluation_stage: schedule.interview_round
    });

    // 3. Update schedule status
    await supabase
      .from('interview_schedules')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        evaluation_id: evaluation.id
      })
      .eq('id', scheduleId);

    // 4. If accepted, schedule next round
    if (evaluationData.evaluation_type === 'accept') {
      // Trigger next interview scheduling dialog
      return this.success(evaluation, {
        requiresNextInterview: true,
        nextRound: this.getNextInterviewRound(schedule.interview_round)
      });
    }

    return this.success(evaluation);
  }
}
```

---

## UI Components

### 1. Interview Scheduling Dialog

**Component:** `InterviewSchedulingDialog.tsx`

**Triggered When:** Evaluation type = 'accept' and next stage requires interview

**Features:**
- Auto-populated interviewer (with option to change)
- Date/time picker
- Location selector (Office/Online)
- Meeting link input (for online)
- Notes field

### 2. Interviewer Dashboard

**Page:** `InterviewerDashboard.tsx`

**Sections:**
- Pending interviews (calendar view)
- Completed interviews
- Evaluation queue
- Statistics

### 3. Interview Calendar

**Component:** `InterviewCalendar.tsx`

**Features:**
- Month/week/day views
- Color-coded by round
- Click to view details
- Drag-and-drop reschedule

### 4. Evaluation Form with Interview Context

**Enhanced:** `CandidateEvaluationDialog.tsx`

**New Features:**
- Display interview schedule info
- Quick access to candidate CV
- Previous evaluation history
- Auto-fill interviewer info

---

## Implementation Plan

### Phase 1: Database & Schema ✅ (Week 1)

- [ ] Create `interview_schedules` table
- [ ] Add migration script
- [ ] Extend `candidate_evaluations` table
- [ ] Extend `candidates` table
- [ ] Create indexes and constraints

### Phase 2: Core Services ✅ (Week 2)

- [ ] Create `interviewSchedulingService.ts`
- [ ] Implement routing logic
- [ ] Implement auto-assign interviewer
- [ ] Create helper functions
- [ ] Write unit tests

### Phase 3: Email Templates ✅ (Week 3)

- [ ] Create 5 email templates in database
- [ ] Test template rendering
- [ ] Setup email scheduling
- [ ] Test reminder emails

### Phase 4: UI Components ✅ (Week 4)

- [ ] Create InterviewSchedulingDialog
- [ ] Create InterviewerDashboard
- [ ] Create InterviewCalendar
- [ ] Enhance CandidateEvaluationDialog
- [ ] Add notifications

### Phase 5: Integration & Testing ✅ (Week 5)

- [ ] Connect evaluation → scheduling flow
- [ ] End-to-end testing
- [ ] Performance optimization
- [ ] User acceptance testing

### Phase 6: Deployment & Documentation ✅ (Week 6)

- [ ] Production deployment
- [ ] User training materials
- [ ] Admin guide
- [ ] Monitoring setup

---

## Success Metrics

- ✅ 90%+ interviews auto-scheduled without manual intervention
- ✅ <5min average time from evaluation to interview invitation sent
- ✅ 80%+ interviewer response rate to assignments
- ✅ 95%+ email delivery success rate
- ✅ <1hr average time for interviewer to complete evaluation

---

**Last Updated:** 2025-11-10
**Status:** Design Complete - Ready for Implementation
**Version:** 1.0
