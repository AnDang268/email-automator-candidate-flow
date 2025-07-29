# 🚀 Deployment Plan - Email Automation System

## 📋 **Tình trạng hiện tại:**

✅ **Đã hoàn thành:**
- [x] Backup tất cả migrations vào `supabase/migrations_backup/`
- [x] Sửa timestamp file `20250131999999_*` → `20250131000004_*`
- [x] Tạo core migrations set (6 files quan trọng)
- [x] Thiết lập GitHub Actions auto-deployment
- [x] Tạo test workflow để verify setup

## 🎯 **Deployment Strategy: Phased Approach**

### 📦 **Phase 1: Core Email Automation (Khuyến nghị bắt đầu)**

**Files to deploy:**
1. `20250130000000_fix_missing_email_trigger.sql` (852B)
2. `20250131000000_user_email_automation.sql` (7KB)
3. `20250131000001_update_webhook_constraints.sql` (1.9KB)
4. `20250131000002_comprehensive_webhook_fix.sql` (3.2KB)
5. `20250131000003_n8n_webhook_config.sql` (8.7KB)
6. `20250131000004_fix_email_automation_logic.sql` (11KB)

**Tổng dung lượng:** ~32KB
**Ước tính thời gian:** 2-5 phút

### 📦 **Phase 2: Additional Webhook Fixes (Sau khi Phase 1 stable)**

**Files:**
- `20250131024500_fix_webhook_operations_complete.sql`
- `20250729035100-webhook-fixes.sql`
- `20250729035037-*.sql`

### 📦 **Phase 3: Legacy Schema & Features (Cuối cùng nếu cần)**

**Files:** 35+ legacy migrations từ tháng 7

## 🔧 **Pre-Deployment Checklist:**

### ✅ **Requirements:**
- [ ] GitHub Secrets đã được cấu hình
  - [ ] `SUPABASE_ACCESS_TOKEN`
  - [ ] `SUPABASE_PROJECT_REF`
  - [ ] `SUPABASE_DB_PASSWORD`
- [ ] Test workflow đã chạy thành công
- [ ] Database có backup gần đây
- [ ] Team members được thông báo

### 🧪 **Testing checklist:**
- [ ] Test Supabase Setup workflow → PASS
- [ ] Verify connection to Supabase project
- [ ] Check migration list command works
- [ ] Confirm no syntax errors in SQL files

## 🚀 **Deployment Steps:**

### 🥇 **Step 1: Setup GitHub Secrets**

1. Vào GitHub repository: `https://github.com/AnDang268/email-automator-candidate-flow`
2. Settings → Secrets and variables → Actions
3. Thêm 3 secrets:

```
SUPABASE_ACCESS_TOKEN=sbp_xxxxxxxxxxxx
SUPABASE_PROJECT_REF=gfsokdunlgahmjdarwaf  
SUPABASE_DB_PASSWORD=your_database_password
```

### 🥈 **Step 2: Test Connection**

1. Vào GitHub Actions tab
2. Chọn "Test Supabase Setup" workflow
3. Click "Run workflow" → "Run workflow"
4. Đợi kết quả → phải PASS tất cả steps

### 🥉 **Step 3: Deploy Core Migrations**

**Option A: Automatic (Khuyến nghị)**
```bash
# Commit migrations và push
git add supabase/migrations/20250131000004_fix_email_automation_logic.sql
git commit -m "Fix: Correct timestamp for email automation logic migration"
git push origin main
```
Auto-deployment sẽ tự động chạy!

**Option B: Manual**
1. Vào GitHub Actions → "Deploy to Supabase"
2. Click "Run workflow" → "Run workflow"

### 🏆 **Step 4: Verify Deployment**

1. Check GitHub Actions logs → tất cả steps PASS
2. Vào Supabase Dashboard → Database → Schema
3. Verify tables/functions được tạo:
   - `webhook_queue` table
   - `email_templates` table  
   - `trigger_candidate_status_email()` function
   - `trigger_user_activation_email()` function

## 📊 **Expected Results:**

### ✅ **Sau khi deploy thành công:**

**Database Objects:**
- 📧 **Email Templates**: Các template cho candidate notifications
- 🎣 **Webhooks**: N8N integration hooks
- 🔄 **Status Triggers**: Auto-email khi update trạng thái candidate
- 👥 **User Management**: Email automation cho user accounts

**Application Features:**
- ✅ Candidate status update → auto send email
- ✅ User registration → auto send welcome email  
- ✅ Interview scheduling → auto send interview invite
- ✅ Application rejection/acceptance → auto notification

## 🚨 **Rollback Plan:**

Nếu có vấn đề:

1. **Immediate rollback:**
```sql
-- Vào Supabase SQL Editor, chạy:
DROP FUNCTION IF EXISTS trigger_candidate_status_email CASCADE;
DROP FUNCTION IF EXISTS trigger_user_activation_email CASCADE;
-- Restore from backup nếu cần
```

2. **GitHub Actions rollback:**
   - Revert commit gây ra vấn đề
   - Push revert → auto-deploy sẽ chạy

## 📞 **Next Actions:**

### 🎯 **Bạn cần làm ngay:**

1. **Cấu hình GitHub Secrets** (5 phút)
2. **Run test workflow** (2 phút)  
3. **Deploy Phase 1** (commit + push)
4. **Verify results** (5 phút)

### 🎉 **Sau khi thành công:**

- ✅ Email automation system hoạt động
- ✅ Status updates trigger emails automatically
- ✅ N8N webhooks configured
- ✅ Future migrations auto-deploy

---

**🚀 Ready to deploy? Hãy bắt đầu với GitHub Secrets setup!**