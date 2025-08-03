# Improved Email Workflow - Candidate Management System

## 🎯 Mục Tiêu Cải Thiện

Tách biệt rõ ràng 2 luồng email:

1. **User Management Email**: Dành cho reset password, activation account
2. **Candidate Process Email**: Dành cho interview, accept, reject ứng viên

## 📋 Luồng Email Đúng Theo Yêu Cầu

### 1. **Candidate Creation & Status Update Flow**

```
┌─────────────────────────────────────────────────────────────┐
│                    CANDIDATE WORKFLOW                       │
└─────────────────────────────────────────────────────────────┘

Step 1: Tạo Ứng Viên (Manual/Import)
┌─────────────────┐
│ Create Candidate│
│ - Manual Form   │
│ - Import CSV    │
│ - API Call      │
└─────────────────┘
         │
         ▼
┌─────────────────┐
│ candidates      │ ← Insert new record
│ table           │
└─────────────────┘
         │
         ▼
┌─────────────────┐
│ applications    │ ← Create với status = 'PENDING'
│ table           │   (NO EMAIL SENT cho PENDING)
└─────────────────┘

Step 2: Chuyển Trạng Thái Ứng Viên
┌─────────────────┐
│ UI: Update      │
│ Status Dialog   │
│ PENDING →       │
│ INTERVIEW/      │
│ ACCEPT/REJECT   │
└─────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│ CandidateService.                   │
│ updateApplicationStatus()           │
│                                     │
│ 1. Validate status transition       │
│ 2. Set email_sent = false          │
│ 3. Update applications table        │
└─────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│ Database Trigger:                   │
│ auto_email_trigger()                │
│                                     │
│ Conditions:                         │
│ - OLD.status != NEW.status          │
│ - NEW.status IN (INTERVIEW,         │
│   ACCEPT, REJECT)                   │
│ - email_sent = false                │
└─────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│ webhook_queue Insert:               │
│                                     │
│ table_name: 'email_automation'      │
│ operation: 'SEND_EMAIL'             │
│ payload: {                          │
│   application_id,                   │
│   candidate_email,                  │
│   template_code,                    │
│   status,                           │
│   position,                         │
│   candidate_name                    │
│ }                                   │
└─────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│ N8N Webhook Processing:             │
│                                     │
│ 1. Get pending webhooks             │
│ 2. Process email template           │
│ 3. Send email via provider          │
│ 4. Log to email_logs                │
│ 5. Mark webhook as processed        │
└─────────────────────────────────────┘
```

### 2. **User Profile Management Flow**

```
┌─────────────────────────────────────────────────────────────┐
│                  USER MANAGEMENT WORKFLOW                   │
└─────────────────────────────────────────────────────────────┘

Step 1: Tạo User Profile
┌─────────────────┐
│ Create User     │
│ Profile         │
│ (Admin Action)  │
└─────────────────┘
         │
         ▼
┌─────────────────┐
│ profiles        │ ← Insert new record
│ table           │
└─────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│ Database Trigger:                   │
│ trigger_auto_user_email             │
│                                     │
│ Automatically calls:                │
│ trigger_user_welcome_email()        │
└─────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│ webhook_queue Insert:               │
│                                     │
│ table_name: 'auth_users'            │
│ operation: 'SEND_WELCOME'           │
│ payload: {                          │
│   email,                            │
│   full_name,                        │
│   temp_password,                    │
│   activation_token,                 │
│   template_code: 'TEMPLATE_...'     │
│ }                                   │
└─────────────────────────────────────┘

Step 2: Reset Password
┌─────────────────┐
│ Password Reset  │
│ Request         │
└─────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│ Manual Call:                        │
│ trigger_password_reset_email()      │
└─────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│ webhook_queue Insert:               │
│                                     │
│ operation: 'SEND_PASSWORD'          │
│ template_code: 'TEMPLATE_TEMP_      │
│ PASSWORD'                           │
└─────────────────────────────────────┘
```

## 🔧 Template Mapping Matrix

### Candidate Email Templates

| Status Transition | Template Code                   | Purpose             |
| ----------------- | ------------------------------- | ------------------- |
| ANY → INTERVIEW   | `TEMPLATE_INTERVIEW_INVITATION` | Mời phỏng vấn       |
| ANY → ACCEPT      | `TEMPLATE_JOB_OFFER`            | Thông báo được nhận |
| ANY → REJECT      | `TEMPLATE_POLITE_REJECTION`     | Thông báo từ chối   |
| ANY → PENDING     | (No email)                      | Không gửi email     |

### User Management Templates

| Action           | Template Code               | Purpose                         |
| ---------------- | --------------------------- | ------------------------------- |
| Create Profile   | `TEMPLATE_USER_ACTIVATION`  | Kích hoạt tài khoản             |
| Temp Password    | `TEMPLATE_TEMP_PASSWORD`    | Mật khẩu tạm thời               |
| Welcome Complete | `TEMPLATE_WELCOME_COMPLETE` | Welcome + password + activation |
| Password Reset   | `TEMPLATE_PASSWORD_RESET`   | Reset mật khẩu                  |

## 🚀 Implementation Details

### 1. Database Trigger Improvements

```sql
-- File: supabase/migrations/fix_email_automation_logic.sql

-- Improved status transition validation
CREATE OR REPLACE FUNCTION validate_status_transition(old_status TEXT, new_status TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN CASE
        -- New application (no previous status)
        WHEN old_status IS NULL AND new_status = 'PENDING' THEN true
        -- From PENDING
        WHEN old_status = 'PENDING' AND new_status IN ('INTERVIEW', 'REJECT') THEN true
        -- From INTERVIEW
        WHEN old_status = 'INTERVIEW' AND new_status IN ('ACCEPT', 'REJECT') THEN true
        -- Same status (field updates)
        WHEN old_status = new_status THEN true
        -- Backward transitions (for corrections)
        WHEN old_status = 'INTERVIEW' AND new_status = 'PENDING' THEN true
        WHEN old_status IN ('ACCEPT', 'REJECT') AND new_status = 'INTERVIEW' THEN true
        ELSE false
    END;
END;
$$ LANGUAGE plpgsql;

-- Enhanced email trigger
CREATE OR REPLACE FUNCTION public.auto_email_trigger()
RETURNS trigger AS $$
DECLARE
    candidate_record RECORD;
    template_code TEXT;
    should_send_email BOOLEAN := false;
BEGIN
    -- Log trigger execution for debugging
    RAISE NOTICE 'auto_email_trigger: OLD.status=%, NEW.status=%, email_sent=%',
        OLD.status, NEW.status, NEW.email_sent;

    -- Validate status transition
    IF NOT validate_status_transition(OLD.status, NEW.status) THEN
        RAISE EXCEPTION 'Invalid status transition from % to %', OLD.status, NEW.status;
    END IF;

    -- Determine if email should be sent
    should_send_email := (
        OLD.status IS DISTINCT FROM NEW.status AND
        NEW.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND
        (NEW.email_sent IS NULL OR NEW.email_sent = false)
    );

    IF should_send_email THEN
        -- Get candidate info
        SELECT * INTO candidate_record
        FROM public.candidates
        WHERE id = NEW.candidate_id;

        IF candidate_record.email IS NULL THEN
            RAISE WARNING 'Cannot send email: candidate % has no email address', NEW.candidate_id;
            RETURN NEW;
        END IF;

        -- Determine template
        template_code := CASE NEW.status
            WHEN 'INTERVIEW' THEN 'TEMPLATE_INTERVIEW_INVITATION'
            WHEN 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'
            WHEN 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
        END;

        -- Insert into webhook queue
        INSERT INTO public.webhook_queue (
            table_name, operation, payload, created_at, processed
        ) VALUES (
            'email_automation',
            'SEND_EMAIL',
            jsonb_build_object(
                'application_id', NEW.id,
                'candidate_email', candidate_record.email,
                'candidate_name', candidate_record.full_name,
                'template_code', template_code,
                'status', NEW.status,
                'position', NEW.position,
                'department', NEW.department,
                'interview_date', NEW.interview_date,
                'interview_location', NEW.interview_location,
                'interviewer', NEW.interviewer,
                'salary_offer', NEW.salary_offer,
                'transition', jsonb_build_object(
                    'from', OLD.status,
                    'to', NEW.status,
                    'timestamp', NOW()
                ),
                'webhook_type', 'candidate_email',
                'n8n_webhook_trigger', true
            ),
            NOW(),
            false
        );

        -- Update application to mark email as queued
        UPDATE public.applications
        SET
            email_sent = true,
            email_template = template_code,
            auto_processed = true
        WHERE id = NEW.id;

        -- Log the action
        INSERT INTO public.hr_actions (
            application_id, action_type, old_value, new_value,
            performed_by, performed_at, source, metadata
        ) VALUES (
            NEW.id, 'STATUS_CHANGE', OLD.status, NEW.status,
            'SYSTEM', NOW(), 'auto_email_trigger',
            jsonb_build_object(
                'email_queued', true,
                'template_code', template_code,
                'candidate_email', candidate_record.email,
                'webhook_queue_id', lastval()
            )
        );

        RAISE NOTICE 'Email queued for candidate % with template %',
            candidate_record.email, template_code;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;
```

### 2. Frontend Service Improvements

```typescript
// File: src/services/candidateService.ts - Enhanced updateApplicationStatus

export class CandidateService {
  // Status transition validation
  private static validateStatusTransition(
    oldStatus: string | null,
    newStatus: string,
  ): boolean {
    const validTransitions: Record<string, string[]> = {
      // New applications
      null: ["PENDING"],
      // From PENDING
      PENDING: ["PENDING", "INTERVIEW", "REJECT"],
      // From INTERVIEW
      INTERVIEW: ["INTERVIEW", "ACCEPT", "REJECT", "PENDING"], // Allow back to PENDING
      // Terminal states (allow self-updates for field changes)
      ACCEPT: ["ACCEPT", "INTERVIEW"], // Allow back to INTERVIEW for corrections
      REJECT: ["REJECT", "INTERVIEW"], // Allow back to INTERVIEW for corrections
    };

    const key = oldStatus || "null";
    return validTransitions[key]?.includes(newStatus) || false;
  }

  static async updateApplicationStatus(
    candidateId: string,
    applicationData: ApplicationFormData,
  ): Promise<Application> {
    try {
      // Authentication check
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) {
        throw new Error("Authentication required");
      }

      // Get existing application
      const { data: applications, error: fetchError } = await supabase
        .from("applications")
        .select("*")
        .eq("candidate_id", candidateId)
        .order("created_at", { ascending: false })
        .limit(1);

      if (fetchError) throw fetchError;

      const existingApplication = applications?.[0] || null;

      // Validate status transition
      if (existingApplication) {
        const isValidTransition = this.validateStatusTransition(
          existingApplication.status,
          applicationData.status,
        );
        if (!isValidTransition) {
          throw new Error(
            `Invalid status transition from ${existingApplication.status} to ${applicationData.status}`,
          );
        }
      }

      // Check if status is changing
      const statusChanged =
        existingApplication &&
        existingApplication.status !== applicationData.status;

      // Prepare application data
      const finalUpsertData: Partial<ApplicationUpdate> = {
        candidate_id: candidateId,
        status: applicationData.status,
        position: applicationData.position.trim(),
        last_action_date: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Add optional fields
      if (applicationData.department)
        finalUpsertData.department = applicationData.department;
      if (applicationData.priority)
        finalUpsertData.priority = applicationData.priority;
      if (applicationData.hr_handler)
        finalUpsertData.hr_handler = applicationData.hr_handler;
      if (applicationData.notes) finalUpsertData.notes = applicationData.notes;
      if (applicationData.interview_date)
        finalUpsertData.interview_date = applicationData.interview_date;
      if (applicationData.interview_location)
        finalUpsertData.interview_location = applicationData.interview_location;
      if (applicationData.interviewer)
        finalUpsertData.interviewer = applicationData.interviewer;
      if (applicationData.interview_type)
        finalUpsertData.interview_type = applicationData.interview_type;
      if (applicationData.salary_offer)
        finalUpsertData.salary_offer = applicationData.salary_offer;
      if (applicationData.decision_reason)
        finalUpsertData.decision_reason = applicationData.decision_reason;

      // Email handling - CRITICAL PART
      if (
        statusChanged &&
        ["INTERVIEW", "ACCEPT", "REJECT"].includes(applicationData.status)
      ) {
        // Reset email flags to ensure trigger fires
        finalUpsertData.email_sent = false;
        finalUpsertData.auto_processed = false;
        finalUpsertData.email_template = null; // Will be set by trigger

        console.log(
          `Status changed from ${existingApplication.status} to ${applicationData.status} - email will be triggered`,
        );
      }

      // For new applications
      if (!existingApplication) {
        finalUpsertData.applied_date = new Date().toISOString();
        finalUpsertData.created_at = new Date().toISOString();
        finalUpsertData.email_sent = false;
        finalUpsertData.auto_processed = false;
      }

      // Execute update/insert
      let result;
      if (existingApplication) {
        const { data, error } = await supabase
          .from("applications")
          .update(finalUpsertData)
          .eq("id", existingApplication.id)
          .select()
          .single();

        if (error) throw error;
        result = data;
      } else {
        const { data, error } = await supabase
          .from("applications")
          .insert(finalUpsertData)
          .select()
          .single();

        if (error) throw error;
        result = data;
      }

      console.log("Application updated successfully:", result);
      return result;
    } catch (error) {
      console.error("Error updating application status:", error);
      throw error;
    }
  }
}
```

## 📊 Monitoring và Debugging

### 1. Email Automation Monitoring View

```sql
-- Comprehensive monitoring view
CREATE OR REPLACE VIEW v_email_automation_status AS
SELECT
    a.id as application_id,
    c.email as candidate_email,
    c.full_name as candidate_name,
    a.status as current_status,
    a.position,
    a.email_sent,
    a.email_template,
    a.auto_processed,
    a.last_action_date,
    a.updated_at as application_updated,

    -- Webhook queue info
    wq.id as webhook_id,
    wq.operation as webhook_operation,
    wq.processed as webhook_processed,
    wq.created_at as webhook_created,
    wq.processed_at as webhook_processed_at,
    wq.attempts as webhook_attempts,
    wq.error_message as webhook_error,

    -- Email log info
    el.id as email_log_id,
    el.sent_at as email_sent_at,
    el.status as email_status,
    el.opened_at,
    el.clicked_at,

    -- Status categorization
    CASE
        WHEN a.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND a.email_sent = false THEN 'EMAIL_PENDING'
        WHEN a.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND a.email_sent = true AND wq.processed = false THEN 'EMAIL_QUEUED'
        WHEN a.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND wq.processed = true AND el.status = 'sent' THEN 'EMAIL_SENT'
        WHEN a.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND wq.processed = true AND el.status = 'failed' THEN 'EMAIL_FAILED'
        WHEN a.status = 'PENDING' THEN 'NO_EMAIL_REQUIRED'
        ELSE 'UNKNOWN'
    END as email_automation_status

FROM applications a
JOIN candidates c ON a.candidate_id = c.id
LEFT JOIN webhook_queue wq ON wq.payload->>'application_id' = a.id::text
    AND wq.operation = 'SEND_EMAIL'
LEFT JOIN email_logs el ON el.application_id = a.id
ORDER BY a.updated_at DESC;
```

### 2. Debug Functions

```sql
-- Function to debug email automation issues
CREATE OR REPLACE FUNCTION debug_email_automation(application_id_input UUID)
RETURNS TABLE (
    step TEXT,
    status TEXT,
    details JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT 'APPLICATION' as step, 'INFO' as status,
           to_jsonb(a.*) as details
    FROM applications a
    WHERE a.id = application_id_input

    UNION ALL

    SELECT 'CANDIDATE' as step, 'INFO' as status,
           to_jsonb(c.*) as details
    FROM applications a
    JOIN candidates c ON a.candidate_id = c.id
    WHERE a.id = application_id_input

    UNION ALL

    SELECT 'WEBHOOK_QUEUE' as step, 'INFO' as status,
           to_jsonb(wq.*) as details
    FROM webhook_queue wq
    WHERE wq.payload->>'application_id' = application_id_input::text

    UNION ALL

    SELECT 'EMAIL_LOGS' as step, 'INFO' as status,
           to_jsonb(el.*) as details
    FROM email_logs el
    WHERE el.application_id = application_id_input;
END;
$$ LANGUAGE plpgsql;
```

## ✅ Testing Checklist

### 1. Candidate Status Update Tests

- [ ] Create new candidate (PENDING) - no email sent
- [ ] PENDING → INTERVIEW - email queued and sent
- [ ] INTERVIEW → ACCEPT - email queued and sent
- [ ] INTERVIEW → REJECT - email queued and sent
- [ ] Invalid transitions blocked (e.g., PENDING → ACCEPT)
- [ ] Same status update (field changes) - no duplicate emails

### 2. User Profile Tests

- [ ] Create user profile - welcome email sent
- [ ] Password reset - reset email sent
- [ ] Account activation - activation email sent

### 3. Integration Tests

- [ ] N8N webhook processing
- [ ] Email template rendering
- [ ] Email delivery confirmation
- [ ] Error handling and retry logic

## 🎯 Summary

Hệ thống đã được thiết kế lại với:

✅ **Tách biệt rõ ràng 2 luồng email**
✅ **Validation status transition chặt chẽ**  
✅ **Error handling và logging chi tiết**
✅ **Monitoring và debugging tools**
✅ **Race condition prevention**
✅ **Comprehensive testing strategy**

Luồng hoạt động theo đúng yêu cầu:

1. Candidate tạo thủ công/import → PENDING (no email)
2. Status changes → INTERVIEW/ACCEPT/REJECT → Auto email
3. User profile management → Separate email templates
