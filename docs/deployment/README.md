# 🚀 Deployment Guide - Email Automation System

## 📋 Overview

Complete guide for deploying the email automation system to Supabase with GitHub Actions integration.

## 🎯 Quick Start (5 minutes)

### Step 1: GitHub Secrets Setup

1. Go to: [GitHub Secrets](https://github.com/AnDang268/email-automator-candidate-flow/settings/secrets/actions)
2. Add these 3 secrets:

```
SUPABASE_PROJECT_REF=your_project_ref_here
SUPABASE_DB_PASSWORD=your_secure_database_password
SUPABASE_ACCESS_TOKEN=your_service_role_key_or_personal_token
```

### Step 2: Test Setup

1. Go to: [GitHub Actions](https://github.com/AnDang268/email-automator-candidate-flow/actions)
2. Run "Test Supabase Setup" workflow
3. Verify all steps pass ✅

### Step 3: Deploy

- **Automatic**: Push changes to `main` branch (migrations auto-deploy)
- **Manual**: Run "Deploy to Supabase" workflow

## 🔧 Deployment Methods

### Method 1: GitHub Actions (Recommended)

**Prerequisites:**

- GitHub Secrets configured (see above)
- Repository Actions enabled

**Auto-deployment triggers:**

- Push to `main` branch
- Changes in `supabase/migrations/**`
- Changes in `supabase/functions/**`

**Manual deployment:**

1. GitHub Actions → "Deploy to Supabase"
2. Click "Run workflow"

### Method 2: Local CLI Deployment

**Prerequisites:**

- Node.js installed
- Supabase CLI access

```bash
# Setup environment
echo "SUPABASE_ACCESS_TOKEN=<token>" > .env.local
echo "SUPABASE_PROJECT_REF=gfsokdunlgahmjdarwaf" >> .env.local
echo "SUPABASE_DB_PASSWORD=your_secure_password" >> .env.local

# Link project
npx supabase link --project-ref gfsokdunlgahmjdarwaf

# Deploy migrations
npx supabase db push

# Cleanup (important for security)
rm .env.local
```

### Method 3: Manual SQL Execution

**When to use:** CLI/Actions not working

1. Go to: [Supabase SQL Editor](https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql)
2. Execute migration files in order:
   - `20250130000000_fix_missing_email_trigger.sql`
   - `20250131000000_user_email_automation.sql`
   - `20250131000001_update_webhook_constraints.sql`
   - `20250131000002_comprehensive_webhook_fix.sql`
   - `20250131000003_n8n_webhook_config.sql`
   - `20250131000004_fix_email_automation_logic.sql`

## 📊 Verification

### Database Objects Created:

- ✅ Tables: `webhook_queue`, `email_templates`
- ✅ Functions: `trigger_candidate_status_email()`, `trigger_user_activation_email()`
- ✅ Triggers: Email automation on status changes

### Application Features:

- ✅ Candidate status update → auto email
- ✅ User registration → welcome email
- ✅ Interview scheduling → invite email
- ✅ Application decisions → notification email

## 🚨 Troubleshooting

### Common Issues:

**"Project not found"**

- Check `SUPABASE_PROJECT_REF=gfsokdunlgahmjdarwaf`

**"Authentication failed"**

- Verify `SUPABASE_ACCESS_TOKEN` (use Service Role key)
- Try Personal Access Token if Service Role fails

**"Permission denied"**

- Check repository admin access
- Verify database password

**GitHub Actions disabled**

- Repository Settings → Actions → Enable

### Rollback Plan:

```sql
-- Emergency rollback (run in Supabase SQL Editor)
DROP FUNCTION IF EXISTS trigger_candidate_status_email CASCADE;
DROP FUNCTION IF EXISTS trigger_user_activation_email CASCADE;
-- Restore from backup if needed
```

## 📞 Support

For issues:

1. Check [GitHub Actions logs](https://github.com/AnDang268/email-automator-candidate-flow/actions)
2. Verify [Supabase Dashboard](https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf)
3. Review migration files in `supabase/migrations/`

---

**🎯 Goal: Working auto-deployment + Email automation system**
