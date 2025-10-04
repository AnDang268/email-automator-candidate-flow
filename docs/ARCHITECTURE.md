# System Architecture

**HR Automation System - Technical Architecture**

## 📑 Table of Contents

1. [System Overview](#system-overview)
2. [Tech Stack](#tech-stack)
3. [Database Architecture](#database-architecture)
4. [Email Automation Flow](#email-automation-flow)
5. [File Processing Pipeline](#file-processing-pipeline)
6. [UI-Database Mapping](#ui-database-mapping)

---

## System Overview

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend                            │
│  React + TypeScript + Vite + Tailwind + Shadcn/ui         │
└───────────────────┬─────────────────────────────────────────┘
                    │ REST API / Supabase Client
┌───────────────────▼─────────────────────────────────────────┐
│                      Supabase Backend                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ PostgreSQL DB│  │ Auth Service │  │ Storage      │     │
│  │ RLS Enabled  │  │ JWT Tokens   │  │ Files/Images │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │Edge Functions│  │ Realtime     │  │ RPC Functions│     │
│  │ (n8n hooks)  │  │ (disabled)   │  │ exec_sql     │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└───────────────────┬─────────────────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────────────────┐
│                   External Services                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Gmail SMTP   │  │ n8n Webhooks │  │ Google AI    │     │
│  │ Email Sender │  │ Automation   │  │ Gemini API   │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

### Frontend
- **Framework:** React 18.3.1
- **Language:** TypeScript 5.5.3
- **Build Tool:** Vite 5.4.19
- **Styling:** Tailwind CSS 3.4.11
- **UI Components:** Shadcn/ui (Radix UI)
- **State Management:** React Query (@tanstack/react-query)
- **Routing:** React Router DOM 6.26.2
- **Forms:** React Hook Form 7.53.0
- **Date Handling:** date-fns 3.6.0

### Backend
- **Database:** Supabase (PostgreSQL)
- **Authentication:** Supabase Auth (JWT)
- **Storage:** Supabase Storage
- **Real-time:** Supabase Realtime (disabled)
- **Edge Functions:** Supabase Functions

### External Services
- **Email:** Gmail SMTP (nodemailer)
- **Automation:** n8n (webhooks)
- **AI:** Google Generative AI (Gemini)
- **PDF Processing:** pdfjs-dist, tesseract.js
- **Excel:** exceljs, xlsx, papaparse

### Development
- **Package Manager:** npm
- **Linting:** ESLint 9.9.0
- **Type Checking:** TypeScript strict mode
- **Version Control:** Git + GitHub
- **Deployment:** Vercel (Frontend)

---

## Database Architecture

### 3 Main Tables (After Migration)

```
┌─────────────────────────────────────────────────────────────┐
│                      basic_assets                           │
│  - Laptops, Mobiles, Printers, Servers, Cameras            │
│  - Meeting Equipment, Network Devices, Purchase Plans       │
│  - 8 categories, ~57 records                                │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    user_resources                           │
│  - Email Accounts, SIM Cards, Software Licenses            │
│  - 3 resource types, ~84 records                            │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                      contracts                              │
│  - Software Subscriptions, Domain Registrations            │
│  - 2 contract types, ~16 records                            │
└─────────────────────────────────────────────────────────────┘
```

### Supporting Tables

**HR & Recruitment:**
- `candidates` - Candidate profiles
- `applications` - Job applications
- `email_logs` - Email sent history
- `email_templates` - Email templates (database-driven)

**Master Data:**
- `positions` - Job positions
- `departments` - Company departments
- `company_info` - Company information
- `company_contacts` - HR contacts, interviewers

**System:**
- `profiles` - User profiles
- `roles` - User roles & permissions
- `app_config` - Application configuration
- `security_audit` - Audit logs

See: [DATABASE.md](DATABASE.md) for complete schema

---

## Email Automation Flow

### Status-Based Email Trigger

```
Application Status Change
         ↓
┌────────────────────────────────────┐
│ Check: Auto-send enabled?          │
│ (application_status_options table) │
└────────┬───────────────────────────┘
         ↓ Yes
┌────────────────────────────────────┐
│ Get email template from database   │
│ (email_templates table)             │
│ template_code = status.template_code│
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ Load candidate + application data  │
│ (candidates + applications tables)  │
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ Merge variables                     │
│ {{candidateName}}, {{position}}, etc│
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ Preview email (optional)            │
│ HR can edit before sending          │
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ Send via Gmail SMTP                 │
│ (email-server.js:3002)              │
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ Log to email_logs table             │
│ (template_used, status, sent_at)    │
└────────────────────────────────────┘
```

### AI-Assisted Email Generation

```
User clicks "AI Suggest Email"
         ↓
┌────────────────────────────────────┐
│ Load candidate profile              │
│ (CV content, skills, experience)    │
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ Send to Google Gemini API           │
│ Prompt: "Generate personalized email│
│ for candidate with profile X"       │
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ Get template from database          │
│ AI uses template structure          │
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ AI fills variables intelligently    │
│ (personalized message, etc.)        │
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ HR reviews & edits                  │
│ Can modify before sending           │
└────────┬───────────────────────────┘
         ↓
Send Email (same flow as above)
```

---

## File Processing Pipeline

### CV Upload & Processing

```
User uploads CV (PDF/DOCX/Image)
         ↓
┌────────────────────────────────────┐
│ Store in Supabase Storage           │
│ /cv-uploads/{candidateId}/{file}    │
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ Detect file type                    │
│ PDF → pdfjs-dist                    │
│ Image → tesseract.js (OCR)          │
│ DOCX → text extraction              │
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ Extract text content                │
│ (async background job)              │
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ Send to Google AI (Gemini)          │
│ Prompt: "Extract candidate info"    │
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ Parse AI response                   │
│ {name, phone, email, skills, exp...}│
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ Auto-fill candidate form            │
│ HR can review & edit                │
└────────┬───────────────────────────┘
         ↓
Save to candidates + candidate_profiles tables
```

### Batch Import (Excel/CSV)

```
Upload Excel/CSV file
         ↓
┌────────────────────────────────────┐
│ Parse with papaparse/exceljs        │
│ Validate format & required fields   │
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ Show validation preview             │
│ (errors, warnings, row-by-row)      │
└────────┬───────────────────────────┘
         ↓ User confirms
┌────────────────────────────────────┐
│ Batch insert to database            │
│ (100 records per chunk)             │
└────────┬───────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ Show import summary                 │
│ (success count, errors)             │
└────────────────────────────────────┘
```

---

## UI-Database Mapping

### Page → Table Mapping

| UI Page | Primary Table | Related Tables |
|---------|---------------|----------------|
| **Dashboard** | `applications` | `candidates`, `email_logs` |
| **Candidates** | `candidates` | `candidate_profiles`, `applications` |
| **Asset Management** | `basic_assets` | `asset_history`, `asset_relationships` |
| **User Resources** | `user_resources` | `profiles` |
| **Contract Management** | `contracts` | `notification_logs` |
| **System Admin** | `app_config` | `roles`, `permissions` |
| **Email Templates** | `email_templates` | `email_logs` |
| **Master Data** | `positions`, `departments` | `company_info`, `company_contacts` |

### Component Architecture

```
src/
├── pages/                          # Route pages
│   ├── Dashboard.tsx               # Main dashboard
│   ├── CandidateManagement.tsx     # Candidate list
│   ├── AssetManagement.tsx         # Asset management
│   └── UserResourceManagement.tsx  # Resource management
├── components/
│   ├── ui/                         # Shadcn/ui components
│   ├── dashboard/                  # Dashboard-specific
│   ├── candidates/                 # Candidate-specific
│   ├── ImportExport/               # Import/Export system
│   └── email/                      # Email components
├── integrations/
│   └── supabase/                   # Supabase client
├── services/                       # Business logic
│   ├── emailService.ts             # Email sending
│   ├── candidateService.ts         # Candidate CRUD
│   └── aiService.ts                # AI integration
└── lib/                            # Utilities
    ├── emailTemplateUtils.ts       # Template processing
    └── csvUtils.ts                 # CSV parsing
```

---

## Data Flow Examples

### Example 1: Change Application Status

```typescript
// User action: Change status to "INTERVIEW"
const updateStatus = async (appId: string, newStatus: string) => {
  // 1. Update application
  await supabase
    .from('applications')
    .update({ status: newStatus })
    .eq('id', appId);

  // 2. Log HR action
  await supabase
    .from('hr_actions')
    .insert({
      application_id: appId,
      action_type: 'STATUS_CHANGE',
      new_value: newStatus,
      performed_by: currentUser
    });

  // 3. Trigger email (if configured)
  await sendStatusEmail(appId, newStatus);

  // 4. Refresh UI
  queryClient.invalidateQueries(['applications']);
};
```

### Example 2: Import Assets from CSV

```typescript
// User uploads CSV
const handleImport = async (file: File) => {
  // 1. Parse CSV
  const { data, errors } = await parseCSVFile(file, laptopImportConfig);

  // 2. Validate
  const validated = validateAndTransformData(data, laptopImportConfig);

  // 3. Batch insert
  const chunks = chunkArray(validated, 100);
  for (const chunk of chunks) {
    await supabase.from('basic_assets').insert(chunk);
  }

  // 4. Log import
  await logImportActivity(file.name, data.length);
};
```

---

## Related Documentation

- [DATABASE.md](DATABASE.md) - Database schema details
- [API.md](API.md) - API endpoints reference
- [EMAIL_SYSTEM.md](EMAIL_SYSTEM.md) - Email automation
- [UI_DESIGN.md](UI_DESIGN.md) - UI component architecture

---

**Last Updated:** 2025-10-04
**Architecture Version:** 2.0 (After database consolidation)
