#!/bin/bash

# Script để apply migration start_date trực tiếp
# Sử dụng thông tin từ deploy_script.sh

echo "🔧 Applying start_date migration..."

# Database connection từ deploy_script.sh
SUPABASE_DB_PASSWORD="Kh0iNguyenAn@"
DATABASE_URL="postgresql://postgres.gfsokdunlgahmjdarwaf:${SUPABASE_DB_PASSWORD}@aws-0-us-east-1.pooler.supabase.com:6543/postgres"

# Escape password for URL
ESCAPED_PASSWORD=$(echo "$SUPABASE_DB_PASSWORD" | sed 's/@/%40/g')
DATABASE_URL="postgresql://postgres.gfsokdunlgahmjdarwaf:${ESCAPED_PASSWORD}@aws-0-us-east-1.pooler.supabase.com:6543/postgres"

echo "Testing database connection..."

# Test connection với simple query
if psql "$DATABASE_URL" -c "SELECT 1;" > /dev/null 2>&1; then
    echo "✅ Database connection successful"
    
    echo "Applying start_date migration..."
    
    # Apply migration file
    MIGRATION_FILE="supabase/migrations/20250729152211_ensure_start_date_column.sql"
    
    if [ -f "$MIGRATION_FILE" ]; then
        echo "Executing: $MIGRATION_FILE"
        
        if psql "$DATABASE_URL" -f "$MIGRATION_FILE"; then
            echo "✅ Migration applied successfully!"
            
            # Verify the column exists
            echo "Verifying start_date column..."
            RESULT=$(psql "$DATABASE_URL" -t -c "SELECT column_name FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'start_date';")
            
            if [[ -n "$RESULT" ]]; then
                echo "✅ start_date column verified - exists in applications table"
            else
                echo "❌ start_date column not found after migration"
            fi
        else
            echo "❌ Migration failed"
        fi
    else
        echo "❌ Migration file not found: $MIGRATION_FILE"
    fi
    
else
    echo "❌ Database connection failed"
    echo "Connection string: $DATABASE_URL"
    echo "Please check your database credentials"
fi