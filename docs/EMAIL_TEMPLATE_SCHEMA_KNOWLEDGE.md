# 📧 Email Templates Database Schema Knowledge

## 🗄️ Actual Table Structure

### `email_templates` Table Schema (Verified)
```sql
email_templates (
  id UUID,                    -- Primary key
  template_code TEXT,         -- Unique identifier for template
  template_name TEXT,         -- Display name (NOT 'name'!)
  subject_template TEXT,      -- Email subject with variables
  body_template TEXT,         -- Email body content with variables
  variables TEXT,             -- JSON array of variable names
  is_active BOOLEAN,          -- Whether template is active
  created_at TIMESTAMPTZ,     -- Creation timestamp
  updated_at TIMESTAMPTZ,     -- Last update timestamp
  security_level TEXT,        -- Security classification
  is_validated BOOLEAN,       -- Validation status
  approved_by UUID,           -- Who approved the template
  content_hash TEXT           -- Content integrity hash
)
```

## ❌ Common Schema Mistakes to AVOID

### 1. Field Name Errors
- ❌ **Wrong:** `name` field → Use `template_name`
- ❌ **Wrong:** `category` field → Does NOT exist in table
- ❌ **Wrong:** `created_by` field → Does NOT exist in table

### 2. Correct INSERT Statement
```sql
INSERT INTO email_templates (
  template_code,
  template_name,          -- NOT 'name'!
  subject_template,
  body_template,
  variables,             -- JSON string format
  is_active,
  created_at,
  updated_at
) VALUES (
  'TEMPLATE_CODE_HERE',
  'Display Name Here',
  'Subject with {{variables}}',
  'Body content with {{variables}}',
  '["var1", "var2", "var3"]',  -- JSON string
  true,
  NOW(),
  NOW()
);
```

## 🎯 Template Standards (Company Specific)

### Template Body Format
```
HEADER TITLE
════════════════════════════════════════════════════════════════════════════════
CÔNG TY TNHH KIÊN THÀNH TÍN

Content body with proper formatting...

Trân trọng,

{{hrManagerName}}, {{hrManagerTitle}}
Bộ phận Hành chính – Nhân sự
{{companyName}}

════════════════════════════════════════════════════════════════════════════════
Email: {{companyEmail}} | Điện thoại: {{companyPhone}} | Website: {{companyWebsite}}
```

### Standard Variables
```json
[
  "candidateName",
  "candidateTitle",
  "position",
  "hrManagerName",
  "hrManagerTitle",
  "companyName",
  "companyEmail",
  "companyPhone",
  "companyWebsite"
]
```

## 🔧 Frontend Loading Considerations

### BulkEmailDialog Query Fix
```typescript
// CORRECT: Query both fields for backward compatibility
const { data, error } = await supabase
  .from("email_templates")
  .select("template_code, name, template_name, subject_template, body_template, is_active")
  .eq("is_active", true)
  .order("template_name");  // Use template_name for ordering

// DISPLAY: Handle both field types
{templates.map((template) => (
  <SelectItem key={template.template_code} value={template.template_code}>
    {template.name || template.template_name}  {/* Fallback logic */}
  </SelectItem>
))}
```

## 📝 Migration Best Practices

### 1. Always Verify Schema First
```sql
-- Check existing table structure
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'email_templates';
```

### 2. Use ON CONFLICT for Safety
```sql
) ON CONFLICT (template_code) DO UPDATE SET
  template_name = EXCLUDED.template_name,
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  variables = EXCLUDED.variables,
  updated_at = NOW();
```

### 3. Test with Minimal Data First
```sql
-- Test with simple template first
INSERT INTO email_templates (template_code, template_name, subject_template, body_template, variables, is_active)
VALUES ('TEST_TEMPLATE', 'Test', 'Test Subject', 'Test Body', '[]', true);
```

## 🚨 Lessons Learned

1. **Never assume field names** - Always check actual schema
2. **Existing data is source of truth** - Use JSON exports to verify structure
3. **Test migrations in isolation** - Don't batch multiple changes
4. **Handle backward compatibility** - Support both old and new field names in frontend

## ⚡ Quick Reference Commands

```bash
# Export current template data
supabase db dump --data-only --table=email_templates > templates.sql

# Test connection and basic query
psql "connection_string" -c "SELECT count(*) FROM email_templates;"

# Verify specific template exists
SELECT template_code, template_name FROM email_templates WHERE template_code = 'TEMPLATE_NAME';
```

## 🚀 Working Migration Example

### Final Working Migration (20250918000000_add_new_candidate_email_templates.sql)
```sql
-- Template cảm ơn sau phỏng vấn (từ chối lịch sự)
INSERT INTO email_templates (
  template_code,
  template_name,               -- CORRECT field name
  subject_template,
  body_template,
  variables,                   -- JSON string format
  is_active,
  created_at,
  updated_at
) VALUES (
  'TEMPLATE_THANKS_AFTER_INTERVIEW',
  'Cảm ơn sau phỏng vấn - Từ chối lịch sự',
  'Cảm ơn {{candidateTitle}} {{candidateName}} - Kết quả trao đổi tại {{companyName}}',
  'THÔNG BÁO KẾT QUẢ PHỎNG VẤN\r\n════════════════════════════════════════════════════════════════════════════════\r\n...',
  '["candidateName", "candidateTitle", "position", "hrManagerName", "hrManagerTitle", "companyName", "companyEmail", "companyPhone", "companyWebsite"]',
  true,
  NOW(),
  NOW()
) ON CONFLICT (template_code) DO UPDATE SET
  template_name = EXCLUDED.template_name,
  subject_template = EXCLUDED.subject_template,
  body_template = EXCLUDED.body_template,
  variables = EXCLUDED.variables,
  updated_at = NOW();
```

## 🔥 Critical Frontend Fix

### BulkEmailDialog Query (FINAL WORKING VERSION)
```typescript
// WORKING QUERY - Only select existing fields
const { data, error } = await supabase
  .from("email_templates")
  .select("template_code, template_name, subject_template, body_template, is_active")
  .eq("is_active", true)
  .order("template_name");

// WORKING INTERFACE
interface EmailTemplate {
  template_code: string;
  template_name: string;    // No optional fields
  subject_template: string;
  body_template: string;
  is_active: boolean;
}

// WORKING DISPLAY
{templates.map((template) => (
  <SelectItem key={template.template_code} value={template.template_code}>
    {template.template_name}    // Direct access, no fallback needed
  </SelectItem>
))}
```

## 📚 Key Commits Reference
- **a197207**: CRITICAL FIX - Remove non-existent 'name' field from query
- **a8e455b**: HOTFIX - Quick SQL script for manual template insertion
- **2f807d7**: DOCS - Email template schema knowledge
- **55fbd11**: FIX - Remove non-existent columns category and created_by

---
**Last Updated:** 2025-09-18
**Status:** ✅ Verified and Working - Templates loading successfully