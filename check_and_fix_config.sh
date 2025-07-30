#!/bin/bash

# Check and Fix PostgreSQL Configuration Error
# This script helps diagnose and fix the "unrecognized configuration parameter" error

echo "🔍 Diagnosing PostgreSQL configuration error..."

# 1. Check if .env file exists and has correct format
echo "📋 Checking environment configuration..."

if [ -f ".env" ]; then
    echo "✅ Found .env file"
    
    # Check for any app.settings references in .env
    if grep -q "app\.settings" .env 2>/dev/null; then
        echo "⚠️  Found app.settings references in .env file - these may be causing issues"
        echo "   Problematic lines:"
        grep "app\.settings" .env
    else
        echo "✅ No problematic app.settings references in .env"
    fi
else
    echo "⚠️  No .env file found - creating one from .env.example"
    if [ -f ".env.example" ]; then
        cp .env.example .env
        echo "✅ Created .env from .env.example"
    else
        echo "❌ No .env.example found either"
    fi
fi

# 2. Check for any custom PostgreSQL configuration files
echo "🗂️  Checking for custom PostgreSQL configuration..."

if [ -f "postgresql.conf" ]; then
    echo "⚠️  Found postgresql.conf file"
    if grep -q "app\.settings" postgresql.conf 2>/dev/null; then
        echo "❌ Found problematic app.settings in postgresql.conf"
        grep "app\.settings" postgresql.conf
    fi
fi

# 3. Check Supabase configuration
echo "🔧 Checking Supabase configuration..."

if [ -f "supabase/config.toml" ]; then
    echo "✅ Found supabase/config.toml"
    
    # Check for any problematic settings
    if grep -q "app\.settings" supabase/config.toml 2>/dev/null; then
        echo "❌ Found problematic app.settings in config.toml"
        grep "app\.settings" supabase/config.toml
    else
        echo "✅ No problematic settings in config.toml"
    fi
else
    echo "❌ No supabase/config.toml found"
fi

# 4. Check environment variables
echo "🌍 Checking environment variables..."

env | grep -i "app\.settings" && echo "⚠️  Found app.settings in environment variables" || echo "✅ No app.settings in environment"

# 5. Check for any recent migrations that might have the issue
echo "📜 Checking recent migrations..."

recent_migrations=$(find supabase/migrations -name "*.sql" -newer supabase/config.toml 2>/dev/null | head -5)

if [ -n "$recent_migrations" ]; then
    echo "🔍 Checking recent migrations for problematic settings..."
    
    for migration in $recent_migrations; do
        if grep -q "app\.settings" "$migration" 2>/dev/null; then
            echo "⚠️  Found app.settings in migration: $migration"
            grep -n "app\.settings" "$migration"
        fi
    done
else
    echo "✅ No recent migrations to check"
fi

# 6. Provide fix instructions
echo ""
echo "🔧 RECOMMENDED FIXES:"
echo ""

echo "1. Run the configuration fix SQL script:"
echo "   Execute the fix_postgres_config_error.sql file in your Supabase SQL editor"
echo ""

echo "2. Check your Supabase project settings:"
echo "   - Go to your Supabase dashboard"
echo "   - Check Settings > Database"
echo "   - Look for any custom configurations"
echo ""

echo "3. Reset PostgreSQL settings:"
echo "   In your Supabase SQL editor, run:"
echo "   ALTER ROLE postgres RESET ALL;"
echo "   ALTER DATABASE postgres RESET ALL;"
echo ""

echo "4. Check for custom extensions:"
echo "   SELECT * FROM pg_extension;"
echo "   Look for any custom extensions that might be setting app.settings"
echo ""

echo "5. If using local development:"
echo "   supabase stop"
echo "   supabase start"
echo ""

echo "6. Environment variables check:"
echo "   Make sure your .env file doesn't contain any app.settings references"
echo "   Use only standard Supabase environment variables like:"
echo "   - VITE_SUPABASE_URL"
echo "   - VITE_SUPABASE_ANON_KEY"
echo "   - SUPABASE_SERVICE_ROLE_KEY"
echo ""

echo "✅ Diagnosis completed. Please follow the recommended fixes above."