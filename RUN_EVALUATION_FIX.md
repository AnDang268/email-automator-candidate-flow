# 🔧 Fix Evaluation System - Add Next Interview Date

## ⚠️ Issue Fixed

**Error:** `evaluator_role_check` constraint violation
**Root Cause:**
1. Profile role values didn't match constraint (hr, interviewer, manager, director)
2. Missing `next_interview_date` column

## ✅ Fixes Applied

### 1. Code Fixes (Already Applied)
- ✅ Added role mapping function in `CandidateEvaluationDialog.tsx`
- ✅ Added evaluation date input (user can select date)
- ✅ Added next interview date input (optional)
- ✅ Updated save logic to include both date fields

### 2. Database Migration (Run This!)

**You need to run ONE SQL file:**

📂 File: `add-next-interview-date.sql`

---

## 🚀 How to Run Migration

### Step 1: Open Supabase SQL Editor

Click here: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql

### Step 2: Copy & Paste SQL

1. Open file: **`add-next-interview-date.sql`** (in root folder)
2. Copy **ENTIRE** file contents
3. Paste into SQL Editor
4. Click **"RUN"** (or Ctrl+Enter)

### Step 3: Verify Success

You should see:

```
✅ MIGRATION COMPLETE!
====================================
Column exists: true
Index exists: true

🎉 next_interview_date column is ready!
```

---

## ✅ After Migration

### Test the Evaluation Form

1. **Reload app** (Ctrl+F5)
2. **Go to Dashboard**
3. **Click "Đánh giá" button** (purple, Award icon) on any candidate
4. **You should now see:**
   - ✅ "Ngày đánh giá" (Evaluation date) - defaults to today
   - ✅ "Ngày phỏng vấn tiếp theo" (Next interview date) - optional
5. **Fill form and save**
6. **No more constraint errors!**

---

## 🔍 What Changed

### CandidateEvaluationDialog.tsx

**Added:**
- Role mapping function to convert any profile role to valid evaluator_role
- Date inputs for evaluation date and next interview date
- Proper date handling in save operation

**Role Mapping:**
```typescript
admin, hr, recruiter → 'hr'
interviewer, technical_interviewer → 'interviewer'
manager, hiring_manager → 'manager'
director, ceo, cto → 'director'
```

### Database Schema

**Added column:**
```sql
next_interview_date TIMESTAMPTZ
```

**Added index:**
```sql
idx_evaluations_next_interview (for querying upcoming interviews)
```

---

## 📋 Files Changed

1. ✅ `src/components/CandidateEvaluationDialog.tsx` - Fixed role mapping, added date fields
2. ✅ `supabase/migrations/20251109000002_add_next_interview_date.sql` - Migration script
3. ✅ `add-next-interview-date.sql` - Auto-run migration (use this one!)

---

## 🐛 If You Get Errors

### "Column already exists"
✅ Perfect! Migration already ran, no need to run again.

### "Permission denied"
❌ Make sure you're logged in to Supabase with admin rights.

### Still getting constraint error?
❌ Check your profile.role value:
```sql
SELECT id, role FROM profiles WHERE id = auth.uid();
```

If role is weird (not hr/interviewer/manager/director), the mapping should still work.

---

Last Updated: 2025-11-09
Status: Ready to Run ⚡
