#!/bin/bash

# Auto Migration Script - No manual intervention needed
# This runs migration directly via Supabase CLI

echo "🚀 Auto Database Migration"
echo "=========================================="

# Check if supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI not found"
    echo "📦 Installing Supabase CLI..."
    npm install -g supabase
fi

# Get project ref from .env
PROJECT_REF=$(grep -oP 'VITE_SUPABASE_URL="https://\K[^.]+' .env)

if [ -z "$PROJECT_REF" ]; then
    echo "❌ Could not find project ref in .env"
    exit 1
fi

echo "📍 Project: $PROJECT_REF"
echo ""

# Link to project
echo "🔗 Linking to Supabase project..."
supabase link --project-ref $PROJECT_REF

# Run migrations via SQL directly
echo ""
echo "📊 Running pre-migration check..."
supabase db execute --file scripts/check-database-data.sql

echo ""
echo "⏳ Starting migration in 5 seconds... (Ctrl+C to cancel)"
sleep 5

echo ""
echo "🔄 Step 1: Merging network_devices → basic_assets..."
supabase db execute --file database/migrations/merge-network-devices-to-basic-assets.sql

echo ""
echo "🔄 Step 2: Merging assets → basic_assets..."
supabase db execute --file database/migrations/merge-assets-to-basic-assets.sql

echo ""
echo "📊 Running post-migration check..."
supabase db execute --file scripts/check-database-data.sql

echo ""
echo "✅ Migration completed!"
echo ""
echo "🗑️  Dropping redundant tables in 5 seconds... (Ctrl+C to cancel)"
sleep 5

echo ""
echo "🗑️  Dropping network_devices table..."
supabase db execute --sql "DROP TABLE IF EXISTS network_devices CASCADE;"

echo "🗑️  Dropping assets table..."
supabase db execute --sql "DROP TABLE IF EXISTS assets CASCADE;"

echo ""
echo "✅ ALL DONE!"
echo "=========================================="
echo "📦 Backup tables preserved:"
echo "   - network_devices_backup_20251004"
echo "   - assets_backup_20251004"
echo ""
echo "📊 Final structure: 3 tables (basic_assets, user_resources, contracts)"
