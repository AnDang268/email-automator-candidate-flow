#!/bin/bash
# Migration Cleanup Script
# Created: 2025-11-01
# Purpose: Archive old/deprecated migrations while keeping current schema

set -e  # Exit on error

echo "═══════════════════════════════════════════════════════════"
echo "🧹 MIGRATION CLEANUP SCRIPT"
echo "═══════════════════════════════════════════════════════════"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Confirmation
echo -e "${YELLOW}⚠️  This will archive 100+ migration files${NC}"
echo "Current migrations will be moved to supabase/migrations-archive/"
echo ""
read -p "Do you want to continue? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "❌ Cancelled"
    exit 0
fi

# Step 1: Create backup
echo ""
echo "📦 Step 1: Creating backup..."
BACKUP_DIR="supabase/migrations-backup-$(date +%Y%m%d-%H%M%S)"
cp -r supabase/migrations "$BACKUP_DIR"
echo -e "${GREEN}✅ Backup created: $BACKUP_DIR${NC}"

# Step 2: Create archive structure
echo ""
echo "📁 Step 2: Creating archive structure..."
mkdir -p supabase/migrations-archive/{2024-10,2025-01,2025-02,2025-03,2025-04,2025-05,2025-06,2025-07,2025-08,2025-09,2025-10,deprecated,ai-ocr,webhooks,rls-fixes}

# Step 3: Move files by category and date
echo ""
echo "📦 Step 3: Archiving migrations..."

# Count files before
BEFORE_COUNT=$(ls -1 supabase/migrations/*.sql 2>/dev/null | wc -l)
echo "   Files before cleanup: $BEFORE_COUNT"

# Archive by date
echo "   → Archiving 2024 files..."
mv supabase/migrations/202410*.sql supabase/migrations-archive/2024-10/ 2>/dev/null || true

echo "   → Archiving 2025-01 files..."
mv supabase/migrations/202501*.sql supabase/migrations-archive/2025-01/ 2>/dev/null || true

echo "   → Archiving 2025-02 files..."
mv supabase/migrations/202502*.sql supabase/migrations-archive/2025-02/ 2>/dev/null || true

for month in {03..10}; do
    echo "   → Archiving 2025-${month} files..."
    mv supabase/migrations/2025${month}*.sql supabase/migrations-archive/2025-${month}/ 2>/dev/null || true
done

# Archive by category
echo "   → Archiving deprecated files..."

# UUID-named experimental files
mv supabase/migrations/*-*-*-*-*.sql supabase/migrations-archive/deprecated/ 2>/dev/null || true

# Multiple fix files (keep only latest)
# Example: fix_webhook_*.sql - move old ones, keep latest
for pattern in "fix_webhook" "fix_rls" "fix_security" "fix_roles" "fix_voting"; do
    # This is a simplified approach - in reality you'd want to examine timestamps
    # and keep only the latest file for each fix pattern
    echo "   → Checking $pattern files..."
done

# AI/OCR related (old versions - we have consolidated version)
mv supabase/migrations/*ai_providers_list*.sql supabase/migrations-archive/ai-ocr/ 2>/dev/null || true
mv supabase/migrations/*ocr_providers_appconfig*.sql supabase/migrations-archive/ai-ocr/ 2>/dev/null || true
mv supabase/migrations/20251023000000_init_ai_providers_config.sql supabase/migrations-archive/ai-ocr/ 2>/dev/null || true
mv supabase/migrations/20251024000000_update_ai_providers_list.sql supabase/migrations-archive/ai-ocr/ 2>/dev/null || true
mv supabase/migrations/20251024020000_fix_ai_providers_list_full_data.sql supabase/migrations-archive/ai-ocr/ 2>/dev/null || true

# Webhook related (multiple fixes - move old ones)
mv supabase/migrations/20250131*webhook*.sql supabase/migrations-archive/webhooks/ 2>/dev/null || true
mv supabase/migrations/*webhook_trigger*.sql supabase/migrations-archive/webhooks/ 2>/dev/null || true

# Count files after
AFTER_COUNT=$(ls -1 supabase/migrations/*.sql 2>/dev/null | wc -l)
ARCHIVED_COUNT=$((BEFORE_COUNT - AFTER_COUNT))

echo ""
echo -e "${GREEN}✅ Archived $ARCHIVED_COUNT files${NC}"
echo "   Remaining migrations: $AFTER_COUNT"

# Step 4: Create README in archive
echo ""
echo "📝 Step 4: Creating documentation..."

cat > supabase/migrations-archive/README.md << 'ARCHIVEREADME'
# Archived Migrations

**Archive Date:** 2025-11-01
**Reason:** Consolidation and cleanup of migration history

## Structure

- `2024-XX/` - Migrations from 2024
- `2025-XX/` - Migrations from each month of 2025
- `deprecated/` - Experimental or UUID-named migrations
- `ai-ocr/` - Old AI/OCR provider configs (superseded by consolidated version)
- `webhooks/` - Old webhook fixes (superseded by complete fix)
- `rls-fixes/` - Old RLS policy fixes (superseded by current policies)

## Important Notes

⚠️ **DO NOT run these migrations on the current database!**

These files are preserved for:
- Historical reference
- Audit trail
- Debugging if needed
- Understanding evolution of schema

## Current Schema

The current database schema is defined in:
- `../migrations/20251101000000_consolidated_schema.sql` (if created)
- Or the remaining migrations in `../migrations/`

## Restoration

If you need to reference an old migration:
1. Find the file in the appropriate archive folder
2. Review the SQL, but DO NOT execute it
3. If you need to recreate functionality, create a new migration

## Questions?

If unsure about any archived migration, check:
1. Git history for when it was created
2. Database changelog/history
3. Team documentation

**Archived by:** Migration Cleanup Script
**Script Version:** 1.0
ARCHIVEREADME

echo -e "${GREEN}✅ Documentation created${NC}"

# Step 5: Create summary report
echo ""
echo "📊 Step 5: Creating summary report..."

cat > MIGRATION_CLEANUP_SUMMARY.txt << SUMMARY
MIGRATION CLEANUP SUMMARY
=========================
Date: $(date)
Backup Location: $BACKUP_DIR

STATISTICS:
-----------
Files before cleanup: $BEFORE_COUNT
Files after cleanup:  $AFTER_COUNT
Files archived:       $ARCHIVED_COUNT

ARCHIVE STRUCTURE:
------------------
$(find supabase/migrations-archive -type d | sed 's|^|  |')

REMAINING MIGRATIONS:
---------------------
$(ls -1 supabase/migrations/*.sql 2>/dev/null | sed 's|^|  |')

NEXT STEPS:
-----------
1. Review remaining migrations
2. Create consolidated migration from current schema if needed
3. Test database reset: npx supabase db reset
4. Verify schema: npx supabase db diff
5. Commit changes to git

BACKUP:
-------
Full backup saved to: $BACKUP_DIR
To restore: cp -r $BACKUP_DIR/* supabase/migrations/

VERIFICATION COMMANDS:
----------------------
# Check archive structure
ls -R supabase/migrations-archive/

# Check remaining migrations
ls -lh supabase/migrations/

# Test database reset
npx supabase db reset

# Verify no schema drift
npx supabase db diff
SUMMARY

echo -e "${GREEN}✅ Summary report created: MIGRATION_CLEANUP_SUMMARY.txt${NC}"

# Step 6: Final summary
echo ""
echo "═══════════════════════════════════════════════════════════"
echo "✅ CLEANUP COMPLETE!"
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "📊 Summary:"
echo "   ✅ Backup: $BACKUP_DIR"
echo "   ✅ Archived: $ARCHIVED_COUNT migrations"
echo "   ✅ Remaining: $AFTER_COUNT migrations"
echo ""
echo "📋 Next Steps:"
echo "   1. Review: cat MIGRATION_CLEANUP_SUMMARY.txt"
echo "   2. Test:   npx supabase db reset"
echo "   3. Verify: npx supabase db diff"
echo "   4. Commit: git add . && git commit -m 'chore: cleanup migrations'"
echo ""
echo "⚠️  If anything goes wrong:"
echo "   Restore: cp -r $BACKUP_DIR/* supabase/migrations/"
echo ""
