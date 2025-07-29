# 🔧 Fix GitHub Actions - Complete Solution

## 🚨 **Lỗi GitHub Actions phổ biến:**

1. **Workflow không chạy** - Triggers không hoạt động
2. **403/404 errors** - Permissions issues  
3. **Missing secrets** - GitHub Secrets chưa được setup
4. **Supabase authentication failed** - Token issues

## ✅ **Giải pháp từng bước:**

### **1. 🔑 Setup GitHub Secrets (QUAN TRỌNG NHẤT)**

**Vào:** https://github.com/AnDang268/email-automator-candidate-flow/settings/secrets/actions

**Thêm 3 secrets này:**

```
Name: SUPABASE_PROJECT_REF
Value: gfsokdunlgahmjdarwaf

Name: SUPABASE_DB_PASSWORD  
Value: Kh0iNguyenAn@

Name: SUPABASE_ACCESS_TOKEN
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw
```

### **2. 🔧 Enable GitHub Actions**

1. **Vào:** https://github.com/AnDang268/email-automator-candidate-flow/actions
2. **Nếu thấy banner "Workflows disabled"** → Click **"Enable"**
3. **Nếu thấy "Actions aren't enabled for this repository"** → Click **"Enable Actions"**

### **3. 🧪 Test Workflow Manual**

1. **Vào:** https://github.com/AnDang268/email-automator-candidate-flow/actions
2. **Click:** "Test Supabase Setup" (workflow)
3. **Click:** "Run workflow" → "Run workflow"
4. **Đợi kết quả** - phải có ✅ green checkmark

### **4. 🚀 Trigger Deployment**

**Option A: Manual trigger**
1. **Vào:** https://github.com/AnDang268/email-automator-candidate-flow/actions
2. **Click:** "Deploy to Supabase" 
3. **Click:** "Run workflow" → "Run workflow"

**Option B: Auto trigger by push**
1. **Edit any file** trong repository (ví dụ: README.md)
2. **Commit changes** → sẽ tự động trigger deployment

### **5. 📊 Check Workflow Logs**

Nếu workflow fail:

1. **Click vào workflow run** (có ❌ red X)
2. **Click vào job name** (Deploy migrations and functions)
3. **Expand các steps** để xem error messages
4. **Common errors và fixes:**

**Error: "Project not found"**
```bash
Fix: Check SUPABASE_PROJECT_REF = gfsokdunlgahmjdarwaf
```

**Error: "Authentication failed"**  
```bash
Fix: Check SUPABASE_ACCESS_TOKEN (phải là Service Role key)
```

**Error: "Permission denied"**
```bash
Fix: Ensure repository owner có admin access
```

## 🔍 **Debug Commands**

**Check current secrets:**
- Không thể xem values, nhưng có thể check tên secrets trong repository Settings

**Verify workflow files:**
```bash
ls -la .github/workflows/
cat .github/workflows/deploy.yml
```

**Check triggers:**
```yaml
# deploy.yml should have:
on:
  push:
    branches: [main]
    paths:
      - 'supabase/migrations/**'
      - 'supabase/functions/**'
      - '.github/workflows/deploy.yml'
  workflow_dispatch: # Cho phép chạy thủ công
```

## 🆘 **Nếu vẫn không được:**

### **Option 1: Manual deployment (Recommended)**
```bash
# Run the scripts tôi đã tạo:
chmod +x deploy_script.sh
./deploy_script.sh

# Hoặc quick deploy:
chmod +x quick_deploy.sh  
./quick_deploy.sh
```

### **Option 2: Direct Supabase Dashboard**
1. **Vào:** https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql
2. **Copy nội dung từng migration file** vào SQL Editor
3. **Execute từng file theo thứ tự:**
   - 20250130000000_fix_missing_email_trigger.sql
   - 20250131000000_user_email_automation.sql  
   - 20250131000001_update_webhook_constraints.sql
   - 20250131000002_comprehensive_webhook_fix.sql
   - 20250131000003_n8n_webhook_config.sql
   - 20250131000004_fix_email_automation_logic.sql

### **Option 3: Recreate Workflow**

```yaml
# .github/workflows/deploy.yml
name: Deploy to Supabase

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '18'
      - run: npm install -g @supabase/cli
      - run: supabase link --project-ref ${{ secrets.SUPABASE_PROJECT_REF }}
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}
      - run: supabase db push --include-all
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}
```

## ✅ **Verify Success:**

**1. Check GitHub Actions:**
- ✅ Workflow run có green checkmark
- ✅ All steps passed

**2. Check Supabase:**
- ✅ Tables: `webhook_queue`, `email_templates` 
- ✅ Functions: `trigger_candidate_status_email`
- ✅ Triggers: Email automation active

**3. Test Email System:**
- ✅ Update candidate status → email sent
- ✅ Check webhook_queue table for records

## 📞 **Need Help?**

**Provide:**
1. Screenshot of GitHub Actions error
2. Repository settings permissions
3. Error logs from workflow run

**Check:**
1. Repository owner = AnDang268?
2. All 3 secrets added correctly?
3. Actions enabled in repository?

---

**🎯 Goal: Working GitHub Actions auto-deployment + Email automation!**