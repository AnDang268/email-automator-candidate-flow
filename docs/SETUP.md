# Setup & Installation Guide

**Get started in 5 minutes**

## 📑 Table of Contents

1. [Quick Start](#quick-start)
2. [Prerequisites](#prerequisites)
3. [Local Development](#local-development)
4. [Database Setup](#database-setup)
5. [Email Configuration](#email-configuration)
6. [Production Deployment](#production-deployment)

---

## Quick Start

```bash
# 1. Clone & install
git clone <repo-url>
cd email-automator-candidate-flow
npm install

# 2. Setup environment
cp .env.example .env
# Edit .env with your Supabase credentials

# 3. Run dev server
npm run dev
```

Open http://localhost:5173

---

## Prerequisites

- Node.js 20.x
- npm or yarn
- Supabase account (free tier OK)
- Gmail account (for SMTP)

---

## Local Development

### 1. Environment Variables

Create `.env.local`:

```bash
# Supabase
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# Gmail SMTP
GMAIL_USERNAME=nhansu@kienthanhtin.com
GMAIL_APP_PASSWORD=your-app-password

# Email API
VITE_EMAIL_API_URL=http://localhost:3002
```

### 2. Run Development Server

```bash
npm run dev              # Frontend (port 5173)
npm run email-server     # Email server (port 3002)
```

---

## Database Setup

### Method 1: Auto Migration (Recommended)

```bash
# Already completed! Migration ran successfully ✅
# Database: 5 tables → 3 tables
```

### Method 2: Manual Setup

```bash
# 1. Create Supabase project
# 2. Run migration SQL files (in order):
#    - database/migrations/*.sql
```

### Import Initial Data

```bash
# Option A: Via UI
1. Go to Dashboard → Asset Management
2. Click "Import" button
3. Upload CSV templates from docs/google-sheet-templates/

# Option B: Via Scripts
npm run import:data
```

**Templates:** 16 CSV files in `docs/google-sheet-templates/`

See: [DATABASE.md](DATABASE.md) for complete schema

---

## Email Configuration

### Gmail SMTP Setup

**Step 1: Enable 2FA**
1. Go to https://myaccount.google.com/security
2. Enable 2-Step Verification

**Step 2: Generate App Password**
1. Go to https://myaccount.google.com/apppasswords
2. Create password for "Mail"
3. Copy 16-character password

**Step 3: Add to .env**
```bash
GMAIL_USERNAME=nhansu@kienthanhtin.com
GMAIL_APP_PASSWORD=abcd efgh ijkl mnop  # Spaces OK
```

**Step 4: Test**
```bash
npm run test:email
```

See: [GMAIL_SMTP_SETUP.md](GMAIL_SMTP_SETUP.md) for troubleshooting

---

## Production Deployment

### Vercel Deployment

**1. Connect Repository**
- Go to https://vercel.com
- Import git repository
- Framework: Vite

**2. Environment Variables**
Add in Vercel dashboard:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-key
VITE_PRODUCTION_URL=https://your-app.vercel.app
GMAIL_USERNAME=your-email
GMAIL_APP_PASSWORD=your-password
```

**3. Build Settings**
```
Build Command: npm run build
Output Directory: dist
Install Command: npm install
```

**4. Deploy**
```bash
git push origin main  # Auto-deploys
```

**Production URL:** https://hrflow.kienthanhtin.com

See: [PRODUCTION_DEPLOYMENT.md](PRODUCTION_DEPLOYMENT.md) for details

---

## Troubleshooting

### Build Fails
```bash
# Clear cache
rm -rf node_modules dist
npm install
npm run build
```

### Database Connection Issues
- Check Supabase URL & keys
- Verify RLS policies enabled
- Check network/firewall

### Email Not Sending
- Verify Gmail app password
- Check SMTP port (587)
- Test with: `npm run test:email`

---

## Related Docs

- [DATABASE.md](DATABASE.md) - Database schema & migration
- [EMAIL_SYSTEM.md](EMAIL_SYSTEM.md) - Email configuration
- [ARCHITECTURE.md](ARCHITECTURE.md) - System architecture
- [SECURITY.md](SECURITY.md) - Security setup

---

**Setup Time:** ~5 minutes
**Support:** Check GitHub Issues
