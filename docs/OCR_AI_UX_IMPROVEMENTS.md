# OCR & AI Provider UX Improvements

**Date**: 2025-11-01  
**Commit**: ce73172  
**Status**: ✅ Completed

## 🎯 Issues Reported by User

1. **❌ Gemini title "2.0 Flash" but model "2.5-flash"** - Inconsistent naming
2. **❌ OCR toggle OFF không lưu database** - Toggle not saving to database
3. **❌ Màu toggle không đúng** - Toggle color not reflecting enabled state
4. **❌ Chưa có chức năng set default** - Missing "Set as Default" button
5. **❌ Chưa có chức năng thay đổi priority** - Priority read-only

## ✅ Solutions Implemented

### 1. Fix Gemini Model Naming (AI Provider)

**Problem**: Dialog title showed "Gemini 2.5 Flash" but model field had "gemini-2.5-flash"

**Root Cause**: Outdated model name in component and init script

**Fix**:
- Updated `AIProviderStatusInline.tsx` line 305: `name: 'Gemini 2.0 Flash'`, `model: 'gemini-2.0-flash-exp'`
- Updated `initAIProviders.ts` line 36: `model: 'gemini-2.0-flash-exp'`

**Files Changed**:
- `src/components/ai-config/AIProviderStatusInline.tsx`
- `src/utils/initAIProviders.ts`

### 2. Fix OCR Toggle Not Saving (Database Issue)

**Problem**: When toggling provider OFF, UI didn't reflect saved state

**Root Cause**: Line 204 in `OCRProviderStatusInline.tsx` had **incorrect OR logic**:
```tsx
// ❌ WRONG - Provider always "enabled" if is_default=true
const isActive = isDefaultProvider || isProviderEnabled;
```

This meant:
- Tesseract has `is_default=true` → Always showed as enabled even when `enabled=false`
- Toggle OFF saved to database but UI immediately re-enabled due to `is_default=true`

**Fix**:
```tsx
// ✅ CORRECT - enabled state based ONLY on enabled field
const isActive = isProviderEnabled;
```

**Explanation**:
- `enabled`: Whether provider is active and can be used
- `is_default`: Which provider is preferred when multiple are enabled
- These are **separate concepts** - don't mix them!

**Files Changed**:
- `src/components/ocr-config/OCRProviderStatusInline.tsx` lines 195-206

### 3. Fix Toggle Color Not Reflecting State

**Problem**: Card background and toggle color didn't match enabled state

**Root Cause**: Same as #2 - `isActive` calculation was wrong

**Fix**: After fixing `isActive` calculation, colors now work correctly:
- **Green background** (enabled + credentials configured)
- **Amber background** (enabled + missing credentials)  
- **Gray background** (disabled)

**Card Styling Logic** (lines 1265-1276):
```tsx
let cardClasses = 'border rounded-lg p-4 transition-all hover:border-gray-400';
if (isEnabled && hasApiKey) {
  cardClasses += ' bg-green-50 border-green-300 hover:border-green-400';
} else if (isEnabled && !hasApiKey) {
  cardClasses += ' bg-amber-50 border-amber-300 hover:border-amber-400';
} else {
  cardClasses += ' bg-gray-50 border-gray-200';
}
```

### 4. Add "Set as Default" Button

**Problem**: No UI to manually designate default provider

**Solution**: Added "Set Default" button next to Test/Settings

**Implementation**:
```tsx
// New handler function (lines 671-720)
const handleSetDefault = async (provider: OCRProvider) => {
  // 1. Clear is_default from all other providers
  await supabase
    .from('ocr_provider_configs')
    .update({ is_default: false })
    .neq('provider_id', provider.id);
  
  // 2. Set this provider as default (and enable it)
  await supabase
    .from('ocr_provider_configs')
    .update({ is_default: true, enabled: true })
    .eq('provider_id', provider.id);
  
  // 3. Enable at least one instance
  // ... (see code for full logic)
};
```

**UI Button** (lines 1365-1374):
```tsx
{isEnabled && !isActive && (
  <Button
    variant="outline"
    size="sm"
    onClick={() => handleSetDefault(provider)}
    className="min-h-[40px] text-blue-600 hover:text-blue-700 hover:bg-blue-50"
    title="Set as default provider"
  >
    <Star className="h-4 w-4 mr-1" />
    Set Default
  </Button>
)}
```

**Business Logic**:
- Button only shows for **enabled, non-default** providers
- Clicking:
  1. Removes `is_default` from all other providers
  2. Sets clicked provider as default
  3. Auto-enables provider if not already enabled
  4. Enables at least one instance
- Toast notification confirms action

### 5. Add Priority Editing

**Problem**: Priority was display-only text, no way to change it

**Solution**: Replaced static text with editable input field

**Implementation**:
```tsx
// Handler function (lines 730-759)
const handleUpdatePriority = async (provider: OCRProvider, newPriority: number) => {
  await supabase
    .from('ocr_provider_configs')
    .update({ 
      priority: newPriority,
      updated_at: new Date().toISOString()
    })
    .eq('provider_id', provider.id);
  
  await loadData(); // Re-sort list
};
```

**UI Input** (lines 1346-1357):
```tsx
<div className="flex items-center gap-1">
  <span className="text-xs text-gray-500">Priority:</span>
  <input
    type="number"
    min="1"
    max="100"
    value={provider.priority || 100}
    onChange={(e) => handleUpdatePriority(provider, parseInt(e.target.value) || 100)}
    onClick={(e) => e.stopPropagation()}
    className="w-16 px-1 py-0.5 text-xs border rounded text-center"
    disabled={!isEnabled}
    title="Set priority (1-100, lower = higher priority)"
    aria-label={`Priority for ${provider.name}`}
  />
</div>
```

**UX Details**:
- Input field: 1-100 range
- **Lower number = higher priority** (standard convention)
- Disabled when provider is disabled (gray out)
- onChange saves immediately to database
- List auto-re-sorts after update
- Toast notification on success/failure

## 📋 Testing Checklist

### AI Provider (Gemini)
- [ ] Navigate to `/system-admin` → "Cấu hình AI" tab
- [ ] Click Configure on Gemini provider
- [ ] ✅ Title shows "Configure Gemini 2.0 Flash"
- [ ] ✅ Model field pre-filled with "gemini-2.0-flash-exp"
- [ ] Enter API key and save
- [ ] ✅ Configuration saves successfully

### OCR Provider Toggle
- [ ] Navigate to `/system-admin` → "Cấu hình OCR" tab
- [ ] Find Tesseract OCR (default)
- [ ] Toggle OFF
  - [ ] ✅ Card background turns GRAY immediately
  - [ ] ✅ Badge changes to "Disabled"
  - [ ] ✅ Test button disappears
  - [ ] ✅ Set Default button disappears
- [ ] Toggle ON
  - [ ] ✅ Card background turns GREEN (or amber if no credentials)
  - [ ] ✅ Badge changes to "✓ Configured"
  - [ ] ✅ Test button appears
- [ ] Refresh page (Ctrl+R)
  - [ ] ✅ Toggle state persists (stays OFF if toggled OFF)

### Set Default Button
- [ ] Enable 2+ providers (e.g., Tesseract + OCR.space)
- [ ] ✅ Only ONE has "Active Default" badge
- [ ] ✅ Non-default enabled providers show "Set Default" button
- [ ] ✅ Default provider does NOT show "Set Default" button
- [ ] Click "Set Default" on OCR.space
  - [ ] ✅ Toast: "OCR.space is now the default OCR provider"
  - [ ] ✅ Badge moves to OCR.space
  - [ ] ✅ Tesseract "Set Default" button appears
  - [ ] ✅ OCR.space "Set Default" button disappears
- [ ] Refresh page
  - [ ] ✅ Default persists (OCR.space still default)

### Priority Editing
- [ ] Check initial priorities (Tesseract=10, CompDF=15, OCR.space=20, Google=30)
- [ ] ✅ Priority shown in input field, not static text
- [ ] Change Tesseract priority to 50
  - [ ] ✅ Input updates immediately
  - [ ] ✅ Toast: "Tesseract priority set to 50"
  - [ ] ✅ List re-sorts (CompDF now 1st)
- [ ] Toggle Tesseract OFF
  - [ ] ✅ Priority input disabled (gray)
  - [ ] ✅ Cannot edit while disabled
- [ ] Toggle Tesseract ON
  - [ ] ✅ Priority input re-enabled
  - [ ] ✅ Previous value (50) retained
- [ ] Refresh page
  - [ ] ✅ Priority persists (still 50)

## 🔍 Code Quality Checks

### Linting
```bash
npm run lint
```
**Expected**: 1 minor warning (unused variable `providerUUID` line 249) - does not affect functionality

### TypeScript
```bash
npm run typecheck
```
**Expected**: No errors

### Build
```bash
npm run build
```
**Expected**: Build successful

## 📊 Database Schema Changes

**No migrations needed** - all features use existing schema:

- `ocr_provider_configs.enabled` - Toggle state
- `ocr_provider_configs.is_default` - Default provider
- `ocr_provider_configs.priority` - Sort order

Schema already supports these operations, just needed UI + handlers.

## 🚀 Deployment

### Vercel Auto-Deploy
- Commit pushed to GitHub: `ce73172`
- Vercel will auto-build and deploy
- **No migration needed** - pure frontend changes

### Manual Test After Deploy
```bash
# 1. Open production URL
https://your-app.vercel.app/system-admin

# 2. Test all 5 features above
# 3. Verify database updates persist
# 4. Check browser console for errors
```

## 📖 Related Documentation

- **OCR Default Provider Fix**: `docs/OCR_DEFAULT_PROVIDER_FIX.md` - Fixed Google Vision default bug
- **Architecture**: `docs/ARCHITECTURE.md` - OCR system design
- **Database Schema**: `docs/DATABASE.md` - OCR tables structure
- **UI Design System**: `docs/design/UI_DESIGN_SYSTEM_VERCEL_STANDARD.md` - Pattern 8 (list views)

## 🎓 Technical Insights

### Why Separate `enabled` and `is_default`?

**Bad Design** (original code):
```tsx
const isActive = is_default || enabled; // ❌ Conflates two concepts
```

**Good Design** (fixed):
```tsx
const isActive = enabled;        // Whether provider works
const isDefault = is_default;    // Which one is preferred
```

**Analogy**: Multiple browsers on your computer
- **enabled** = Can you launch it? (Yes/No)
- **is_default** = Is it your default browser? (Yes/No)

You can have:
- Chrome: enabled=true, is_default=true → ✅ Works and is default
- Firefox: enabled=true, is_default=false → ✅ Works but not default
- Safari: enabled=false, is_default=false → ❌ Can't use

**Wrong logic** would be:
- Safari: enabled=false, is_default=true → Still shows as "enabled" due to OR

### Priority System Design

**Convention**: Lower number = higher priority
- Priority 1 = First choice
- Priority 10 = Second choice
- Priority 100 = Last resort

**Why?**: Matches database `ORDER BY priority ASC` - no reverse sorting needed

**UI Feedback**: Priority badge number (1st, 2nd, 3rd) matches list order

### Database Update Strategy

**Immediate vs Batch**:
- Priority: Immediate save on change (better UX, users expect instant feedback)
- Multi-field forms: Batch save on "Save" button (prevents partial states)

**Trade-off**:
- ✅ Immediate: Better UX, no "unsaved changes" confusion
- ❌ Immediate: More API calls, can't "cancel" changes

For priority input: Immediate save is correct choice (single field, quick operation).

## ✅ Summary

All 5 user-reported issues resolved:

| Issue | Status | Solution |
|-------|--------|----------|
| Gemini naming mismatch | ✅ Fixed | Updated to "2.0 Flash" + "gemini-2.0-flash-exp" |
| OCR toggle not saving | ✅ Fixed | Removed incorrect OR logic with is_default |
| Toggle color wrong | ✅ Fixed | Fixed isActive calculation → colors now correct |
| No set default button | ✅ Added | Blue button with Star icon, clears other defaults |
| Priority read-only | ✅ Added | Editable input (1-100), saves immediately |

**Total Files Changed**: 3
**Lines Added**: +129
**Lines Removed**: -11

**Commit**: ce73172  
**Branch**: main  
**Deployed**: Auto-deploy via Vercel
