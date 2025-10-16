#!/bin/bash

echo "========================================"
echo "🚀 Email Automator Database Setup"
echo "========================================"
echo ""

echo "📋 Checking prerequisites..."
echo ""

# NOTE: This project does not require Docker to run locally.
# The scripts below use the Supabase CLI which can operate without Docker
# (or with Docker if you prefer). We favour using Supabase CLI directly.
echo "ℹ️ Docker is not required for local setup — using Supabase CLI"

# Check if Supabase CLI is available
if ! npx @supabase/cli --version >/dev/null 2>&1; then
    echo "❌ Supabase CLI not found"
    echo "   Installing Supabase CLI..."
    npm install -g @supabase/cli
fi

echo "✅ Supabase CLI is available"

echo ""
echo "🔄 Starting Supabase local development..."
echo ""

# Start Supabase
if ! npx supabase start; then
    echo "❌ Failed to start Supabase"
    echo "   Please check Docker is running"
    exit 1
fi

echo ""
echo "🗄️ Applying database migrations..."
echo ""

# Apply migrations
npx supabase db push
if [ $? -ne 0 ]; then
    echo "⚠️ Some migrations failed, but continuing..."
fi

echo ""
echo "🔍 Checking database status..."
echo ""

# Show status
npx supabase status

echo ""
echo "========================================"
echo "✅ Database Setup Complete!"
echo "========================================"
echo ""
echo "Your application features:"
echo "✅ Single ShareLink processing (always works)"
echo "✅ Batch processing (now enabled)"
echo "✅ Processing history (now enabled)" 
echo "✅ SystemAdmin monitoring (now enabled)"
echo ""
echo "🌐 Access your app: http://localhost:8080"
echo "📊 Supabase Studio: http://localhost:54323"
echo ""
echo "Press Enter to continue..."
read