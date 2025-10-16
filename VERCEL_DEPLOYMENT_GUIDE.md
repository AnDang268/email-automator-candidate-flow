# 🚀 DEPLOY TO VERCEL - COMPLETE GUIDE

**Date:** October 16, 2025  
**Branch:** copilot/copilot/vscode1760541545307  
**Status:** ✅ Ready to deploy

---

## 📋 DEPLOYMENT STEPS

### **STEP 1: Merge to Main Branch**

```bash
# Switch to main branch
git checkout main

# Merge feature branch
git merge copilot/copilot/vscode1760541545307

# Push to GitHub
git push origin main
```

### **STEP 2: Vercel Auto-Deploy**

✅ **Vercel is already connected to your GitHub repo**

- When you push to `main`, Vercel will **automatically deploy**
- Wait 2-5 minutes for build to complete
- Check deployment status at: https://vercel.com/dashboard

### **STEP 3: Monitor Deployment**

1. Go to https://vercel.com/dashboard
2. Find your project: `email-automator-candidate-flow`
3. Click on latest deployment
4. Check build logs for errors

---

## ⚠️ CRITICAL - AFTER DEPLOYMENT

### **1. Run SQL Migration on Production Supabase**

This is **MANDATORY** - Without this, the AI Prompt system will not work!

```sql
-- Open Supabase Dashboard → SQL Editor
-- Copy and run: database/migrations/create-ai-prompts-config.sql
```

**Verify:**
```sql
SELECT COUNT(*) FROM ai_extraction_prompts;
-- Must return 8 rows
```

### **2. Clear Browser Cache**

When accessing production URL:
- Hard refresh: `Ctrl + Shift + R` (Windows) or `Cmd + Shift + R` (Mac)
- Or use Incognito/Private mode
- **Why?** Old JavaScript cached in browser

### **3. Test CV Import**

1. Go to production URL
2. Login → Candidates → Import
3. Toggle **AI Mode = ON**
4. Upload CV "Châu Văn Lên Ác"
5. Open Console (F12)
6. Check logs:

**✅ SUCCESS:**
```
🤖 AI Prompt-Based Extracted Data: { full_name: "Châu Văn Lên Ác", ... }
```

**❌ FAILURE (Need to run migration):**
```
🔄 Fallback AI Extracted Data: { full_name: "Trần Việt Tân Điện", ... }
```

---

## 📊 CHANGES BEING DEPLOYED

### **1. System Admin UI Cleanup**
- ❌ Removed: Debug, Security, Database, Migration tabs
- ✅ Kept: Overview, Email Config, AI Config, OCR Config

### **2. AI Prompts Management System**
- ✅ Database-driven prompts (8 default prompts)
- ✅ CRUD UI for prompt management
- ✅ Fix AI hallucination issue
- ✅ Fallback logic: AIPromptBasedExtractor → AIDocumentService → regex

### **3. Files Added/Modified**
- `database/migrations/create-ai-prompts-config.sql` - Migration SQL
- `database/migrations/insert-ai-prompts-data-only.sql` - Data insert
- `database/migrations/verify-ai-prompts.sql` - Verification queries
- `src/services/aiPromptBasedExtractor.ts` - AI extraction engine
- `src/services/aiPromptService.ts` - CRUD operations
- `src/components/AIPromptManager.tsx` - Prompt management UI
- `src/components/ImportCandidatesDialog.tsx` - Integration with AI prompts
- `src/pages/SystemAdmin.tsx` - Cleanup (4 tabs only)

---

## 🔧 TROUBLESHOOTING

### **Issue 1: Deployment Failed**

**Check Vercel build logs:**
1. Go to deployment detail page
2. Click "View Build Logs"
3. Look for errors (usually missing env vars or build errors)

**Common fixes:**
- Ensure all environment variables are set in Vercel dashboard
- Check `package.json` dependencies
- Verify `vercel.json` configuration

---

### **Issue 2: Production shows old UI (8 tabs instead of 4)**

**Cause:** Browser cache

**Fix:**
- Hard refresh: `Ctrl + Shift + R`
- Clear browser cache completely
- Use Incognito mode

---

### **Issue 3: CV Import still shows "Trần Việt Tân Điện"**

**Cause:** SQL migration not run

**Fix:**
1. Open Supabase Dashboard (production)
2. SQL Editor → New Query
3. Run `database/migrations/create-ai-prompts-config.sql`
4. Verify: `SELECT COUNT(*) FROM ai_extraction_prompts;` = 8

---

### **Issue 4: "Quản lý Prompts" button not showing**

**Possible causes:**
1. User role is not admin/senior_manager
2. RLS policy blocking access
3. Browser cache (old code)

**Fix:**
```sql
-- Check user role
SELECT * FROM user_roles WHERE user_id = auth.uid();

-- If no admin role, add it
INSERT INTO user_roles (user_id, role_code)
VALUES (auth.uid(), 'admin');
```

---

## 📝 ENVIRONMENT VARIABLES

Ensure these are set in Vercel dashboard:

```bash
VITE_SUPABASE_URL=https://gfsokdunlgahmjdarwaf.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_GEMINI_API_KEY=your_gemini_api_key_here
VITE_OCR_SPACE_API_KEY=your_ocr_space_key_here
GMAIL_USERNAME=it@kienthanhtin.com
GMAIL_APP_PASSWORD=your_app_password_here
```

---

## ✅ DEPLOYMENT CHECKLIST

Before marking as complete:

- [ ] Merged to main branch
- [ ] Vercel deployment successful (green checkmark)
- [ ] SQL migration run on production Supabase
- [ ] Verified: `SELECT COUNT(*) FROM ai_extraction_prompts;` = 8
- [ ] System Admin shows only 4 tabs (not 8)
- [ ] "Quản lý Prompts" button visible in AI Config tab
- [ ] Can open Prompt Manager and see 8 prompts
- [ ] Test CV import with AI Mode ON
- [ ] CV "Châu Văn Lên Ác" extracts correct name (not "Trần Việt Tân Điện")
- [ ] Console shows "🤖 AI Prompt-Based Extracted Data" (not fallback)

---

## 🎯 SUCCESS CRITERIA

Deployment is successful when:

1. ✅ Production URL loads without errors
2. ✅ System Admin shows 4 tabs (Overview, Email, AI, OCR)
3. ✅ Prompt Manager shows 8 editable prompts
4. ✅ CV import with AI ON extracts correct candidate name
5. ✅ No "Trần Việt Tân Điện" hallucination
6. ✅ All 10 fields populated (name, email, phone, experience, education, salary, location, objectives...)

---

## 📞 SUPPORT

If deployment fails or issues occur:

1. Check Vercel build logs
2. Check Supabase logs (Dashboard → Logs)
3. Check browser console for JavaScript errors
4. Verify SQL migration ran successfully
5. Test in Incognito mode to rule out cache issues

---

**Next Steps After Successful Deploy:**

1. Monitor error logs for 24 hours
2. Test with multiple CVs to ensure no regressions
3. Train HR team on new Prompt Manager feature
4. Update user documentation

---

**Deployment initiated:** `git push origin main`  
**Expected completion:** 2-5 minutes  
**Production URL:** Will be shown in Vercel dashboard after deploy completes
