#!/bin/bash

# Script to run Supabase migrations locally
# This will update AI prompts from 12 → 33 prompts

echo "🚀 Starting Supabase migrations..."

# Check if Supabase CLI is installed
if ! command -v supabase &> /dev/null
then
    echo "❌ Supabase CLI not found. Installing..."
    npm install -g supabase
fi

# Login to Supabase (if not already logged in)
echo "🔐 Checking Supabase login..."
supabase login

# Push migrations to remote database
echo "📤 Pushing migrations to database..."
supabase db push

echo ""
echo "✅ Migrations completed!"
echo ""
echo "📊 Verifying AI prompts..."

# Optional: Run verification query
echo "Run this query in Supabase Dashboard to verify:"
echo ""
echo "SELECT COUNT(*) as total_prompts FROM ai_extraction_prompts;"
echo "Expected: 33 prompts"
echo ""
echo "SELECT field_name, display_name, priority"
echo "FROM ai_extraction_prompts"
echo "ORDER BY priority;"
