# 🚀 AI-Powered Email Automation System

A comprehensive HR candidate management system with **AI-powered email automation**, ShareLink document processing, and intelligent template management. Built with React, TypeScript, and Supabase.

## 🌟 NEW: Real Nodemailer Email System

### 🚀 Real SMTP Email Sending
- **Nodemailer Backend Server** running on localhost:3001
- **Real Gmail SMTP integration** with App Password authentication
- **HTML & Plaintext dual format** email support
- **Professional email templates** (welcome, interview, job_offer)
- **AI-generated email content** with customizable prompts

### 🤖 Smart Email Composer
- **Template-based email composition** with dynamic variables
- **AI content generation** from ChatGPT/AI shared links
- **Dual sending methods**: DIRECT SMTP ↔ N8N workflow
- **Email scheduling** and preview functionality
- **Multi-recipient support** with bulk operations

### 📄 ShareLink Document Processor  
- **Process AI share links** (ChatGPT, Google Docs, Notion) → Generate documents
- **Multiple format support**: Markdown, DOCX, PDF
- **AI content enhancement** and structured data extraction
- **Bulk document processing** and management

### ⚙️ Intelligent Configuration
- **Config-based email routing**: Automatically switch between n8n/Supabase 
- **Webhook testing** for n8n integration
- **AI generation settings**: Tone, language, provider selection
- **Real-time configuration** updates

## 🎯 Core Features

### ✅ Candidate Management
- **Advanced candidate profiles** with document attachments
- **Interview scheduling** with automated notifications
- **Status workflow**: PENDING → INTERVIEW → ACCEPTED/REJECTED
- **Bulk import/export** capabilities

### ✅ Email Operations
- **Smart interview invitations** with AI personalization  
- **Automated status notifications** based on workflow
- **Template management** with variable substitution
- **Email queue monitoring** and retry mechanisms
- **Usage analytics** and delivery tracking

### ✅ DevOps Features

- Automated deployment with GitHub Actions
- Database migrations and schema management
- Real-time webhook processing
- Comprehensive error handling and logging

## 🏗️ Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, shadcn-ui
- **Backend**: Supabase (PostgreSQL, Auth, Edge Functions) + Express.js Email Server
- **Email**: Nodemailer (Gmail SMTP) + AI Content Generation (Gemini/OpenAI/Claude)
- **AI**: Multi-provider support (Google Gemini, OpenAI GPT, Anthropic Claude)
- **PDF/OCR**: pdf.js, Tesseract.js for CV parsing
- **UI Framework**: Vercel Design Standards (max-width: 1170px, responsive breakpoints)
- **Deployment**: Vercel (Frontend) + GitHub Actions CI/CD

## 📋 Prerequisites

- Node.js 18+
- Gmail account with App Password enabled
- Supabase account
- N8N instance (optional - for legacy email automation)
- GitHub account (for CI/CD)

## 🔧 Setup Instructions

### 1. Clone and Install

```bash
git clone https://github.com/AnDang268/email-automator-candidate-flow.git
cd email-automator-candidate-flow

# Install frontend dependencies
npm install

# Install backend email server dependencies
cd server
npm install
cd ..
```

### 2. Environment Configuration

#### Frontend Environment Variables

Create `.env.local`:

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# AI Features (NEW)
VITE_GEMINI_API_KEY=your-gemini-api-key

# N8n Integration (Optional - Legacy)
VITE_N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook
VITE_N8N_API_KEY=your-n8n-api-key

# Gmail SMTP Configuration for Real Email Sending
GMAIL_APP_PASSWORD=your-gmail-app-password
```

#### Backend Email Server Environment

Create `.env` in root directory:

```env
# Gmail SMTP Configuration for real email sending
# Create App Password at: https://myaccount.google.com/apppasswords
GMAIL_APP_PASSWORD=your-gmail-app-password

# Optional: Custom email settings
GMAIL_USERNAME=your-gmail@gmail.com
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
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
# Terminal 1: Start frontend
npm run dev

# Terminal 2: Start backend email server
cd server
npm run dev
```

### 🚀 Real Email System Testing

#### Steps to Test Real Email Sending:

1. **Setup Gmail App Password**:
   - Go to [Google Account App Passwords](https://myaccount.google.com/apppasswords)
   - Generate a new App Password for "Mail"
   - Update `.env` with your App Password

2. **Start Both Servers**:
   ```bash
   # Terminal 1: Frontend (localhost:5173)
   npm run dev
   
   # Terminal 2: Backend Email Server (localhost:3001)
   cd server && npm run dev
   ```

3. **Test Email Features**:
   - Navigate to `/email-demo` route for Nodemailer demo
   - Configure DIRECT SMTP method in Email Settings
   - Test sending HTML/plaintext, AI-generated, or template emails
   - Check recipient inbox for real emails

4. **Available Email Templates**:
   - **Welcome Email**: New employee onboarding
   - **Interview Invitation**: Candidate interview scheduling  
   - **Job Offer**: Official job offer with details

5. **AI Content Generation**:
   - Use AI prompts to automatically generate email content
   - Supports personalized content based on context
   - HTML and plaintext versions generated automatically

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

#### 📖 Core Documentation
- **[📧 Email System](docs/EMAIL_SYSTEM.md)** - Email automation & template management
- **[🗄️ Database](docs/DATABASE.md)** - Complete database schema & migration guide
- **[🏗️ Architecture](docs/ARCHITECTURE.md)** - System architecture overview
- **[🔌 API Reference](docs/API_REFERENCE.md)** - Complete API documentation
- **[🚀 Deployment Guide](docs/DEPLOYMENT_GUIDE.md)** - Production deployment instructions
- **[🔒 Security](docs/SECURITY.md)** - Security policies and best practices

#### 🛠️ Setup & Configuration
- **[Gmail SMTP Setup](docs/GMAIL_SMTP_SETUP.md)** - Configure Gmail for email sending
- **[Dynamic Field Mapping](docs/DYNAMIC_FIELD_MAPPING_GUIDE.md)** - AI-powered field mapping
- **[AI Multi-Provider System](docs/AI_MULTI_PROVIDER_SYSTEM.md)** - Multiple AI provider configuration

#### 🎨 Design & UI
- **[UI Design System](docs/design/UI_DESIGN_SYSTEM_VERCEL_STANDARD.md)** - Vercel design standards
- **[Implementation Guide](docs/design/IMPLEMENTATION_GUIDE.md)** - UI implementation guidelines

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
