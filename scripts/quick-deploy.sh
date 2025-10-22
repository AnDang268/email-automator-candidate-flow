#!/bin/bash

# 🚀 Quick Deployment Script for Field Mapping Fixes
# Run this script to deploy all changes

set -e  # Exit on error

echo "=========================================="
echo "🚀 FIELD MAPPING DEPLOYMENT SCRIPT"
echo "=========================================="
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Step 1: Check we're in the right directory
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Error: package.json not found. Are you in the project root?${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Step 1: Project root verified${NC}"
echo ""

# Step 2: TypeScript check
echo "🔍 Step 2: Running TypeScript check..."
npx tsc --noEmit
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ TypeScript check passed${NC}"
else
    echo -e "${RED}❌ TypeScript errors found. Please fix before deploying.${NC}"
    exit 1
fi
echo ""

# Step 3: Run validation script
echo "🔍 Step 3: Running field mapping validation..."
npx tsx scripts/validate-field-mapping.ts
echo ""

# Step 4: Check if migration file exists
MIGRATION_FILE="supabase/migrations/20251022000000_fix_ai_mapping_fields.sql"
if [ ! -f "$MIGRATION_FILE" ]; then
    echo -e "${RED}❌ Migration file not found: $MIGRATION_FILE${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Step 4: Migration file found${NC}"
echo ""

# Step 5: Check if Supabase CLI is available
echo "🔍 Step 5: Checking for Supabase CLI..."
if command -v supabase &> /dev/null; then
    echo -e "${GREEN}✅ Supabase CLI found${NC}"
    echo ""

    # Option: Apply migration
    echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${YELLOW}Would you like to apply the database migration now?${NC}"
    echo -e "${YELLOW}This will add 5 new columns to the database.${NC}"
    echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    read -p "Apply migration? (y/n): " -n 1 -r
    echo ""

    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "🚀 Applying migration..."
        supabase db push

        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✅ Migration applied successfully!${NC}"
        else
            echo -e "${RED}❌ Migration failed. Check errors above.${NC}"
            exit 1
        fi
    else
        echo -e "${YELLOW}⏭️  Skipping migration. You can apply it manually later.${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  Supabase CLI not found${NC}"
    echo ""
    echo "To apply migration manually:"
    echo "1. Go to: https://supabase.com/dashboard/project/YOUR_PROJECT/editor"
    echo "2. Copy SQL from: $MIGRATION_FILE"
    echo "3. Paste in SQL Editor and click Run"
fi
echo ""

# Step 6: Summary
echo "=========================================="
echo "📊 DEPLOYMENT SUMMARY"
echo "=========================================="
echo ""
echo -e "${GREEN}✅ Code changes:${NC} Ready"
echo -e "${GREEN}✅ TypeScript:${NC} No errors"
echo -e "${GREEN}✅ Validation:${NC} Completed"
echo -e "${GREEN}✅ Migration file:${NC} Found"
echo ""

echo "📝 Next Steps:"
echo "1. Start dev server: npm run dev"
echo "2. Test import with 1 sample CV"
echo "3. Verify data in database"
echo "4. Monitor statistics"
echo ""

echo "📚 Documentation:"
echo "- Full guide: docs/DYNAMIC_FIELD_MAPPING_GUIDE.md"
echo "- Fixes applied: MAPPING_VALIDATION_FIXES.md"
echo "- Deployment checklist: DEPLOYMENT_CHECKLIST.md"
echo ""

echo -e "${GREEN}🎉 Deployment script completed!${NC}"
