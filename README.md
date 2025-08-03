# 🎯 HR Email Automation System

A comprehensive HR candidate management system with automated email workflows, built with React, TypeScript, and Supabase.

## 🚀 Features

### ✅ Core Functionality

- **Candidate Management** - Create, update, track candidates
- **Email Automation** - Automated interview invites, status updates
- **Status Workflow** - PENDING → INTERVIEW → ACCEPTED/REJECTED
- **User Management** - Authentication, permissions, roles

### ✅ Email Operations

- Interview invitation emails
- Application status notifications
- User activation emails
- Password reset workflows
- Welcome emails for new users

### ✅ DevOps Features

- Automated deployment with GitHub Actions
- Database migrations and schema management
- Real-time webhook processing
- Comprehensive error handling and logging

## 🏗️ Technology Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, shadcn-ui
- **Backend**: Supabase (PostgreSQL, Auth, Functions)
- **Email Automation**: N8N Webhooks
- **Deployment**: GitHub Actions CI/CD

## 📋 Prerequisites

- Node.js 18+
- Supabase account
- N8N instance (for email automation)
- GitHub account (for CI/CD)

## 🔧 Setup Instructions

### 1. Clone and Install

```bash
git clone https://github.com/AnDang268/email-automator-candidate-flow.git
cd email-automator-candidate-flow
npm install
```

### 2. Environment Configuration

#### Frontend Environment Variables

Create `.env.local`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

#### Supabase Configuration

1. Create a new Supabase project
2. Get your project URL and anon key
3. Update `src/integrations/supabase/client.ts`

#### N8N Configuration

1. Set up N8N instance
2. Create webhook endpoint: `https://your-n8n.com/webhook/hr-automation`
3. Configure SMTP settings in N8N

### 3. Database Setup

#### Run Initial Migration

```bash
npx supabase link --project-ref your-project-ref
npx supabase db push
```

#### Required Extensions

- `uuid-ossp` - For UUID generation
- `pg_net` - For HTTP requests from database

### 4. Edge Functions

#### Deploy Functions

```bash
npx supabase functions deploy process-email-automation
npx supabase functions deploy parse-cv
```

#### Function Configuration

Set environment variables in Supabase Dashboard:

- `N8N_WEBHOOK_URL` - Your N8N webhook URL
- `N8N_WEBHOOK_SECRET` - Webhook secret for security

### 5. N8N Workflow Setup

#### Required Workflow

Create a workflow that:

1. Receives webhook from Supabase Edge Function
2. Extracts candidate and application data
3. Generates email content using templates
4. Sends email via SMTP
5. Logs email status

#### Webhook Configuration

- **URL**: `https://your-n8n.com/webhook/hr-automation`
- **Method**: POST
- **Headers**: Include authentication if needed

## 🚀 Deployment

### Local Development

```bash
npm run dev
```

### Production Deployment

#### GitHub Actions (Automatic)

1. Push to `main` branch
2. GitHub Actions automatically deploys:
   - Database migrations
   - Edge Functions
   - Frontend (if configured)

#### Manual Deployment

```bash
# Build frontend
npm run build

# Deploy to your hosting provider
# (Vercel, Netlify, etc.)
```

## 📊 Database Schema

### Core Tables

- `profiles` - User profiles and roles
- `candidates` - Candidate information
- `applications` - Application status and details
- `email_templates` - Email content templates
- `webhook_queue` - Email automation queue
- `email_logs` - Email sending history

### Key Functions

- `fn_candidate_status_webhook()` - Triggers email on status change
- `handle_new_user()` - Creates profile on user signup
- `get_current_user_role()` - Gets current user role

## 🔄 Email Automation Flow

```
1. User updates candidate status
   ↓
2. Database trigger creates webhook
   ↓
3. Edge Function processes webhook
   ↓
4. N8N receives webhook data
   ↓
5. Email template is populated
   ↓
6. Email sent via SMTP
   ↓
7. Email logged in database
```

## 🛠️ Development

### Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run lint         # Run ESLint
npm run preview      # Preview production build
```

### Database Development

```bash
npx supabase db pull    # Pull latest schema
npx supabase db push    # Push migrations
npx supabase db reset   # Reset database
```

## 🔗 Key Links

### 🌐 Live Application

- **Production**: [Deployed Application](https://email-automator-candidate-flow-khoi-dangs-projects.vercel.app/)
- **Supabase Dashboard**: [Database Console](https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf)
- **GitHub Actions**: [CI/CD Workflows](https://github.com/AnDang268/email-automator-candidate-flow/actions)

### 📚 Documentation

- **[System Architecture](docs/architecture/system-overview.md)** - Technical overview
- **[Troubleshooting](docs/fixes/)** - Common issues and solutions

## 🐛 Troubleshooting

### Common Issues

#### Email Not Sending

1. Check N8N webhook URL configuration
2. Verify SMTP settings in N8N
3. Check webhook queue in Supabase
4. Review Edge Function logs

#### Database Errors

1. Run `npx supabase db pull` to sync schema
2. Check migration status
3. Verify RLS policies

#### Frontend Issues

1. Check environment variables
2. Verify Supabase client configuration
3. Check browser console for errors

### Support

- **Issues**: [GitHub Issues](https://github.com/AnDang268/email-automator-candidate-flow/issues)
- **Documentation**: [Project Docs](docs/README.md)
- **Supabase**: [Project Dashboard](https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf)

## 📄 License

This project is licensed under the MIT License.

---

**🎯 Built for efficient HR candidate management with seamless email automation**
