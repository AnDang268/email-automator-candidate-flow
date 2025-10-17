# GitHub Secrets Setup Guide

## 🔐 Required Secrets for Workflows

To fix the failing GitHub Actions workflows, you need to configure the following secrets in your repository.

---

## 📍 Where to Add Secrets

1. Go to: **https://github.com/AnDang268/email-automator-candidate-flow/settings/secrets/actions**
2. Click **"New repository secret"**
3. Add each secret below

---

## 🚀 Required Secrets

### 1. Supabase Configuration

```
Name: VITE_SUPABASE_URL
Value: https://gfsokdunlgahmjdarwaf.supabase.co
Description: Your Supabase project URL
```

```
Name: VITE_SUPABASE_ANON_KEY  
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw
Description: Your Supabase anonymous/public key
```

### 2. Vercel Configuration (Required for deployment)

```
Name: VERCEL_TOKEN
Value: [Get from https://vercel.com/account/tokens]
Description: Vercel API token for deployments
```

```
Name: VERCEL_ORG_ID
Value: [Get from Vercel project settings]
Description: Your Vercel organization ID
```

```
Name: VERCEL_PROJECT_ID
Value: [Get from Vercel project settings]  
Description: Your Vercel project ID
```

**How to get Vercel IDs:**
1. Go to: https://vercel.com/khoi-dangs-projects/email-automator-candidate-flow/settings
2. Scroll down to "Project ID"
3. Copy the values

### 3. Custom Server (Optional - only if you have your own server)

```
Name: SERVER_HOST
Value: hrflow.kienthanhtin.com (or your server IP)
Description: Your production server hostname
```

```
Name: SERVER_USER
Value: your-ssh-username
Description: SSH username for server deployment
```

```
Name: SERVER_SSH_KEY
Value: [Your private SSH key]
Description: Private SSH key for server authentication
```

---

## 🧪 How to Find Your Vercel IDs

### Method 1: Via Vercel CLI
```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Get project info
vercel project ls
```

### Method 2: Via Vercel Dashboard
1. Go to https://vercel.com
2. Open your project: **email-automator-candidate-flow**
3. Go to **Settings** → **General**
4. Copy **Project ID** and **Org ID**

---

## ✅ Verify Secrets Are Set

After adding secrets, check they're configured:

1. Go to: https://github.com/AnDang268/email-automator-candidate-flow/settings/secrets/actions
2. You should see:
   - ✅ VITE_SUPABASE_URL
   - ✅ VITE_SUPABASE_ANON_KEY
   - ✅ VERCEL_TOKEN
   - ✅ VERCEL_ORG_ID
   - ✅ VERCEL_PROJECT_ID

---

## 🔄 Re-run Failed Workflows

Once secrets are added:

1. Go to: https://github.com/AnDang268/email-automator-candidate-flow/actions
2. Click on any **failed workflow**
3. Click **"Re-run all jobs"**

---

## 🐛 Current Failing Workflows

Based on your screenshot, these workflows need secrets:

1. ❌ **Deploy to hrflow.kienthanhtin.com** - Needs Vercel secrets
2. ❌ **fix: Improve CV name extraction** - Needs Supabase secrets
3. ❌ **fix: Add critical validation** - Needs Supabase secrets
4. ❌ **docs: Consolidate 170+ files** - Should pass after re-run

---

## 📝 Notes

- Secrets are encrypted and never exposed in logs
- Secrets are only accessible to GitHub Actions
- You can update secrets anytime without affecting existing code
- If you don't have a Vercel account, workflows will skip Vercel deployment (that's OK)

---

## 🆘 Still Having Issues?

If workflows still fail after adding secrets:

1. Check workflow logs: https://github.com/AnDang268/email-automator-candidate-flow/actions
2. Look for specific error messages
3. Verify secret names match exactly (case-sensitive)
4. Ensure Vercel project is linked correctly

---

**Last Updated**: October 17, 2025  
**Repository**: https://github.com/AnDang268/email-automator-candidate-flow
