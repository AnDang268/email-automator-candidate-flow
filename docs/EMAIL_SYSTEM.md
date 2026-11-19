# Email System Documentation

**Hệ thống Email Template & Automation - Luôn lấy từ Database**

## 📑 Table of Contents

1. [Core Principle](#core-principle)
2. [Email Templates](#email-templates)
3. [Template Variables](#template-variables)
4. [Status-Based Email Triggers](#status-based-email-triggers)
5. [Email Flow](#email-flow)
6. [Testing Guide](#testing-guide)
7. [Security](#security)

---

## Core Principle

### ⚠️ **QUAN TRỌNG: Email Templates LUÔN từ Database**

```typescript
// ❌ WRONG - Hardcoded template
const emailBody = `Chào ${name}, bạn đã được mời phỏng vấn...`;

// ✅ CORRECT - From database
const template = await supabase
  .from("email_templates")
  .select("*")
  .eq("template_code", "INTERVIEW_INVITATION")
  .single();

const emailBody = replaceVariables(template.body_template, variables);
```

**Lý do:**

- ✅ HR có thể edit templates qua UI (không cần dev)
- ✅ Version control trong database
- ✅ A/B testing templates
- ✅ Multi-language support
- ✅ Audit trail (ai edit, khi nào)

---

## Security

- Email API requests require a Supabase Bearer session from an active HR/admin account. The public booking notification endpoint is limited to recently created events owned by the supplied active calendar link.
- SMTP settings are loaded server-side. `SUPABASE_SERVICE_ROLE_KEY` and SMTP credentials must never be exposed to frontend code or logged.
- Failed SMTP delivery returns an error; the backend must not report mock delivery as success.

## Email Templates

### Database Table: `email_templates`

**Schema:**

```sql
CREATE TABLE email_templates (
  id UUID PRIMARY KEY,
  template_code VARCHAR UNIQUE,      -- 'INTERVIEW_INVITATION'
  template_name VARCHAR,              -- 'Thư mời phỏng vấn'
  subject_template TEXT,              -- 'Thư mời PV - {{position}}'
  body_template TEXT,                 -- Full email body với {{variables}}
  body_template_html TEXT,            -- HTML version
  variables JSONB,                    -- Available variables
  required_variables TEXT[],          -- Must-have variables
  is_active BOOLEAN DEFAULT true,
  category VARCHAR,                   -- 'RECRUITMENT', 'NOTIFICATION'
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);
```

### 7 Core Templates (Kiên Thành Tín)

| Code                     | Name                 | Trigger            | Variables                                                     |
| ------------------------ | -------------------- | ------------------ | ------------------------------------------------------------- |
| `POLITE_REJECTION`       | Thư từ chối lịch sự  | Status → REJECT    | candidateName, position                                       |
| `INTERVIEW_INVITATION`   | Thư mời phỏng vấn    | Status → INTERVIEW | candidateName, position, interviewDate, location, interviewer |
| `JOB_OFFER`              | Thư mời nhận việc    | Status → ACCEPT    | candidateName, position, startDate, salary                    |
| `PENDING_NOTIFICATION`   | Thông báo chờ xử lý  | Status → PENDING   | candidateName, position                                       |
| `WITHDRAWN_NOTIFICATION` | Xác nhận rút đơn     | Status → WITHDRAWN | candidateName, position                                       |
| `GENERAL_INQUIRY`        | Thư trả lời thắc mắc | Manual send        | candidateName, customMessage                                  |
| `FOLLOW_UP`              | Thư nhắc nhở         | Scheduled          | candidateName, position, action                               |

**Full templates:** See `docs/HR_Email_Templates_KTT.md`

---

## Template Variables

### Standard Variables (All templates)

```typescript
{
  // Candidate info
  candidateName: string,
  candidateTitle: string,        // "Anh/Chị"
  candidateEmail: string,
  candidatePhone: string,

  // Position info
  position: string,
  department: string,

  // Company info (auto-filled from company_info table)
  companyName: string,
  companyAddress: string,
  companyPhone: string,
  companyEmail: string,
  companyWebsite: string,

  // HR contact (auto-filled)
  hrManagerName: string,
  hrManagerEmail: string,
  hrManagerPhone: string,
  hrManagerTitle: string
}
```

### Template-Specific Variables

**INTERVIEW_INVITATION:**

```typescript
{
  interviewDate: string,         // "14:00 ngày 15/10/2024"
  interviewLocation: string,
  interviewer: string,
  interviewType: string,         // "in_person" | "online"
  contactPerson: string,
  contactPhone: string
}
```

**JOB_OFFER:**

```typescript
{
  startDate: string,
  salary: number,
  salaryOffer: number,
  benefits: string
}
```

### Variable Replacement

```typescript
// src/lib/emailTemplateUtils.ts
function replaceVariables(template: string, variables: object): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return variables[key] || match; // Keep {{key}} if undefined
  });
}
```

---

## Status-Based Email Triggers

### Trigger Rules (Database: `application_status_options`)

| Status Change | Email Template         | Auto-Send   |
| ------------- | ---------------------- | ----------- |
| → PENDING     | PENDING_NOTIFICATION   | ❌ Optional |
| → INTERVIEW   | INTERVIEW_INVITATION   | ✅ Auto     |
| → ACCEPT      | JOB_OFFER              | ✅ Auto     |
| → REJECT      | POLITE_REJECTION       | ✅ Auto     |
| → WITHDRAWN   | WITHDRAWN_NOTIFICATION | ❌ Optional |

**Configuration:**

```sql
SELECT * FROM application_status_options;

-- Example
code: 'INTERVIEW'
label: 'Phỏng vấn'
template_code: 'INTERVIEW_INVITATION'  -- Foreign key to email_templates
```

### Email Rules (See: `docs/HR_Email_Rules_KTT.md`)

**Rule 1: Automatic Sending**

- Status changes trigger emails immediately
- Uses template linked in `application_status_options`
- Variables auto-populated from `applications` + `candidates` tables

**Rule 2: Manual Override**

- HR can edit email before sending
- Can change template
- Can add custom message

**Rule 3: AI-Generated Emails**

- AI suggests email based on candidate profile
- Must use template from database
- AI fills variables, HR reviews

---

## Email Flow

### Flow Diagram

```
User Changes Status
       ↓
Check: Auto-send enabled?
       ↓ Yes
Get template from DB (template_code)
       ↓
Load candidate + application data
       ↓
Replace variables {{name}}, {{position}}
       ↓
Validate: Required variables filled?
       ↓ Yes
Preview email to HR (optional)
       ↓
Send email via SMTP
       ↓
Log to email_logs table
```

### Code Example

```typescript
// src/services/emailService.ts

async function sendStatusEmail(applicationId: string, newStatus: string) {
  // 1. Get status config
  const { data: statusConfig } = await supabase
    .from("application_status_options")
    .select("template_code")
    .eq("code", newStatus)
    .single();

  if (!statusConfig?.template_code) return;

  // 2. Get template from database
  const { data: template } = await supabase
    .from("email_templates")
    .select("*")
    .eq("template_code", statusConfig.template_code)
    .single();

  // 3. Get application + candidate data
  const { data: app } = await supabase
    .from("applications")
    .select("*, candidates(*)")
    .eq("id", applicationId)
    .single();

  // 4. Prepare variables
  const variables = {
    candidateName: app.candidates.full_name,
    candidateTitle: getTitle(app.candidates.gender),
    position: app.position,
    ...getCompanyInfo(), // From company_info table
    ...getHRInfo(), // From company_contacts table
  };

  // 5. Replace variables
  const subject = replaceVariables(template.subject_template, variables);
  const body = replaceVariables(template.body_template, variables);

  // 6. Send email
  await sendEmail({
    to: app.candidates.email,
    subject,
    body,
  });

  // 7. Log
  await logEmail(applicationId, template.template_code, body);
}
```

---

## Testing Guide

### Test Templates

**Location:** `docs/REAL_EMAIL_TESTING.md`

**Quick test:**

```bash
# 1. Setup GMAIL_APP_PASSWORD in .env
GMAIL_USERNAME=nhansu@kienthanhtin.com
GMAIL_APP_PASSWORD=your_app_password

# 2. Test send
npm run test:email

# Or via UI
Dashboard → Select candidate → Change status → Preview email
```

### Template Validation

```typescript
// Check template before saving
function validateTemplate(template: EmailTemplate): string[] {
  const errors = [];

  // Check required variables exist in body
  const bodyVars = extractVariables(template.body_template);
  const missing = template.required_variables.filter(
    (v) => !bodyVars.includes(v),
  );

  if (missing.length > 0) {
    errors.push(`Missing variables: ${missing.join(", ")}`);
  }

  // Check subject not empty
  if (!template.subject_template.trim()) {
    errors.push("Subject cannot be empty");
  }

  return errors;
}
```

### Email Preview

**UI Component:** `src/components/email/EmailPreview.tsx`

- Shows final email before sending
- Highlights unfilled variables `{{variable}}`
- Allows editing before send

---

## Related Documentation

- [docs/archive/HR_Email_Templates_KTT.md](archive/HR_Email_Templates_KTT.md) - Full template content (Archived)
- [docs/archive/HR_Email_Rules_KTT.md](archive/HR_Email_Rules_KTT.md) - Detailed business rules (Archived)
- [docs/SETUP.md](SETUP.md) - Gmail SMTP configuration guide

---

## Quick Reference

### Get Template

```typescript
const template = await supabase
  .from("email_templates")
  .select("*")
  .eq("template_code", "INTERVIEW_INVITATION")
  .single();
```

### Send Email

```typescript
await sendEmail({
  to: "candidate@email.com",
  subject: "Interview Invitation",
  body: emailBody,
  templateCode: "INTERVIEW_INVITATION",
});
```

### Log Email

```typescript
await supabase.from("email_logs").insert({
  application_id: appId,
  template_used: "INTERVIEW_INVITATION",
  candidate_email: "candidate@email.com",
  subject: subject,
  email_body: body,
  status: "SENT",
});
```

---

**Last Updated:** 2025-10-04
**Templates Count:** 7 active templates
**Database:** email_templates table
