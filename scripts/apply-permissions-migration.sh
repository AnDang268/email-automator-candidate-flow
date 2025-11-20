#!/bin/bash

# ===========================================================================
# Apply permissions migration to Supabase database
# ===========================================================================

set -e

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | grep -v '^$' | xargs)
fi

MIGRATION_FILE="supabase/migrations/20251122000000_add_permissions_column_to_roles.sql"

echo "🚀 Applying migration: $MIGRATION_FILE"
echo ""

# Check if migration file exists
if [ ! -f "$MIGRATION_FILE" ]; then
    echo "❌ Migration file not found: $MIGRATION_FILE"
    exit 1
fi

# Read migration SQL
MIGRATION_SQL=$(cat "$MIGRATION_FILE")

echo "📄 Migration SQL length: ${#MIGRATION_SQL} characters"
echo ""

# Check required environment variables
if [ -z "$VITE_SUPABASE_URL" ] || [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
    echo "❌ Missing required environment variables:"
    echo "   - VITE_SUPABASE_URL"
    echo "   - SUPABASE_SERVICE_ROLE_KEY"
    exit 1
fi

echo "🔗 Connecting to Supabase..."
echo "   URL: $VITE_SUPABASE_URL"
echo ""

# Try to execute migration using psql if available
if command -v psql &> /dev/null; then
    echo "⚙️  Executing migration using psql..."
    echo ""

    # Extract project reference from URL
    PROJECT_REF=$(echo "$VITE_SUPABASE_URL" | sed -n 's/.*\/\/\([^.]*\).*/\1/p')

    # Construct direct connection URL (you may need to adjust this)
    # This requires DATABASE_PASSWORD to be set in .env
    if [ ! -z "$DATABASE_PASSWORD" ]; then
        DB_URL="postgresql://postgres:${DATABASE_PASSWORD}@db.${PROJECT_REF}.supabase.co:5432/postgres"

        psql "$DB_URL" -f "$MIGRATION_FILE"

        if [ $? -eq 0 ]; then
            echo ""
            echo "✅ Migration applied successfully using psql!"
            exit 0
        fi
    fi
fi

# Fallback: Try using curl to call Supabase SQL API
echo "⚙️  Attempting to execute migration via HTTP API..."
echo ""

# Create temporary JSON file with SQL
TEMP_JSON=$(mktemp)
cat > "$TEMP_JSON" << EOF
{
  "query": $(echo "$MIGRATION_SQL" | jq -Rs .)
}
EOF

# Execute via Supabase REST API (using pg_net or similar)
# Note: This might not work depending on Supabase configuration
RESPONSE=$(curl -s -X POST \
  "${VITE_SUPABASE_URL}/rest/v1/rpc/exec_sql" \
  -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
  -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
  -H "Content-Type: application/json" \
  -d "{\"sql_query\": $(echo "$MIGRATION_SQL" | jq -Rs .)}" \
  -w "\nHTTP_STATUS:%{http_code}")

HTTP_STATUS=$(echo "$RESPONSE" | grep "HTTP_STATUS" | cut -d: -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_STATUS/d')

if [ "$HTTP_STATUS" = "200" ] || [ "$HTTP_STATUS" = "201" ]; then
    echo "✅ Migration applied successfully via API!"
    echo ""
    echo "Response: $BODY"
else
    echo "⚠️  API method may not be available (status: $HTTP_STATUS)"
    echo ""
    echo "=========================================="
    echo "📋 MANUAL APPLICATION REQUIRED"
    echo "=========================================="
    echo ""
    echo "Please apply the migration manually by:"
    echo ""
    echo "1. Go to your Supabase Dashboard:"
    echo "   https://supabase.com/dashboard/project/${PROJECT_REF}/editor"
    echo ""
    echo "2. Open SQL Editor"
    echo ""
    echo "3. Copy and paste the SQL from:"
    echo "   $MIGRATION_FILE"
    echo ""
    echo "4. Run the SQL query"
    echo ""
    echo "=========================================="
fi

# Cleanup
rm -f "$TEMP_JSON"
