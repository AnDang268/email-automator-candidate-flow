# 🧹 MIGRATION CLEANUP PLAN

**Tổng số migrations hiện tại:** 115 files
**Ngày review:** 2025-11-01

---

## 📋 PHÂN LOẠI MIGRATIONS

### 1. MIGRATIONS CẦN GIỮ (Essential)

Những migrations tạo schema chính hiện tại:

```
✅ 20250130000000_initial_schema.sql - Initial database schema
✅ Migrations tạo core tables:
   - app_config
   - candidates
   - email_templates
   - ai_mapping_config
   - ocr_provider_configs
   - ocr_instance_configs
   - ai_providers_config (view/table)

✅ Latest RLS policies cho các bảng chính
✅ Latest indexes và constraints
```

### 2. MIGRATIONS CÓ THỂ XÓA (Deprecated/Redundant)

#### A. Migrations cũ đã được supersede bởi migrations mới:

```
🗑️ Old webhook fixes (đã có version mới hơn):
   - 20250131050000_*.sql → 20250201000000_complete_webhook_operations_fix.sql
   - Multiple fix_webhook_*.sql files

🗑️ Old RLS policy fixes (đã có policy mới hơn):
   - Nhiều files fix_rls_*.sql
   - fix_*_policy.sql

🗑️ Old AI provider migrations (đã có 20251101000000_simplify_ai_providers_config.sql):
   - 20250114000000_insert_ocr_providers_appconfig.sql
   - 20251023000000_init_ai_providers_config.sql
   - 20251024000000_update_ai_providers_list.sql
   - 20251024020000_fix_ai_providers_list_full_data.sql
```

#### B. Migration fixes cho bugs đã fix:

```
🗑️ Multiple fix_* files cho cùng một table/feature:
   - Giữ lại file fix cuối cùng
   - Xóa các intermediate fixes
```

#### C. Experimental/test migrations:

```
🗑️ Files có UUID trong tên:
   - 20250803035638_d680d063-59f6-4991-89ce-7f688ebf57ba.sql
```

### 3. STRATEGY

#### **Option 1: Archive (Recommended)**

Chuyển migrations cũ vào folder `archive/` thay vì xóa:

```
supabase/
├── migrations/
│   ├── 20250130000000_initial_schema.sql
│   ├── 20251101000000_current_schema.sql (consolidate all)
│   └── README.md
└── migrations-archive/
    ├── 2025-01/
    ├── 2025-02/
    └── deprecated/
```

**Ưu điểm:**
- Giữ history để reference
- Có thể rollback nếu cần
- Dễ audit

#### **Option 2: Consolidate**

Tạo 1 migration mới chứa toàn bộ schema hiện tại:

```sql
-- 20251101000000_consolidated_schema.sql
-- This migration represents the current database schema
-- Supersedes all previous migrations

-- 1. Create tables
CREATE TABLE IF NOT EXISTS app_config (...);
CREATE TABLE IF NOT EXISTS candidates (...);
-- ... all tables

-- 2. Create indexes
CREATE INDEX IF NOT EXISTS ...;

-- 3. Create RLS policies
CREATE POLICY ...;

-- 4. Insert initial data
INSERT INTO app_config ...;
```

Sau đó move tất cả migrations cũ vào archive.

#### **Option 3: Delete Old (Not Recommended)**

Xóa hoàn toàn migrations cũ - KHÔNG khuyến khích vì:
- Mất history
- Không audit được
- Khó debug khi có vấn đề

---

## 🎯 RECOMMENDED APPROACH

### PHASE 1: Tạo Consolidated Migration

1. **Export current schema từ database:**
```bash
npx supabase db dump --schema public > schema_current.sql
```

2. **Tạo migration mới:**
```sql
-- supabase/migrations/20251101000000_consolidated_schema.sql
-- Generated from actual database state on 2025-11-01
-- This supersedes all previous migrations

BEGIN;

-- Include schema_current.sql content
-- Remove migration-specific stuff
-- Add comments for clarity

COMMIT;
```

### PHASE 2: Archive Old Migrations

```bash
# Create archive structure
mkdir -p supabase/migrations-archive/2025-{01..10}
mkdir -p supabase/migrations-archive/deprecated

# Move old migrations by date
mv supabase/migrations/202501*.sql supabase/migrations-archive/2025-01/
mv supabase/migrations/202502*.sql supabase/migrations-archive/2025-02/
# ... and so on

# Move deprecated/experimental
mv supabase/migrations/*_fix_*.sql supabase/migrations-archive/deprecated/
mv supabase/migrations/*-*-*-*.sql supabase/migrations-archive/deprecated/ # UUIDs
```

### PHASE 3: Document

Tạo README trong migrations folder:

````markdown
# Supabase Migrations

## Current Schema
- **20251101000000_consolidated_schema.sql** - Current complete schema

## Migration History
Archived migrations moved to `migrations-archive/` folder.
See archive README for historical changes.

## Running Migrations
```bash
npx supabase db reset  # Reset to current schema
npx supabase db push   # Push consolidated migration
```
````

---

## 📝 EXECUTION SCRIPT

```bash
#!/bin/bash
# cleanup-migrations.sh

echo "🧹 Starting migration cleanup..."

# 1. Create backup
echo "📦 Creating backup..."
cp -r supabase/migrations supabase/migrations-backup-$(date +%Y%m%d)

# 2. Create archive structure
echo "📁 Creating archive structure..."
mkdir -p supabase/migrations-archive/{2025-01,2025-02,2025-03,2025-04,2025-05,2025-06,2025-07,2025-08,2025-09,2025-10,deprecated}

# 3. Move files by date
echo "📦 Archiving old migrations..."

# January 2025
mv supabase/migrations/202501*.sql supabase/migrations-archive/2025-01/ 2>/dev/null

# February 2025
mv supabase/migrations/202502*.sql supabase/migrations-archive/2025-02/ 2>/dev/null

# March-October 2025
for month in {03..10}; do
  mv supabase/migrations/2025${month}*.sql supabase/migrations-archive/2025-${month}/ 2>/dev/null
done

# October 2024
mv supabase/migrations/202410*.sql supabase/migrations-archive/deprecated/ 2>/dev/null

# UUID-named files (experimental)
mv supabase/migrations/*-*-*-*-*.sql supabase/migrations-archive/deprecated/ 2>/dev/null

# 4. Create README in archive
cat > supabase/migrations-archive/README.md << 'EOF'
# Archived Migrations

These migrations have been archived on 2025-11-01.
The current database schema is defined in the consolidated migration.

## Structure
- `2025-XX/` - Migrations from each month
- `deprecated/` - Experimental or superseded migrations

## Restoration
If you need to reference old migrations, they are preserved here.

**DO NOT** run these migrations on the current database.
They are kept for historical reference only.
EOF

echo "✅ Migration cleanup complete!"
echo ""
echo "📊 Summary:"
echo "   Backed up to: supabase/migrations-backup-$(date +%Y%m%d)"
echo "   Archived migrations in: supabase/migrations-archive/"
echo ""
echo "Next steps:"
echo "1. Review archived migrations"
echo "2. Create consolidated migration from current schema"
echo "3. Test database reset with new consolidated migration"
```

---

## ⚠️ WARNINGS

1. **BACKUP TRƯỚC KHI XÓA** - Luôn backup migrations trước khi move/delete
2. **TEST TRÊN DEV** - Test consolidated migration trên dev database trước
3. **DOCUMENT CHANGES** - Ghi chú tất cả thay đổi trong CHANGELOG
4. **TEAM ALIGNMENT** - Đảm bảo team biết về migration cleanup

---

## 🔍 VERIFICATION CHECKLIST

Sau khi cleanup:

```bash
# 1. Check migration count
ls -1 supabase/migrations/*.sql | wc -l
# Expected: ~5-10 files (thay vì 115)

# 2. Check archive
ls -R supabase/migrations-archive/
# Expected: Thấy tất cả files cũ được organize theo folder

# 3. Test database reset
npx supabase db reset
# Expected: Database recreate thành công từ consolidated migration

# 4. Verify schema
npx supabase db diff
# Expected: No differences (schema match với database hiện tại)
```

---

## 📅 MAINTENANCE SCHEDULE

**Monthly:**
- Review new migrations
- Archive migrations > 3 months old
- Update consolidated migration if major schema changes

**Quarterly:**
- Full schema audit
- Regenerate consolidated migration from live DB
- Cleanup deprecated archives

---

**Created:** 2025-11-01
**Status:** READY TO EXECUTE
**Risk Level:** LOW (có backup)
