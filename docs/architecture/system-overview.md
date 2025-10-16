# 🏗️ System Architecture - Candidate Management System

## 📋 Overview

Email automation system for HR candidate management with React frontend, Supabase backend, and N8N workflow integration.

## 🏛️ System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │    Database     │
│   (React/TS)    │◄──►│   (Supabase)    │◄──►│  (PostgreSQL)   │
│                 │    │                 │    │                 │
│ - Dashboard     │    │ - RLS Policies  │    │ - Tables        │
│ - Status Dialog │    │ - Functions     │    │ - Triggers      │
│ - Services      │    │ - Triggers      │    │ - Views         │
│ - Components    │    │ - Webhook Queue │    │ - Relations     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                    ┌─────────────────┐
                    │   N8N Webhook   │
                    │   Processing    │
                    │                 │
                    │ - Email Sending │
                    │ - Template Proc │
                    │ - Error Handling│
                    └─────────────────┘
```

## 🗄️ Database Schema

### Core Tables:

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
│ gender          │    │ notes           │    │ certifications  │
│ address         │    │ interview_date  │    │ skills          │
│ created_at      │    │ email_sent      │    │ preferred_work  │
│ updated_at      │    │ email_template  │    │ work_preference │
└─────────────────┘    │ auto_processed  │    └─────────────────┘
                       │ applied_date    │
                       │ last_action_date│
                       │ created_at      │
                       │ updated_at      │
                       └─────────────────┘
```

### Email Automation Tables:

```
┌─────────────────┐    ┌─────────────────┐
│ email_templates │    │ webhook_queue   │
│                 │    │                 │
│ id              │    │ id              │
│ name            │    │ operation       │
│ subject         │    │ table_name      │
│ body            │    │ record_id       │
│ type            │    │ payload         │
│ active          │    │ status          │
│ created_at      │    │ created_at      │
│ updated_at      │    │ processed_at    │
└─────────────────┘    │ error_message   │
                       └─────────────────┘
```

## 🔄 Email Automation Workflow

### 1. Candidate Creation Flow

```
Step 1: Create Candidate
┌─────────────────────────────────────────────────────────┐
│ UI: Create Candidate (Manual/Import)                   │
│ ├─ Form Input                                          │
│ ├─ CSV Import                                          │
│ └─ API Call                                            │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ Database: Insert candidates → applications             │
│ ├─ candidates table: basic info                        │
│ └─ applications table: status = 'PENDING'              │
│    (NO EMAIL SENT for PENDING status)                  │
└─────────────────────────────────────────────────────────┘
```

### 2. Status Update Flow

```
Step 2: Status Update Triggers Email
┌─────────────────────────────────────────────────────────┐
│ UI: Status Update Dialog                               │
│ ├─ PENDING → INTERVIEW                                 │
│ ├─ INTERVIEW → ACCEPTED/REJECTED                       │
│ └─ Manual status change                                │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ Database Trigger: auto_email_trigger()                │
│ ├─ Condition: OLD.status != NEW.status                │
│ ├─ Check: NEW.status requires email                   │
│ └─ Action: Insert into webhook_queue                  │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ Webhook Queue Processing                               │
│ ├─ operation: 'SEND_EMAIL'                            │
│ ├─ payload: candidate + status info                   │
│ └─ status: 'pending'                                  │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│ N8N Webhook Processing                                │
│ ├─ Receive webhook from Supabase                      │
│ ├─ Generate email content from template               │
│ ├─ Send email via configured provider                 │
│ └─ Update webhook_queue status = 'completed'          │
└─────────────────────────────────────────────────────────┘
```

## 🎯 Email Operations

### Candidate Process Emails:

- `SEND_EMAIL` - General candidate notifications
- **INTERVIEW** status → Interview invitation email
- **ACCEPTED** status → Job offer email
- **REJECTED** status → Rejection notification

### User Management Emails:

- `SEND_ACTIVATION_EMAIL` - User account activation
- `SEND_PASSWORD_RESET` - Password reset requests
- `SEND_FORGOT_PASSWORD` - Forgot password flow
- `SEND_PASSWORD` - Temporary password delivery
- `SEND_WELCOME` - Welcome emails for new users

## 🔧 Key Functions & Triggers

### Database Functions:

```sql
-- Main email automation trigger
trigger_candidate_status_email()
  ├─ Validates status transition
  ├─ Determines email template
  └─ Creates webhook queue entry

-- User management emails
trigger_user_activation_email()
  ├─ Handles user registration
  ├─ Sends activation emails
  └─ Manages user onboarding

-- Status validation
validate_status_transition()
  ├─ Ensures valid status flow
  ├─ Prevents invalid transitions
  └─ Maintains data integrity
```

### Database Triggers:

```sql
-- Application status changes
CREATE TRIGGER applications_status_trigger
  AFTER UPDATE ON applications
  FOR EACH ROW
  EXECUTE FUNCTION trigger_candidate_status_email();

-- User account management
CREATE TRIGGER users_activation_trigger
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION trigger_user_activation_email();
```

## 🚀 Deployment Architecture

### CI/CD Pipeline:

```
GitHub Repository
       │
       ▼
GitHub Actions Workflow
       │
   ┌───┴───┐
   │ Test  │ → Supabase Setup Test
   │       │   Migration Validation
   └───┬───┘
       │
       ▼
   ┌───────┐
   │Deploy │ → Migration Deployment
   │       │   Function Updates
   └───┬───┘   Schema Changes
       │
       ▼
Supabase Production Database
```

### Deployment Components:

- **Migrations**: Database schema changes
- **Functions**: PL/pgSQL business logic
- **Triggers**: Automated email workflows
- **RLS Policies**: Row-level security
- **Indexes**: Performance optimization

## 📊 Performance Considerations

### Database Optimization:

- **Indexes** on frequently queried columns
- **Partitioning** for large webhook_queue table
- **Connection pooling** for scalability
- **Query optimization** for dashboard views

### Email Queue Processing:

- **Batch processing** for high volume
- **Retry mechanisms** for failed emails
- **Rate limiting** to prevent spam
- **Dead letter queue** for permanent failures

## 🔒 Security Architecture

### Authentication:

- **Supabase Auth** for user management
- **JWT tokens** for API access
- **Row Level Security** for data isolation
- **Role-based permissions** for features

### Data Protection:

- **Encrypted connections** (SSL/TLS)
- **Sensitive data masking** in logs
- **Access audit trails** for compliance
- **Regular security updates** and patches

## 📞 Integration Points

### External Services:

- **N8N Webhook Endpoint** - Email processing
- **Email Service Provider** - Actual email delivery
- **File Storage** - CV and document uploads
- **Analytics** - Usage and performance metrics

### API Endpoints:

- **REST API** - Standard CRUD operations
- **Real-time subscriptions** - Live data updates
- **Webhook callbacks** - External integrations
- **File upload endpoints** - Document handling

---

**🎯 Architecture Goal: Scalable, maintainable, and reliable candidate management system**
