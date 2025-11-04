# Manual Migration Steps

## Problem
`candidate_profiles` table thiếu 22 columns cần thiết từ 33 AI prompts, dẫn đến lỗi 400 khi insert.

## Solution
Chạy migration SQL sau trong Supabase Dashboard.

## Steps

### 1. Mở Supabase SQL Editor
1. Vào https://supabase.com/dashboard
2. Chọn project của bạn
3. Click **SQL Editor** trong sidebar
4. Click **New query**

### 2. Copy & Paste SQL này

```sql
-- Add all 27 fields from 33 AI prompts to candidate_profiles table

-- Core identity fields
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS date_of_birth DATE;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS gender TEXT;

-- Location fields
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS district TEXT;

-- Social/portfolio links
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS linkedin_url TEXT;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS facebook_url TEXT;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS portfolio_url TEXT;

-- Work experience
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS years_of_experience INTEGER;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS career_objective TEXT;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS work_experience TEXT;

-- Detailed sections
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS languages TEXT;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS certifications TEXT;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS projects TEXT;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS awards TEXT;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS hobbies TEXT;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS "references" TEXT;
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS notes TEXT;

-- Raw text for AI re-extraction
ALTER TABLE public.candidate_profiles ADD COLUMN IF NOT EXISTS raw_text TEXT;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_full_name ON public.candidate_profiles(full_name);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_email ON public.candidate_profiles(email);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_phone ON public.candidate_profiles(phone);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_city ON public.candidate_profiles(city);
```

### 3. Click "Run" (Ctrl+Enter)

### 4. Verify Success
Bạn sẽ thấy message: `Success. No rows returned`

### 5. Test lại CV import
Import lại file "BẠCH TU VAN - AC.pdf" và kiểm tra 27 fields có được fill không.

---

## Alternative: Run via script (if you have DB password)

```bash
npx tsx scripts/run-migration-direct.ts
```

(Script này cần SUPABASE_SERVICE_ROLE_KEY trong .env)
