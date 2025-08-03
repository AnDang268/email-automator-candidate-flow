# 📚 Documentation Index - Candidate Management System

## 🎯 Quick Start

New to the project? Start here:

1. **[GitHub Actions Setup](setup/github-actions-setup.md)** - Configure deployment in 5 minutes
2. **[Deployment Guide](deployment/README.md)** - Deploy the system to Supabase
3. **[System Architecture](architecture/system-overview.md)** - Understand how it works

## 📁 Documentation Structure

### 🚀 Setup & Deployment

- **[GitHub Actions Setup](setup/github-actions-setup.md)** - Complete CI/CD configuration
- **[Deployment Guide](deployment/README.md)** - All deployment methods (automatic, manual, CLI)

### 🔧 Fixes & Troubleshooting

- **[Webhook Constraint Fix](fixes/webhook-constraint-fix.md)** - Fix email automation errors
- **[Database Fixes](fixes/)** - Common database issues and solutions

### 🏗️ Architecture & Design

- **[System Overview](architecture/system-overview.md)** - Complete system architecture
- **[Email Workflow](architecture/)** - Email automation flow diagrams
- **[Database Schema](architecture/)** - Table relationships and design

### 📋 Legacy Documentation

- **[Archived Files](legacy/)** - Old documentation files (for reference)

## 🚀 Getting Started Checklist

### For Developers:

- [ ] Read [System Architecture](architecture/system-overview.md)
- [ ] Set up [GitHub Actions](setup/github-actions-setup.md)
- [ ] Deploy using [Deployment Guide](deployment/README.md)
- [ ] Test email automation workflow

### For DevOps:

- [ ] Configure [GitHub Secrets](setup/github-actions-setup.md#step-1-add-github-secrets)
- [ ] Set up [Auto-deployment](setup/github-actions-setup.md#auto-deployment-setup)
- [ ] Monitor deployment workflows
- [ ] Set up backup and monitoring

### For HR Users:

- [ ] Access the deployed application
- [ ] Test candidate creation workflow
- [ ] Verify email notifications work
- [ ] Configure email templates

## 🎯 Common Tasks

### 📧 Email Issues

- **Emails not sending?** → [Webhook Constraint Fix](fixes/webhook-constraint-fix.md)
- **Wrong email templates?** → Check email_templates table
- **Email queue stuck?** → Check webhook_queue table status

### 🚀 Deployment Issues

- **GitHub Actions failing?** → [Setup Guide Troubleshooting](setup/github-actions-setup.md#troubleshooting)
- **Migration errors?** → [Deployment Guide](deployment/README.md#troubleshooting)
- **Permission denied?** → Check Supabase secrets and tokens

### 🔧 Development

- **Database schema changes** → Create new migration files
- **New email types** → Update webhook constraint and functions
- **UI changes** → Test with email workflow integration

## 📞 Support & Resources

### Internal Resources:

- **Supabase Dashboard**: [Project Console](https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf)
- **GitHub Repository**: [Actions & Workflows](https://github.com/AnDang268/email-automator-candidate-flow/actions)
- **N8N Webhook**: Email processing workflows

### External Documentation:

- [Supabase Documentation](https://supabase.com/docs)
- [GitHub Actions Guide](https://docs.github.com/en/actions)
- [React TypeScript Best Practices](https://react-typescript-cheatsheet.netlify.app/)

## 🔄 Documentation Maintenance

This documentation consolidates and replaces multiple scattered markdown files:

### Consolidated Documents:

- ✅ **Deployment**: Merged DEPLOYMENT_PLAN.md, DEPLOYMENT_SETUP.md, MANUAL_DEPLOY.md
- ✅ **Setup**: Merged GITHUB_SECRETS_SETUP.md, QUICK_SETUP.md, FIX_GITHUB_ACTIONS.md
- ✅ **Architecture**: Merged SYSTEM_ARCHITECTURE_REVIEW.md, FINAL_SYSTEM_REVIEW_SUMMARY.md
- ✅ **Fixes**: Merged all WEBHOOK\_\*\_FIX.md files

### Legacy Files (Moved to docs/legacy/):

- Old deployment guides
- Duplicate setup instructions
- Obsolete architecture documents
- Historical fix documentation

---

**🎯 Goal: Centralized, organized, and maintainable documentation for the entire system**
