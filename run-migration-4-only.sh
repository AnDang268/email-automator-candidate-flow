#!/bin/bash

# ============================================================================
# Run ONLY Migration 4 - Fix RPC Transformation
# ============================================================================
# Use this if you already ran migrations 1-3
# This ONLY fixes the RPC function to transform FLAT→NESTED
# ============================================================================

set -e  # Exit on error

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "❌ ERROR: DATABASE_URL environment variable is not set!"
    echo ""
    echo "Usage:"
    echo "  export DATABASE_URL='postgresql://user:pass@host:5432/dbname'"
    echo "  bash run-migration-4-only.sh"
    echo ""
    exit 1
fi

echo ""
echo "============================================"
echo "🔧 Running Migration 4 ONLY"
echo "============================================"
echo "This fixes the RPC function transformation"
echo "from FLAT structure to NESTED structure"
echo ""
echo "Migration: 20251127000000_fix_get_user_permissions_transform.sql"
echo "============================================"
echo ""

# Run migration 4
psql "$DATABASE_URL" -f supabase/migrations/20251127000000_fix_get_user_permissions_transform.sql

if [ $? -ne 0 ]; then
    echo ""
    echo "❌ Migration 4 failed!"
    echo ""
    echo "Common issues:"
    echo "  1. Function already exists (this is OK - it will be replaced)"
    echo "  2. No super_admin user found (create one first)"
    echo "  3. Database connection error (check DATABASE_URL)"
    echo ""
    exit 1
fi

echo ""
echo "✅ Migration 4 complete!"
echo ""
echo "============================================"
echo "Testing RPC Function"
echo "============================================"
echo ""

# Test the function
psql "$DATABASE_URL" -f test-rpc-transform.sql

echo ""
echo "============================================"
echo "✅ All Done!"
echo "============================================"
echo ""
echo "Next steps:"
echo "1. Clear browser cache (Ctrl + Shift + Delete)"
echo "2. Hard refresh (Ctrl + F5)"
echo "3. Log out and log back in"
echo "4. Check sidebar → All menu items should be visible!"
echo ""
echo "Expected sidebar items:"
echo "  ✅ Ứng viên (8 items)"
echo "  ✅ Voting (4 items)"
echo "  ✅ Tài sản (4 items)"
echo "  ✅ Quản trị (3 items)"
echo ""
