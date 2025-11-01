# OCR Default Provider Fix - Google Vision Issue

**Date**: 2025-11-01  
**Migration**: `20251101130000_fix_ocr_default_provider.sql`  
**Commit**: 247317b

## 🐛 Problem

User reported seeing "**Active Default**" badge on **Google Vision API** in OCR configuration UI, when it should only appear on **Tesseract.js**.

![Screenshot showing Google Vision with Active Default badge](../path/to/screenshot.png)

## 🔍 Root Cause Analysis

### Migration History Trail

1. **20251028000000_create_ocr_provider_config_system.sql** (Oct 28)
   - Created new dedicated OCR tables: `ocr_provider_configs` + `ocr_instance_configs`
   - Inserted 4 default providers with correct `is_default` values:
     ```sql
     tesseract     → is_default = true  ✅
     compdf        → is_default = false ✅
     ocr_space     → is_default = false ✅
     google_vision → is_default = false ✅
     ```

2. **20251028000002_migrate_ocr_from_app_config.sql** (Oct 28)
   - **This is where the bug was introduced!**
   - Migration function `migrate_ocr_from_app_config()` reads legacy OCR config from `app_config` table
   - Line 134 blindly copies `is_default` from old JSON data:
     ```sql
     UPDATE ocr_provider_configs SET
         enabled = (provider->>'enabled')::boolean,
         is_default = (provider->>'is_default')::boolean,  -- ⚠️ WRONG VALUE
         ...
     WHERE id = existing_google_vision_id;
     ```
   - **Problem**: Old `app_config` data had incorrect `is_default: true` for Google Vision
   - Migration overwrote correct values from step 1

### Why Old Data Was Wrong

The legacy `app_config.ocr.providers` JSON likely had:
```json
{
  "providers": [
    {"id": "tesseract", "is_default": true},
    {"id": "google_vision", "is_default": true},  // ❌ WRONG
    {"id": "ocr_space", "is_default": false},
    {"id": "compdf", "is_default": false}
  ]
}
```

This happened because:
- User may have manually set Google Vision as default in old UI
- OR old code allowed multiple defaults
- OR data corruption during testing

### UI Code Displaying the Badge

File: `src/components/ocr-config/OCRProviderStatusInline.tsx`

**Line 1162** reads `isDefault` flag:
```tsx
const isActive = provider.isDefault;
const isProtected = isActive; // Cannot delete active provider
```

**Lines 1227-1231** render the badge:
```tsx
{isActive && (
  <Badge variant="default" className="text-xs bg-orange-600 text-white border-orange-600">
    Active Default
  </Badge>
)}
```

The badge correctly reflects database state — the problem was **database had wrong value**.

## ✅ Solution

Created migration **20251101130000_fix_ocr_default_provider.sql** that:

### Step 1: Reset All Non-Tesseract Providers
```sql
UPDATE public.ocr_provider_configs
SET 
    is_default = false,
    updated_at = now()
WHERE is_default = true AND provider_id != 'tesseract';
```

### Step 2: Confirm Tesseract as Only Default
```sql
UPDATE public.ocr_provider_configs
SET 
    is_default = true,
    enabled = true,
    updated_at = now()
WHERE provider_id = 'tesseract';
```

### Expected Final State
```
provider_id   | provider_name | enabled | is_default | priority
--------------+---------------+---------+------------+---------
tesseract     | Tesseract.js  | true    | true       | 10
compdf        | CompDF        | false   | false      | 15
ocr_space     | OCR.space     | false   | false      | 20
google_vision | Google Vision | false   | false      | 30
```

## 📋 Deployment Checklist

### For Supabase (Production Database)

1. **Run migration in SQL Editor**:
   ```sql
   -- Copy content from:
   supabase/migrations/20251101130000_fix_ocr_default_provider.sql
   ```

2. **Verify results**:
   ```sql
   SELECT 
       provider_id,
       provider_name,
       enabled,
       is_default,
       priority
   FROM public.ocr_provider_configs
   ORDER BY priority ASC;
   ```

   Expected output:
   - ✅ Only Tesseract has `is_default = true`
   - ✅ Google Vision has `is_default = false`

3. **Clear browser cache** (Ctrl+Shift+R)

4. **Verify UI**:
   - Navigate to `/system-admin` → "Cấu hình OCR" tab
   - ✅ Tesseract should show "Active Default" badge
   - ✅ Google Vision should NOT show any default badge

### For Vercel (Auto-Deploy)

- Migration auto-applied on next Vercel deployment
- No manual action needed

## 🔒 Prevention - Design Rules

### Why Only Tesseract Should Be Default

| Provider | Type | API Key Required | Cost | Offline | Reason NOT Default |
|----------|------|------------------|------|---------|-------------------|
| **Tesseract.js** | Client-side | ❌ No | Free | ✅ Yes | **✅ PERFECT DEFAULT** |
| CompDF | Cloud API | ✅ Yes | Paid | ❌ No | Requires paid subscription |
| OCR.space | Cloud API | ✅ Yes | Freemium | ❌ No | API limits on free tier |
| Google Vision | Cloud API | ✅ Yes | Paid | ❌ No | Requires Google Cloud billing |

**Business Logic**:
- **Default = No setup required** → Only Tesseract qualifies
- Cloud providers require user configuration (API keys, billing)
- Users can manually enable other providers after setup

### Database Constraints

**Currently Missing** (should add in future migration):
```sql
-- Option 1: Unique constraint (only 1 default allowed)
ALTER TABLE ocr_provider_configs
ADD CONSTRAINT ocr_only_one_default 
CHECK (
    (SELECT COUNT(*) FROM ocr_provider_configs WHERE is_default = true) <= 1
);

-- Option 2: Partial unique index (PostgreSQL)
CREATE UNIQUE INDEX ocr_single_default_idx 
ON ocr_provider_configs (is_default) 
WHERE is_default = true;
```

**Trade-offs**:
- ✅ Prevents multiple defaults at database level
- ❌ Makes migrations more complex (must update old default before setting new one)
- Current approach: Let UI enforce "only one default" logic

### Code Review Checklist

When reviewing migrations that modify `ocr_provider_configs` or `app_config.ocr.*`:

- [ ] ✅ Check if `is_default` is being set correctly
- [ ] ✅ Verify only one provider has `is_default = true`
- [ ] ✅ Ensure Tesseract is the default unless explicitly changed
- [ ] ✅ Migration is idempotent (can run multiple times safely)
- [ ] ✅ Include verification query in migration comments

## 📖 Related Documentation

- **Architecture**: `docs/ARCHITECTURE.md` - OCR provider system design
- **Database Schema**: `docs/DATABASE.md` - OCR tables structure
- **Migration 20251028000000**: OCR table creation
- **Migration 20251028000002**: Legacy migration (source of bug)
- **UI Component**: `src/components/ocr-config/OCRProviderStatusInline.tsx`

## 🎓 Lessons Learned

### For AI Code Agents

1. **Always validate migrated data**
   - Don't blindly copy values from legacy systems
   - Add validation checks in migration functions
   - Log warnings for unexpected values

2. **Migrations should enforce business rules**
   ```sql
   -- BAD (current code)
   is_default = (provider->>'is_default')::boolean
   
   -- GOOD (should do)
   is_default = CASE 
       WHEN (provider->>'id') = 'tesseract' THEN true
       ELSE false
   END
   ```

3. **Test migrations on sample data**
   - Create test dataset with various edge cases
   - Run migration on copy of production data
   - Verify output matches expectations

### For Developers

1. **Check migration history before assuming current state**
   - Database state may differ from initial migration due to later migrations
   - Always query current state before debugging

2. **UI should reflect database, not enforce business rules**
   - The "Active Default" badge was correct — it showed database truth
   - Fix was in database, not UI code

3. **Document why defaults are chosen**
   - Makes it clear when future migrations violate design intent
   - Helps catch bugs during code review

## ✅ Verification

After deploying this fix:

```bash
# 1. Check migration applied
cd supabase/migrations
ls -lh | grep 20251101130000

# 2. Verify in Supabase SQL Editor
SELECT provider_id, is_default FROM ocr_provider_configs;

# 3. Test UI
# Navigate to http://localhost:8081/system-admin
# Click "Cấu hình OCR" tab
# Verify only Tesseract shows "Active Default" badge

# 4. Test OCR functionality
# Upload a PDF CV with OCR mode
# Should use Tesseract by default
# Can switch to Google Vision after configuring API key
```

## 🚀 Future Improvements

1. **Add database constraint** preventing multiple defaults
2. **Add migration test suite** to catch data validation issues
3. **Add UI warning** when user tries to set non-free provider as default
4. **Audit log** for `is_default` changes (track who/when/why)

---

**Status**: ✅ Fixed in commit 247317b  
**Migration**: Ready to deploy to production  
**Impact**: UI will correctly show Tesseract as only default provider
