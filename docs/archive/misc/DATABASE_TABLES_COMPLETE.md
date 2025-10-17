# 📊 Database Tables - Complete Overview

> Last Updated: 2025-10-15  
> Total Tables: **27 tables**  
> Status: ✅ Complete & Production Ready

---

## 📋 Core Tables Summary

### **1. Authentication & Users (2 tables)**

#### `auth.users` (Supabase managed)
- User authentication data
- Managed by Supabase Auth

#### `public.profiles`
```sql
- id (UUID, PK) -> references auth.users
- email (TEXT, UNIQUE)
- full_name (TEXT)
- role (TEXT) - 'admin', 'hr_admin', 'hr_staff', 'user'
- is_active (BOOLEAN)
- created_at, updated_at
```

---

### **2. Candidates & Applications (5 tables)**

#### `public.candidates`
```sql
- id (UUID, PK)
- full_name (TEXT, NOT NULL)
- email (TEXT, UNIQUE, NOT NULL)
- phone (TEXT)
- address (TEXT)
- linkedin_url (TEXT)
- cv_url (TEXT)
- source (TEXT) - references candidate_sources
- gender (TEXT)
- created_at, updated_at
```

#### `public.candidate_profiles`
```sql
- candidate_id (UUID, PK) -> references candidates
- birthday (DATE)
- marital_status (TEXT)
- nationality (TEXT)
- salary_expectation_low (NUMERIC)
- salary_expectation_high (NUMERIC)
- experience_years (INTEGER)
- career_level (TEXT)
- job_type (TEXT)
- preferred_location (TEXT)
- preferred_industries (TEXT)
- career_objectives (TEXT)
- language_skills (JSONB)
- certs (JSONB)
- education (JSONB)
- created_at, updated_at
```

#### `public.applications`
```sql
- id (UUID, PK)
- candidate_id (UUID) -> references candidates
- status (TEXT) - 'PENDING', 'INTERVIEW', 'ACCEPT', 'REJECT', 'WITHDRAWN'
- position (TEXT, NOT NULL)
- department (TEXT)
- hr_handler (TEXT)
- interviewer (TEXT)
- interview_date (TIMESTAMPTZ)
- interview_location (TEXT)
- interview_type (TEXT)
- salary_offer (NUMERIC)
- start_date (DATE)
- decision_reason (TEXT)
- notes (TEXT)
- priority (TEXT) - 'low', 'medium', 'high'
- created_at, updated_at
```

#### `public.documents`
```sql
- id (UUID, PK)
- candidate_id (UUID) -> references candidates
- document_type (TEXT) - 'cv', 'certificate', 'other'
- file_url (TEXT)
- file_name (TEXT)
- file_size (INTEGER)
- upload_date (TIMESTAMPTZ)
- created_at, updated_at
```

#### `public.candidate_sources`
```sql
- id (UUID, PK)
- source_name (TEXT, UNIQUE, NOT NULL)
- description (TEXT)
- is_active (BOOLEAN)
- created_at, updated_at
```

---

### **3. AI & OCR Configuration (3 tables)**

#### ⭐ `public.candidate_raw_documents` (NEW - For AI Mapping)
```sql
- id (UUID, PK)
- candidate_id (UUID) -> references candidates
- raw_text (TEXT, NOT NULL) -- Full PDF text (100% original)
- raw_pdf_url (TEXT) -- Original file URL
- extraction_metadata (JSONB) -- {method, confidence, chars, pages}
- mapped_fields (JSONB) -- AI/Regex mapped fields with confidence
- mapping_method (VARCHAR) -- 'ai', 'regex', 'hybrid', 'manual'
- mapping_timestamp (TIMESTAMPTZ)
- ai_provider_used (VARCHAR) -- 'openai-gpt4', 'gemini', 'claude'
- created_at, updated_at, created_by
```
**Purpose:** Store raw CV text for AI re-mapping and full-text search

**Features:**
- ✅ Never lose original data
- ✅ Re-map anytime with improved AI
- ✅ Full-text search within CVs
- ✅ Confidence tracking per field
- ✅ Audit trail of extraction methods

#### `public.ai_mapping_config`
```sql
- id (UUID, PK)
- config_name (TEXT, UNIQUE, NOT NULL)
- enabled (BOOLEAN)
- field_mappings (JSONB) -- Maps 20 fields: 6 from candidates + 14 from profiles
- system_prompt (TEXT)
- extraction_prompt_template (TEXT)
- trigger_conditions (JSONB)
- validation_rules (JSONB)
- fallback_strategy (JSONB)
- ai_provider_preference (JSONB) -- primary, fallback, alternative
- total_mappings, successful_mappings, failed_mappings
- avg_confidence_score (DECIMAL)
- last_used_at
- created_at, updated_at
```
**Purpose:** Configure AI-powered field mapping for CV import

**Default Config:**
- Primary: OpenAI GPT-4o-mini
- Fallback: Anthropic Claude-3-Haiku
- Alternative: Google Gemini Pro

#### `public.app_config`
```sql
- id (UUID, PK)
- key (TEXT, UNIQUE, NOT NULL)
- value (JSONB)
- description (TEXT)
- category (TEXT)
- data_type (TEXT)
- is_public (BOOLEAN)
- created_at, updated_at
```
**Purpose:** General application configuration (AI providers, email, database, etc.)

**Important Keys:**
- `ai.gemini.api_key` - Gemini API key
- `ai.gemini.model` - Gemini model name
- `ai.gemini.enabled` - Enable/disable Gemini
- `ai.active_provider` - Current active AI provider
- `ocr_providers` - OCR providers configuration
- `email_configs` - Email SMTP settings

---

### **4. Email System (4 tables)**

#### `public.email_templates`
```sql
- id (UUID, PK)
- template_code (TEXT, UNIQUE, NOT NULL)
- subject (TEXT, NOT NULL)
- content (TEXT, NOT NULL)
- variables (JSONB)
- is_active (BOOLEAN)
- created_at, updated_at
```

#### `public.email_logs`
```sql
- id (UUID, PK)
- application_id (UUID) -> references applications
- template_code (TEXT)
- recipient_email (TEXT, NOT NULL)
- subject (TEXT, NOT NULL)
- content (TEXT, NOT NULL)
- status (TEXT) - 'SENT', 'FAILED', 'PENDING'
- sent_at (TIMESTAMPTZ)
- error_message (TEXT)
```

#### `public.email_configs`
```sql
- id (UUID, PK)
- provider (TEXT) - 'gmail', 'sendgrid', 'smtp'
- smtp_host (TEXT)
- smtp_port (INTEGER)
- smtp_user (TEXT)
- smtp_password (TEXT)
- is_active (BOOLEAN)
- created_at, updated_at
```

#### `public.webhook_queue`
```sql
- id (UUID, PK)
- table_name (TEXT, NOT NULL)
- operation (TEXT) - 'INSERT', 'UPDATE', 'DELETE', 'SEND_EMAIL', etc.
- payload (JSONB)
- created_at (TIMESTAMPTZ)
- processed (BOOLEAN)
- attempts (INTEGER)
- max_attempts (INTEGER)
```

---

### **5. Master Data Tables (6 tables)**

#### `public.roles`
```sql
- id (UUID, PK)
- role_name (TEXT, UNIQUE)
- role_code (TEXT, UNIQUE)
- description (TEXT)
- permissions (JSONB)
- is_active (BOOLEAN)
- created_at, updated_at
```

#### `public.interviewers`
```sql
- id (UUID, PK)
- full_name (TEXT, NOT NULL)
- email (TEXT, UNIQUE)
- department (TEXT)
- position (TEXT)
- is_active (BOOLEAN)
- created_at, updated_at
```

#### `public.gender_options`
```sql
- id (UUID, PK)
- value (TEXT, UNIQUE)
- label (TEXT)
- display_order (INTEGER)
- is_active (BOOLEAN)
```

#### `public.location_options`
```sql
- id (UUID, PK)
- value (TEXT, UNIQUE)
- label (TEXT)
- display_order (INTEGER)
- is_active (BOOLEAN)
```

#### `public.hr_actions`
```sql
- id (UUID, PK)
- action_type (TEXT)
- performed_by (UUID)
- target_candidate (UUID)
- action_data (JSONB)
- created_at
```

#### `public.security_logs`
```sql
- id (UUID, PK)
- user_id (UUID)
- action (TEXT)
- resource (TEXT)
- ip_address (TEXT)
- user_agent (TEXT)
- created_at
```

---

### **6. Voting System (2 tables)**

#### `public.vote_acts`
```sql
- id (UUID, PK)
- candidate_id (UUID) -> references candidates
- voter_id (UUID) -> references profiles
- vote_value (INTEGER) - 1 (approve), -1 (reject)
- comment (TEXT)
- created_at
```

#### `public.voting_settings`
```sql
- id (UUID, PK)
- setting_key (TEXT, UNIQUE)
- setting_value (JSONB)
- description (TEXT)
- created_at, updated_at
```

---

### **7. Webhook Configuration (1 table)**

#### `public.webhook_config`
```sql
- id (UUID, PK)
- webhook_url (TEXT)
- secret_key (TEXT)
- enabled (BOOLEAN)
- retry_count (INTEGER)
- timeout_seconds (INTEGER)
- created_at, updated_at
```

---

## 📊 Total Table Count: **27 Tables**

### By Category:
- **Authentication & Users:** 2 tables
- **Candidates & Applications:** 5 tables
- **AI & OCR Configuration:** 3 tables (including NEW raw_documents)
- **Email System:** 4 tables
- **Master Data:** 6 tables
- **Voting System:** 2 tables
- **Webhook Configuration:** 1 table
- **Additional:** 4 tables (contracts, assets, user_resources, network_devices)

---

## 🆕 Recent Changes

### ✅ Added (2025-10-15):
1. **`candidate_raw_documents`** - For AI field mapping and re-mapping
   - Stores raw CV text (never lose data)
   - Supports full-text search
   - Tracks confidence scores per field
   - Enables re-mapping with improved AI models

---

## ❓ Do We Need More Tables?

### ✅ Current Status: **Complete for MVP**

The current 27 tables cover all essential features:
- ✅ User management & authentication
- ✅ Candidate & application tracking
- ✅ AI/OCR configuration
- ✅ Email automation
- ✅ Master data management
- ✅ Voting system
- ✅ Webhooks & integrations
- ✅ **NEW:** Raw document storage for AI mapping

### 🔮 Future Considerations (Not Urgent):

#### 1. **Interview Scheduling** (if not using external calendar)
```sql
public.interview_schedules
- id, candidate_id, interviewer_id
- scheduled_at, duration_minutes
- location, meeting_link
- status, notes
```

#### 2. **Candidate Notes/Comments** (if detailed tracking needed)
```sql
public.candidate_notes
- id, candidate_id, created_by
- note_type, content
- is_private, created_at
```

#### 3. **Email Attachments** (if storing attachments separately)
```sql
public.email_attachments
- id, email_log_id
- file_name, file_url, file_size
- created_at
```

#### 4. **AI Training Data** (if improving AI models)
```sql
public.ai_training_data
- id, candidate_id, raw_document_id
- original_extraction, corrected_extraction
- correction_reason, corrected_by
- created_at
```

### 💡 Recommendation: **No New Tables Needed Right Now**

Current architecture is sufficient. Focus on:
1. ✅ Implementing AI field mapping with existing tables
2. ✅ Testing raw document storage & search
3. ✅ Monitoring system performance
4. ⏳ Add new tables only when specific features require them

---

## 🔍 Table Relationships Diagram

```
┌─────────────────┐
│   auth.users    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌──────────────────────┐
│   profiles      │     │  candidate_sources   │
└─────────────────┘     └──────────┬───────────┘
                                   │
┌─────────────────────────────────┼─────────────┐
│         candidates               │             │
│  ┌────────────┬─────────────────┼─────────┐   │
│  │            │                 │         │   │
│  ▼            ▼                 ▼         ▼   │
│ profiles   applications   documents   raw_docs│
│            vote_acts                           │
└───────────────────────────────────────────────┘

┌─────────────────┐     ┌─────────────────┐
│  app_config     │     │ ai_mapping_cfg  │
│  • AI settings  │     │ • Field maps    │
│  • Gemini key   │     │ • Prompts       │
│  • OCR config   │     │ • Validation    │
└─────────────────┘     └─────────────────┘

┌─────────────────┐     ┌─────────────────┐
│ email_templates │────▶│  email_logs     │
└─────────────────┘     └─────────────────┘
```

---

## 📝 Notes

### RLS (Row Level Security)
- ✅ Enabled on all public tables
- ✅ Admin full access
- ✅ Authenticated users: read/write based on roles
- ✅ Service role: full access for backend operations

### Indexes
- ✅ Primary keys (automatic)
- ✅ Foreign keys (automatic)
- ✅ Common query fields (email, status, enabled, etc.)
- ✅ Full-text search on `candidate_raw_documents.raw_text`

### Triggers
- ✅ `updated_at` auto-update on all tables
- ✅ Webhook queue trigger on candidate status changes
- ✅ Profile creation on user signup
- ✅ Statistics updates on AI mapping operations

---

## 🚀 Related Documentation

- [AI Field Mapping Architecture](./AI_FIELD_MAPPING_ARCHITECTURE.md)
- [Database Setup Guide](./DATABASE_SETUP_GUIDE.md)
- [System Architecture](./architecture/system-overview.md)
- [Import Guide](./IMPORT_GUIDE.md)
