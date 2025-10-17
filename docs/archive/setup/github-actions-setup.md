# 🔐 GitHub Actions Setup - Complete Guide

## ⚡ Quick Start (5 minutes)

### Step 1: Add GitHub Secrets

Go to: [Repository Secrets](https://github.com/AnDang268/email-automator-candidate-flow/settings/secrets/actions)

Click "New repository secret" and add these **3 secrets**:

```
Secret 1:
Name: SUPABASE_PROJECT_REF
Value: gfsokdunlgahmjdarwaf

Secret 2:
Name: SUPABASE_DB_PASSWORD
Value: Kh0iNguyenAn@

Secret 3:
Name: SUPABASE_ACCESS_TOKEN
Value: <see_token_options_below>
```

### Step 2: Get SUPABASE_ACCESS_TOKEN

#### Option A: Service Role Key (Recommended)

1. Go to: [Supabase API Settings](https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/settings/api)
2. Find **"Service Role"** section (not anon public)
3. Copy the **Service Role secret** key
4. Use this as `SUPABASE_ACCESS_TOKEN`

#### Option B: Personal Access Token

1. Go to: [Supabase Account Tokens](https://supabase.com/dashboard/account/tokens)
2. Click **"Create new token"**
3. Name: `GitHub Actions Deploy`
4. Scopes: `all` or `write:projects`
5. Copy token (format: `sbp_xxx...`)

### Step 3: Test Setup

1. Go to: [GitHub Actions](https://github.com/AnDang268/email-automator-candidate-flow/actions)
2. Find "Test Supabase Setup" workflow
3. Click "Run workflow" → "Run workflow"
4. Wait for results → must PASS all steps ✅

## 🔧 Enable GitHub Actions

If Actions are disabled:

1. Go to: [Repository Actions](https://github.com/AnDang268/email-automator-candidate-flow/actions)
2. If you see "Workflows disabled" → Click **"Enable"**
3. If you see "Actions aren't enabled" → Click **"Enable Actions"**

## 🚀 Auto-Deployment Setup

### How It Works

**Triggers automatically when:**

- Push to `main` branch
- Changes in `supabase/migrations/**`
- Changes in `supabase/functions/**`

**Manual trigger:**

- Go to Actions → "Deploy to Supabase" → "Run workflow"

### Workflow Process

1. **Checkout** code from repository
2. **Setup** Node.js and dependencies
3. **Install** Supabase CLI
4. **Link** project with Supabase
5. **Check** migration status
6. **Deploy** migrations (`supabase db push`)
7. **Deploy** functions (if any)
8. **Verify** deployment success

## 🧪 Testing & Verification

### Test Sequence:

1. **Test connection**: Verify secrets work
2. **Test deployment**: Run a test migration
3. **Test application**: Check email automation works

### Test Commands:

```bash
# Test migration list
npx supabase migration list

# Test project connection
npx supabase projects list

# Test local deployment (if running locally)
npx supabase db push --dry-run
```

## 🚨 Troubleshooting

### Common Issues & Solutions:

**"Project not found"**

```
Fix: Verify SUPABASE_PROJECT_REF = gfsokdunlgahmjdarwaf
```

**"Authentication failed"**

```
Fix: Check SUPABASE_ACCESS_TOKEN
- Try Service Role key first (Option A)
- If fails, try Personal Access Token (Option B)
```

**"Permission denied"**

```
Fix:
- Check repository admin access
- Verify database password correct
- Ensure token has proper scopes
```

**"Workflows disabled"**

```
Fix: Repository Settings → Actions → Enable workflows
```

### Debug Steps:

1. **Check secrets**: Repository Settings → Secrets → verify names exist
2. **Check logs**: Actions tab → failed workflow → expand steps for errors
3. **Check permissions**: Repository Settings → Actions → General → permissions
4. **Check workflow file**: `.github/workflows/deploy.yml` exists and valid

## 🔒 Security Best Practices

### ✅ Do:

- Use GitHub Secrets for all sensitive data
- Use Service Role key when possible
- Regularly rotate access tokens
- Monitor workflow logs for issues

### ❌ Don't:

- Commit passwords/tokens to code
- Share tokens in chat/email
- Use unlimited scope tokens
- Leave test tokens in production

## 📋 Workflow Configuration

### Current Workflow (`.github/workflows/deploy.yml`):

```yaml
name: Deploy to Supabase

on:
  push:
    branches: [main]
    paths:
      - "supabase/migrations/**"
      - "supabase/functions/**"
  workflow_dispatch: # Manual trigger

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "18"
      - run: npm install -g @supabase/cli
      - run: supabase link --project-ref ${{ secrets.SUPABASE_PROJECT_REF }}
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}
      - run: supabase db push --include-all
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}
```

## 📞 Support

### If setup fails:

1. **Manual deployment**: Use `docs/deployment/README.md`
2. **Direct SQL**: Execute migrations in Supabase Dashboard
3. **Local CLI**: Run deployment scripts locally

### Get help:

- Check workflow logs in GitHub Actions
- Verify Supabase project dashboard
- Review migration files for syntax errors

---

**🎯 Success criteria: Green checkmarks in GitHub Actions + Working email automation**
