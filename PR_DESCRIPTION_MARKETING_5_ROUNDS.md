# PR: Fix Marketing interview flow - 5 rounds instead of 4

## Summary

Fixes issue where Marketing position candidates were showing only 4 interview rounds instead of the expected 5 rounds in the candidate evaluation form.

## Root Cause Analysis

The issue had two layers:

### Layer 1: Missing Marketing Template (Initial Issue)
- Migration to create Marketing routing template existed but wasn't applied to database
- System fell back to hardcoded default 4-round template

### Layer 2: Department Lookup Bug (Core Issue) 🐛
- **Critical bug discovered**: `applications` table stores department as **ID** (e.g., "4")
- Routing service only searched by **name**: `WHERE name ILIKE '4'`
- This lookup always failed → System fell back to default 4 rounds
- Affected **ALL departments**, not just Marketing

### Evidence
```sql
-- All applications use department ID, not name
SELECT department, COUNT(*) FROM applications GROUP BY department;
-- Result: "2", "3", "4" (all numeric IDs)

-- Marketing department
SELECT * FROM departments WHERE id = 4;
-- Result: Marketing Department (MARKETING)
```

## Solution

### 1. Migration for Marketing Template ✅
Created `20251114130000_ensure_marketing_routing_template.sql`:
- Creates/updates Marketing routing template with exactly 5 rounds
- Ensures data integrity if template already exists

### 2. Fixed Routing Service (Core Fix) ✅
Updated `routingTemplateService.ts`:
```typescript
// Auto-detect if department value is ID or name
const isNumericId = /^\d+$/.test(app.department);

if (isNumericId) {
  // Search by ID: .eq('id', parseInt(app.department))
} else {
  // Search by name: .ilike('name', app.department)
}
```

**Impact**: Now works for **all departments** regardless of storage format

### 3. Debug Tools & Documentation ✅
- `DebugMarketingTemplate.tsx` - Visual component to verify configuration
- `check-database-now.sql` - SQL queries to check database state
- Comprehensive guides: `FIX_MARKETING_5_ROUNDS.md`, `HOW_TO_CHECK_MARKETING_TEMPLATE.md`

## Marketing Interview Flow (5 Rounds)

1. **Sàng lọc CV** (CV Screening)
2. **Phỏng vấn qua điện thoại** (Phone Interview)
3. **Phỏng vấn chuyên môn Marketing** (Technical Marketing Interview)
4. **Phỏng vấn với Giám đốc Marketing** (Marketing Director Interview)
5. **Quyết định tuyển dụng** (Final Decision)

## Database Verification

```sql
-- Verified Marketing template exists with 5 rounds
SELECT d.name, rt.name, COUNT(irr.id) as rounds
FROM departments d
JOIN routing_templates rt ON rt.department_id = d.id
LEFT JOIN interview_routing_rules irr ON irr.routing_template_id = rt.id
WHERE d.id = 4
GROUP BY d.name, rt.name;

-- Result:
-- Marketing Department | Route tuyển dụng Marketing | 5 ✅
```

## Test Plan

- [x] Verify Marketing template exists in database with 5 rounds
- [x] Verify routing service detects numeric department ID
- [x] Code handles both ID and name lookups
- [ ] **Manual test**: Open evaluation form for "Dương Lê Yến Ngọc" (Marketing candidate)
- [ ] **Verify**: Form should display 5 rounds (not 4)
- [ ] **Check console**: Should see logs confirming department ID=4 lookup succeeded
- [ ] Test evaluation forms for HR and Sales departments (should work with default 4 rounds)

## Console Logs (Expected)

When opening Marketing candidate evaluation form:
```
[RoutingTemplateService] 📂 Looking for department-based routing...
[RoutingTemplateService] 🔢 Department value is numeric, searching by ID...
[RoutingTemplateService] ✅ Found department: "Marketing Department" (ID: 4)
[RoutingTemplateService] ✅ Using only template for department: Route tuyển dụng Marketing
[RoutingTemplateService] ✅ Loaded 5 stages from template: Route tuyển dụng Marketing
```

## Files Changed

### Core Fix
- `src/services/routingTemplateService.ts` - Handle department lookup by both ID and name

### Migrations
- `supabase/migrations/20251114130000_ensure_marketing_routing_template.sql` - Ensure Marketing template with 5 rounds

### Debug & Documentation
- `src/components/DebugMarketingTemplate.tsx` - Visual debug component
- `scripts/check-database-now.sql` - Database verification queries
- `scripts/apply-marketing-fix.sql` - Manual fix script
- `scripts/check-marketing-routing.ts` - Routing config checker
- `FIX_MARKETING_5_ROUNDS.md` - Quick fix guide
- `HOW_TO_CHECK_MARKETING_TEMPLATE.md` - Comprehensive troubleshooting guide

## Breaking Changes

None. Changes are backward compatible:
- ✅ Still works if department is stored as name (text)
- ✅ Now also works if department is stored as ID (number)
- ✅ Existing templates remain functional

## Additional Notes

### Other Departments Status
Current database state:
- **Marketing (ID=4)**: ✅ Has routing template with 5 rounds
- **HR (ID=2)**: ⚠️ No template (uses default 4 rounds)
- **Sales (ID=3)**: ⚠️ No template (uses default 4 rounds)

HR and Sales can create custom templates via UI if needed.

## Related Issues

Resolves the issue where Marketing interview flow was not loading the correct number of rounds.

## Migration Instructions

Migration will run automatically on deploy. To apply manually:
```bash
npx supabase db push
```

Or run SQL directly in Supabase Dashboard (see FIX_MARKETING_5_ROUNDS.md for details).
