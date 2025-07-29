# 🛠️ Manual Deployment - Backup Plan

## 🚨 **Khi nào dùng manual deploy:**
- GitHub Actions không access được (404 error)
- Repository permissions không đủ
- Cần deploy ngay lập tức
- Troubleshooting migrations

## 🎯 **Prerequisites:**
- Node.js đã cài đặt
- npm/npx access
- Supabase credentials (đã có ✅)

## 🚀 **Option A: Using npx (Khuyến nghị)**

### **Bước 1: Setup environment**
```bash
# Tạo .env file local (CHỈ cho deployment, không commit)
echo "SUPABASE_ACCESS_TOKEN=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw" > .env.local
echo "SUPABASE_PROJECT_REF=gfsokdunlgahmjdarwaf" >> .env.local
echo "SUPABASE_DB_PASSWORD=Kh0iNguyenAn@" >> .env.local
```

### **Bước 2: Link project**
```bash
npx supabase link --project-ref gfsokdunlgahmjdarwaf
```

### **Bước 3: Deploy migrations**
```bash
# Deploy tất cả migrations
npx supabase db push

# Hoặc deploy core migrations only
npx supabase db push --include-all
```

### **Bước 4: Verify**
```bash
# Check migration status
npx supabase migration list

# Test connection
npx supabase projects list
```

## 🚀 **Option B: SQL Manual Execute**

### **Nếu Supabase CLI không hoạt động:**

1. **Vào Supabase Dashboard:**
   https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql

2. **Chạy từng migration theo thứ tự:**
   ```sql
   -- Copy nội dung từ supabase/migrations_core/ theo thứ tự:
   -- 1. 20250130000000_fix_missing_email_trigger.sql
   -- 2. 20250131000000_user_email_automation.sql
   -- 3. 20250131000001_update_webhook_constraints.sql
   -- 4. 20250131000002_comprehensive_webhook_fix.sql  
   -- 5. 20250131000003_n8n_webhook_config.sql
   -- 6. 20250131000004_fix_email_automation_logic.sql
   ```

3. **Execute từng file một** trong SQL Editor

## 📋 **Migration Order (Important!):**

```bash
# Core migrations - chạy theo thứ tự này:
1. 20250130000000_fix_missing_email_trigger.sql     (852B)
2. 20250131000000_user_email_automation.sql        (7KB) 
3. 20250131000001_update_webhook_constraints.sql   (1.9KB)
4. 20250131000002_comprehensive_webhook_fix.sql    (3.2KB)
5. 20250131000003_n8n_webhook_config.sql          (8.7KB)
6. 20250131000004_fix_email_automation_logic.sql  (11KB)
```

## ✅ **Verify Deployment Success:**

### **Check trong Supabase Dashboard:**
1. **Tables created:**
   - `webhook_queue`
   - `email_templates`  
   - Updated candidate/profile tables

2. **Functions created:**
   - `trigger_candidate_status_email()`
   - `trigger_user_activation_email()`
   - `validate_status_transition()`

3. **Triggers active:**
   - Email automation on status changes
   - User management triggers

## 🧪 **Test Email System:**

### **Test trong application:**
1. **Create/update candidate status** → email should trigger
2. **Check webhook_queue table** → records should appear
3. **Test user registration** → welcome email should send

## 🛡️ **Cleanup:**

```bash
# Xóa .env.local sau khi deploy (BẢO MẬT!)
rm .env.local

# Hoặc chắc chắn không commit
echo ".env.local" >> .gitignore
```

## 📞 **Troubleshooting:**

### **Lỗi thường gặp:**
1. **Permission denied** → Check SUPABASE_ACCESS_TOKEN
2. **Project not found** → Check SUPABASE_PROJECT_REF  
3. **Migration failed** → Chạy từng file riêng lẻ
4. **CLI not working** → Dùng Option B (SQL manual)

---

**🎯 Mục tiêu: Deploy thành công 6 core migrations và có email automation hoạt động!**