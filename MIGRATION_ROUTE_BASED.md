# Migration Guide: Route-Based Interview Routing

## 🎯 Overview

This migration adds support for **Route-based Interview Routing** where each Route contains multiple rounds for a specific department.

**Before:** Each department had individual rounds scattered across the UI
**After:** Routes group multiple rounds together, making it easier to manage different interview flows per department

## 📋 Migration File

File: `supabase/migrations/20251114000000_add_routing_templates.sql`

## 🚀 How to Apply Migration

### Option 1: Supabase Dashboard (Recommended)

1. **Open Supabase Dashboard**
   - Go to https://supabase.com/dashboard
   - Select your project

2. **Navigate to SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New query"

3. **Copy and Paste Migration**
   - Open `supabase/migrations/20251114000000_add_routing_templates.sql`
   - Copy the entire content
   - Paste into SQL Editor

4. **Run the Migration**
   - Click "Run" button
   - Wait for success message
   - Verify: You should see "Success. No rows returned"

### Option 2: Supabase CLI

```bash
# Make sure you're logged in
npx supabase login

# Link to your project
npx supabase link --project-ref YOUR_PROJECT_REF

# Apply all pending migrations
npx supabase db push
```

### Option 3: Manual SQL Blocks

If you encounter issues, run these blocks one by one:

**Block 1: Create routing_templates table**
```sql
CREATE TABLE IF NOT EXISTS routing_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  department_id INTEGER REFERENCES departments(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_route_name_per_dept UNIQUE (department_id, name)
);
```

**Block 2: Add routing_template_id column**
```sql
ALTER TABLE interview_routing_rules
  ADD COLUMN IF NOT EXISTS routing_template_id UUID REFERENCES routing_templates(id) ON DELETE CASCADE;
```

**Block 3: Create indexes**
```sql
CREATE INDEX IF NOT EXISTS idx_routing_rules_template_id
  ON interview_routing_rules(routing_template_id);

DROP INDEX IF EXISTS idx_interview_routing_rules_stage_dept_active;

CREATE UNIQUE INDEX idx_interview_routing_rules_stage_template_active
  ON interview_routing_rules(routing_template_id, stage)
  WHERE is_active = true AND routing_template_id IS NOT NULL;
```

**Block 4: Update trigger**
```sql
CREATE OR REPLACE FUNCTION set_default_display_order()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.display_order IS NULL OR NEW.display_order = 0 THEN
    IF NEW.routing_template_id IS NOT NULL THEN
      SELECT COALESCE(MAX(display_order), 0) + 1
      INTO NEW.display_order
      FROM interview_routing_rules
      WHERE routing_template_id = NEW.routing_template_id
        AND is_active = true;
    ELSE
      SELECT COALESCE(MAX(display_order), 0) + 1
      INTO NEW.display_order
      FROM interview_routing_rules
      WHERE is_active = true
        AND (department_id = NEW.department_id OR (department_id IS NULL AND NEW.department_id IS NULL))
        AND routing_template_id IS NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

**Block 5: Enable RLS**
```sql
ALTER TABLE routing_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated users to view routing templates"
  ON routing_templates FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to create routing templates"
  ON routing_templates FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update routing templates"
  ON routing_templates FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to delete routing templates"
  ON routing_templates FOR DELETE TO authenticated USING (true);
```

## ✅ Verify Migration Success

Run this query to check if the migration worked:

```sql
-- Check if routing_templates table exists
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name = 'routing_templates';

-- Check if routing_template_id column was added
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interview_routing_rules'
  AND column_name = 'routing_template_id';
```

You should see:
- ✅ `routing_templates` table exists
- ✅ `routing_template_id` column exists in `interview_routing_rules`

## 📊 New Database Schema

```
routing_templates
├── id (UUID, PK)
├── name (TEXT) - e.g., "Route tuyển dụng Kho"
├── description (TEXT, nullable)
├── department_id (INTEGER, FK → departments.id)
├── is_active (BOOLEAN)
├── created_at (TIMESTAMPTZ)
└── updated_at (TIMESTAMPTZ)

interview_routing_rules
├── id (UUID, PK)
├── routing_template_id (UUID, FK → routing_templates.id) ⭐ NEW
├── stage (TEXT)
├── stage_name (TEXT)
├── default_roles (JSONB array)
├── display_order (INTEGER)
├── ... (other existing columns)
```

## 🎨 New UI Workflow

### Before (Old UI):
1. Select department from dropdown
2. Click "Tạo vòng mới" for each round individually
3. Add interviewers (auto-saved immediately)
4. Each action saves to database instantly

### After (New UI):
1. Click "Tạo Route mới"
2. Enter route name: "Route tuyển dụng Kho"
3. Select department: "Kho"
4. Add multiple rounds:
   - Vòng 1: Sàng lọc hồ sơ
   - Vòng 2: Phỏng vấn chuyên môn
5. Add interviewers to each round
6. Click "Lưu Route" once → Saves everything

**Benefits:**
- ✅ Setup everything before saving (no premature auto-save)
- ✅ Clear grouping of rounds by Route
- ✅ Easy to see all routes for all departments at a glance
- ✅ Edit entire route at once
- ✅ Delete route and all its rounds in one action

## 🔄 Backward Compatibility

The migration maintains backward compatibility:

- Old routing rules (without `routing_template_id`) still work
- The trigger function handles both old and new data
- `department_id` is kept in `interview_routing_rules` for legacy support

## 📝 Example Usage

### Creating a Route for "Kho" Department (2 rounds):

1. **Route Info:**
   - Name: "Route tuyển dụng Kho"
   - Department: Kho
   - Description: "Quy trình tuyển dụng nhân viên kho"

2. **Round 1:**
   - Stage: `screening_kho`
   - Tên: "Sàng lọc hồ sơ"
   - Người PV: Nguyễn Văn A (#1), Trần Thị B (#2)

3. **Round 2:**
   - Stage: `interview_kho`
   - Tên: "Phỏng vấn chuyên môn"
   - Người PV: Lê Văn C (#1)

### Creating a Route for "Kế toán" Department (3 rounds):

1. **Route Info:**
   - Name: "Route tuyển dụng Kế toán"
   - Department: Kế toán

2. **Round 1:** Sàng lọc hồ sơ
3. **Round 2:** Test Excel
4. **Round 3:** Phỏng vấn Giám đốc

## ⚠️ Important Notes

1. **Run Previous Migrations First**
   - Make sure `20251113000000_make_interview_rounds_dynamic.sql` was applied
   - Make sure `20251113100000_add_department_routing.sql` was applied
   - This migration builds on top of those

2. **Data Migration**
   - Existing routing rules will remain in database
   - They will NOT appear in the new UI (because they don't have `routing_template_id`)
   - You may need to recreate them as Routes

3. **Clear Browser Cache**
   - After migration, clear browser cache
   - Or do a hard refresh (Ctrl+Shift+R / Cmd+Shift+R)

## 🐛 Troubleshooting

### Error: "relation routing_templates does not exist"
**Solution:** Run Block 1 from Option 3 above

### Error: "column routing_template_id does not exist"
**Solution:** Run Block 2 from Option 3 above

### Error: "duplicate key value violates unique constraint"
**Solution:** You may have duplicate route names for the same department. Check:
```sql
SELECT department_id, name, COUNT(*)
FROM routing_templates
GROUP BY department_id, name
HAVING COUNT(*) > 1;
```

## 📧 Support

If you encounter any issues, please check:
1. Supabase dashboard logs
2. Browser console for errors
3. Network tab for failed requests

---

**Migration Version:** 20251114000000
**Date:** 2025-11-14
**Author:** Claude AI
