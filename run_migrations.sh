#!/bin/bash

echo "=========================================="
echo "RUNNING SUPABASE MIGRATIONS"
echo "=========================================="
echo ""

# Check if Supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo "⚠️  Supabase CLI not found. Installing..."
    npm install -g supabase
fi

echo "📋 Step 1: Linking project..."
npx supabase link --project-ref gfsokdunlgahmjdarwaf

echo ""
echo "📋 Step 2: Checking migration status..."
npx supabase migration list

echo ""
echo "📋 Step 3: Pushing new migrations to database..."
npx supabase db push

echo ""
echo "✅ DONE! Migrations have been applied."
echo ""
echo "To verify, run:"
echo "  npx supabase migration list"
