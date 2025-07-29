# 🎯 Candidate Management System - Email Automation

A comprehensive HR candidate management system with automated email workflows, built with React, TypeScript, and Supabase.

## 🚀 Quick Start

### For New Users:
1. **[📚 Documentation](docs/README.md)** - Complete project documentation
2. **[⚡ Setup Guide](docs/setup/github-actions-setup.md)** - Get started in 5 minutes
3. **[🚀 Deployment](docs/deployment/README.md)** - Deploy to production

### For Developers:
```sh
# Clone and setup
git clone https://github.com/AnDang268/email-automator-candidate-flow.git
cd email-automator-candidate-flow

# Install dependencies  
npm install

# Start development server
npm run dev
```

## 🏗️ Technology Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, shadcn-ui
- **Backend**: Supabase (PostgreSQL, Auth, Functions)
- **Email Automation**: N8N Webhooks
- **Deployment**: GitHub Actions CI/CD

## 📊 Features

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

## 🔗 Key Links

### 🌐 Live Application
- **Production**: [Deployed Application](https://lovable.dev/projects/4cb681d0-741c-4028-86c7-765ec0d09700)
- **Supabase Dashboard**: [Database Console](https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf)
- **GitHub Actions**: [CI/CD Workflows](https://github.com/AnDang268/email-automator-candidate-flow/actions)

### 📚 Documentation
- **[Complete Documentation](docs/README.md)** - All guides and references
- **[System Architecture](docs/architecture/system-overview.md)** - Technical overview
- **[Troubleshooting](docs/fixes/)** - Common issues and solutions

## 🛠️ Development

### Local Development
```sh
# Start development server
npm run dev

# Run linting
npm run lint

# Type checking
npm run type-check

# Build for production
npm run build
```

### Database Development
```sh
# Link to Supabase project
npx supabase link --project-ref gfsokdunlgahmjdarwaf

# Pull latest schema
npx supabase db pull

# Apply migrations
npx supabase db push
```

## 🚀 Deployment

### Automatic Deployment (Recommended)
- Push to `main` branch → Auto-deploys via GitHub Actions
- Migrations automatically applied to Supabase
- Real-time monitoring and rollback capabilities

### Manual Deployment
See [Deployment Guide](docs/deployment/README.md) for detailed instructions.

## 📞 Support

### 🐛 Issues & Bugs
- Check [troubleshooting docs](docs/fixes/)
- Review [GitHub Actions logs](https://github.com/AnDang268/email-automator-candidate-flow/actions)
- Verify [Supabase console](https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf)

### 📧 Email Problems
- **Not sending?** → [Webhook Constraint Fix](docs/fixes/webhook-constraint-fix.md)
- **Wrong templates?** → Check email_templates table
- **Queue stuck?** → Check webhook_queue table

### 🔧 Development Help
- **Setup issues** → [GitHub Actions Setup](docs/setup/github-actions-setup.md)
- **Architecture questions** → [System Overview](docs/architecture/system-overview.md)
- **Database schema** → [Migration files](supabase/migrations/)

---

**🎯 Built for efficient HR candidate management with seamless email automation**
