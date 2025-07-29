#!/bin/bash

# 🚀 Quick Deploy Script for Email Automator
# Fast deployment without diagnostics

echo "🚀 Quick Deploy - Email Automator"
echo "================================="

# Set up environment
export SUPABASE_ACCESS_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw"
export SUPABASE_PROJECT_REF="gfsokdunlgahmjdarwaf"
export SUPABASE_DB_PASSWORD="Kh0iNguyenAn@"

# Database Connection Configurations (Based on Supabase Pooler Settings)
# Direct Connection - For persistent, long-lived connections
export SUPABASE_DIRECT_URL="postgresql://postgres.gfsokdunlgahmjdarwaf:${SUPABASE_DB_PASSWORD}@aws-0-us-east-1.pooler.supabase.com:5432/postgres"

# Transaction Pooler - For serverless functions (brief interactions)
export SUPABASE_TRANSACTION_URL="postgresql://postgres.gfsokdunlgahmjdarwaf:${SUPABASE_DB_PASSWORD}@aws-0-us-east-1.pooler.supabase.com:6543/postgres"

# Session Pooler - For traditional applications (many connected clients)  
export SUPABASE_SESSION_URL="postgresql://postgres.gfsokdunlgahmjdarwaf:${SUPABASE_DB_PASSWORD}@aws-0-us-east-1.pooler.supabase.com:5432/postgres"

# Default to Transaction Pooler for migrations (recommended for deployments)
export DATABASE_URL="$SUPABASE_TRANSACTION_URL"

echo "✅ Database pooler configurations set:"
echo "  📡 Direct URL: $SUPABASE_DIRECT_URL"
echo "  ⚡ Transaction URL: $SUPABASE_TRANSACTION_URL"
echo "  🌐 Session URL: $SUPABASE_SESSION_URL"
echo "  🎯 Using Transaction Pooler for deployment"

# Check if we have npx or supabase CLI
if command -v supabase >/dev/null 2>&1; then
    SUPABASE_CMD="supabase"
elif command -v npx >/dev/null 2>&1; then
    SUPABASE_CMD="npx supabase"
else
    echo "❌ Neither Supabase CLI nor npx found. Installing Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
    npm install -g @supabase/cli
    SUPABASE_CMD="supabase"
fi

echo "✅ Using: $SUPABASE_CMD"

# Link to project
echo "🔗 Linking to Supabase project..."
$SUPABASE_CMD link --project-ref $SUPABASE_PROJECT_REF

# Deploy migrations
echo "🚀 Deploying migrations..."
$SUPABASE_CMD db push --include-all

# Verify deployment
echo "📊 Checking migration status..."
$SUPABASE_CMD migration list

echo "🎉 Deployment complete!"
echo
echo "📋 Manual verification steps:"
echo "1. Go to: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf"
echo "2. Check Tables: webhook_queue, email_templates should exist"
echo "3. Check Functions: trigger_candidate_status_email should exist"
echo "4. Test the email automation in your app"
echo
echo "🔗 Database Connection Information:"
echo "   Direct Connection (persistent):     $SUPABASE_DIRECT_URL"
echo "   Transaction Pooler (serverless):    $SUPABASE_TRANSACTION_URL"
echo "   Session Pooler (web apps):          $SUPABASE_SESSION_URL"
echo
echo "💡 Connection Usage Guidelines:"
echo "   • Use Direct Connection for long-running applications"
echo "   • Use Transaction Pooler for serverless functions"
echo "   • Use Session Pooler for traditional web applications"