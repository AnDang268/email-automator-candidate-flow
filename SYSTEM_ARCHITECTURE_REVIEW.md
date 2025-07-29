# Hệ Thống Quản Lý Ứng Viên - Phân Tích Kiến Trúc và Workflow

## 🏗️ Kiến Trúc Hệ Thống Hiện Tại

### 1. Cấu Trúc Database Schema

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   candidates    │    │  applications   │    │candidate_profiles│
│                 │    │                 │    │                 │
│ id (UUID) PK    │◄──►│ candidate_id FK │    │ candidate_id PK │
│ email           │    │ id (UUID) PK    │    │ birthday        │
│ full_name       │    │ status          │    │ salary_expect   │
│ phone           │    │ position        │    │ experience_years│
│ linkedin_url    │    │ department      │    │ career_level    │
│ cv_url          │    │ priority        │    │ education       │
│ source          │    │ hr_handler      │    │ language_skills │
│ gender          │    │ notes           │    │ certs           │
│ address         │    │ interview_date  │    │ ...             │
│ created_at      │    │ email_sent      │    │                 │
│ updated_at      │    │ email_template  │    │                 │
└─────────────────┘    │ auto_processed  │    └─────────────────┘
                       │ applied_date    │
                       │ last_action_date│
                       │ created_at      │
                       │ updated_at      │
                       └─────────────────┘
```

### 2. Workflow Email Automation

```
                    ┌─ Manual Creation ─┐
                    │                   │
                    ▼                   ▼
        ┌─────────────────┐    ┌─────────────────┐
        │   Create/Import │    │   Update Status │
        │   Candidate     │    │   (UI Action)   │
        └─────────────────┘    └─────────────────┘
                    │                   │
                    ▼                   ▼
        ┌─────────────────────────────────────────┐
        │           Applications Table            │
        │  ┌─────────────────────────────────────┐│
        │  │  TRIGGER: auto_email_trigger()     ││
        │  │  Điều kiện:                        ││
        │  │  - OLD.status != NEW.status        ││
        │  │  - NEW.email_sent = false          ││
        │  └─────────────────────────────────────┘│
        └─────────────────────────────────────────┘
                    │
                    ▼
        ┌─────────────────────────────────────────┐
        │           Webhook Queue                 │
        │                                         │
        │  table_name: 'email_automation'         │
        │  operation: 'SEND_EMAIL'                │
        │  payload: {                             │
        │    application_id,                      │
        │    candidate_email,                     │
        │    template_code,                       │
        │    status,                              │
        │    position,                            │
        │    candidate_name                       │
        │  }                                      │
        │  processed: false                       │
        └─────────────────────────────────────────┘
                    │
                    ▼
        ┌─────────────────────────────────────────┐
        │             N8N Webhook                 │
        │                                         │
        │  Xử lý queue → Gửi email → Log kết quả │
        └─────────────────────────────────────────┘
```

### 3. Status Flow và Template Mapping

```
Status Flow:
PENDING → INTERVIEW → ACCEPT/REJECT

Template Mapping:
┌─────────────┬──────────────────────────────┐
│   Status    │        Template Code         │
├─────────────┼──────────────────────────────┤
│ INTERVIEW   │ TEMPLATE_INTERVIEW_INVITATION│
│ ACCEPT      │ TEMPLATE_JOB_OFFER          │
│ REJECT      │ TEMPLATE_POLITE_REJECTION   │
│ PENDING     │ (No email triggered)        │
└─────────────┴──────────────────────────────┘
```

## 🔍 Phân Tích Vấn Đề Hiện Tại

### 1. **Vấn Đề Logic Cập Nhật Status**

#### Vấn đề phát hiện:
- **Điều kiện trigger không chính xác**: `OLD.status IS DISTINCT FROM NEW.status AND NOT NEW.email_sent`
- **Vấn đề reset email_sent**: Frontend reset `email_sent = false` nhưng có thể bị race condition
- **Thiếu validation status transition**: Không kiểm tra luồng status hợp lệ

#### Mã hiện tại có vấn đề:
```sql
-- Trong auto_email_trigger()
IF OLD.status IS DISTINCT FROM NEW.status AND NOT NEW.email_sent THEN
```

#### Giải pháp đề xuất:
```sql
-- Cải thiện logic trigger
IF OLD.status IS DISTINCT FROM NEW.status AND 
   NEW.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND
   (OLD.email_sent IS NULL OR NOT OLD.email_sent OR NEW.email_sent = false) THEN
```

### 2. **Workflow Email Không Nhất Quán**

#### Vấn đề:
- **User Profile Email**: Sử dụng template khác cho reset password, activation
- **Candidate Email**: Sử dụng template cho interview, accept, reject  
- **Không có separation of concerns**: Cả 2 loại email đều qua webhook_queue

#### Giải pháp:
```
User Management Flow:
profiles table → trigger_auto_user_email → webhook_queue 
├─ SEND_ACTIVATION_EMAIL
├─ SEND_PASSWORD  
└─ SEND_WELCOME

Candidate Flow:
applications table → auto_email_trigger → webhook_queue
└─ SEND_EMAIL (với template_code specific)
```

### 3. **Thiếu Validation và Error Handling**

#### Vấn đề:
- Không validate status transition
- Không có rollback mechanism
- Thiếu logging chi tiết

## 🛠️ Đề Xuất Cải Thiện

### 1. **Cải Thiện Database Triggers**

```sql
-- Tạo function validate status transition
CREATE OR REPLACE FUNCTION validate_status_transition(old_status TEXT, new_status TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    -- Định nghĩa valid transitions
    RETURN CASE 
        WHEN old_status IS NULL AND new_status = 'PENDING' THEN true
        WHEN old_status = 'PENDING' AND new_status IN ('INTERVIEW', 'REJECT') THEN true
        WHEN old_status = 'INTERVIEW' AND new_status IN ('ACCEPT', 'REJECT') THEN true
        WHEN old_status = new_status THEN true -- Allow same status update
        ELSE false
    END;
END;
$$ LANGUAGE plpgsql;

-- Cải thiện auto_email_trigger
CREATE OR REPLACE FUNCTION public.auto_email_trigger()
RETURNS trigger AS $$
DECLARE
    candidate_record RECORD;
    template_code TEXT;
    should_send_email BOOLEAN := false;
BEGIN
    -- Validate status transition
    IF NOT validate_status_transition(OLD.status, NEW.status) THEN
        RAISE EXCEPTION 'Invalid status transition from % to %', OLD.status, NEW.status;
    END IF;
    
    -- Determine if email should be sent
    should_send_email := (
        OLD.status IS DISTINCT FROM NEW.status AND 
        NEW.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND
        (OLD.email_sent IS NULL OR OLD.email_sent = false OR NEW.email_sent = false)
    );
    
    IF should_send_email THEN
        -- Get candidate info
        SELECT * INTO candidate_record
        FROM public.candidates
        WHERE id = NEW.candidate_id;
        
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
                'template_code', template_code,
                'status', NEW.status,
                'position', NEW.position,
                'candidate_name', candidate_record.full_name,
                'transition', jsonb_build_object(
                    'from', OLD.status,
                    'to', NEW.status,
                    'timestamp', NOW()
                )
            ),
            NOW(),
            false
        );
        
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
                'candidate_email', candidate_record.email
            )
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;
```

### 2. **Cải Thiện Frontend Logic**

```typescript
// Trong CandidateService.updateApplicationStatus()
static async updateApplicationStatus(
  candidateId: string, 
  applicationData: ApplicationFormData
): Promise<Application> {
  // ... existing validation ...
  
  // Validate status transition
  if (existingApplication) {
    const isValidTransition = this.validateStatusTransition(
      existingApplication.status, 
      applicationData.status
    );
    if (!isValidTransition) {
      throw new Error(`Invalid status transition from ${existingApplication.status} to ${applicationData.status}`);
    }
  }
  
  // Prepare update data
  const finalUpsertData = {
    // ... existing fields ...
    
    // Always reset email_sent when status changes to ensure trigger fires
    ...(statusChanged && { 
      email_sent: false,
      auto_processed: false 
    })
  };
  
  // ... rest of the logic ...
}

private static validateStatusTransition(oldStatus: string | null, newStatus: string): boolean {
  const validTransitions = {
    null: ['PENDING'],
    'PENDING': ['INTERVIEW', 'REJECT'],
    'INTERVIEW': ['ACCEPT', 'REJECT'],
    // Allow same status updates for field changes
    'PENDING': ['PENDING', 'INTERVIEW', 'REJECT'],
    'INTERVIEW': ['INTERVIEW', 'ACCEPT', 'REJECT'],
    'ACCEPT': ['ACCEPT'],
    'REJECT': ['REJECT']
  };
  
  return validTransitions[oldStatus]?.includes(newStatus) || false;
}
```

### 3. **Monitoring và Debugging**

```sql
-- View để monitor email automation
CREATE OR REPLACE VIEW email_automation_monitoring AS
SELECT 
    a.id as application_id,
    c.email as candidate_email,
    c.full_name as candidate_name,
    a.status,
    a.position,
    a.email_sent,
    a.email_template,
    a.last_action_date,
    wq.id as webhook_id,
    wq.operation,
    wq.processed as webhook_processed,
    wq.created_at as webhook_created,
    wq.processed_at as webhook_processed_at,
    wq.attempts,
    wq.error_message,
    el.id as email_log_id,
    el.sent_at,
    el.status as email_status
FROM applications a
JOIN candidates c ON a.candidate_id = c.id
LEFT JOIN webhook_queue wq ON wq.payload->>'application_id' = a.id::text
LEFT JOIN email_logs el ON el.application_id = a.id
WHERE a.status IN ('INTERVIEW', 'ACCEPT', 'REJECT')
ORDER BY a.last_action_date DESC;
```

## 📋 Hành Động Cần Thực Hiện

1. **Cập nhật trigger function** với validation và error handling
2. **Thêm status transition validation** ở cả database và frontend
3. **Cải thiện webhook queue processing** với better error handling
4. **Tạo monitoring dashboard** cho email automation
5. **Thêm integration tests** cho email workflow
6. **Document API endpoints** và workflow