#!/bin/bash

# Apply Analytics Migration
# Cập nhật RPC functions để hỗ trợ thêm filter parameters

set -e

echo "🔧 Applying analytics migration..."
echo ""

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "❌ ERROR: DATABASE_URL environment variable is not set"
    echo "Please set DATABASE_URL to your Supabase database connection string"
    echo ""
    echo "Example:"
    echo "  export DATABASE_URL='postgresql://postgres:[YOUR-PASSWORD]@[YOUR-PROJECT-REF].supabase.co:5432/postgres'"
    exit 1
fi

echo "📁 Migration file: supabase/migrations/20251120000001_add_analytics_filters.sql"
echo ""

# Apply migration using psql
if command -v psql &> /dev/null; then
    echo "✅ Found psql, applying migration..."
    psql "$DATABASE_URL" -f supabase/migrations/20251120000001_add_analytics_filters.sql
    echo ""
    echo "✅ Migration applied successfully!"
else
    echo "❌ psql not found. Please install PostgreSQL client."
    echo ""
    echo "Alternative: You can apply the migration manually:"
    echo "1. Go to Supabase Dashboard > SQL Editor"
    echo "2. Copy the contents of: supabase/migrations/20251120000001_add_analytics_filters.sql"
    echo "3. Paste and run the SQL"
fi

echo ""
echo "🧪 Testing migration..."
echo "Run: npx tsx scripts/check-analytics-data.ts"
echo ""
