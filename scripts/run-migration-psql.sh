#!/bin/bash

# Load environment variables
set -a
source .env 2>/dev/null || true
set +a

# Check if SUPABASE_TRANSACTION_URL is set
if [ -z "$SUPABASE_TRANSACTION_URL" ]; then
  echo "❌ Error: SUPABASE_TRANSACTION_URL not found in environment"
  echo "Please set database connection string in .env file"
  exit 1
fi

MIGRATION_FILE="${1:-supabase/migrations/20251214000000_clean_rebuild_asset_system.sql}"

if [ ! -f "$MIGRATION_FILE" ]; then
  echo "❌ Error: Migration file not found: $MIGRATION_FILE"
  exit 1
fi

echo "🚀 Running migration: $MIGRATION_FILE"
echo "📊 Database: $SUPABASE_TRANSACTION_URL"
echo ""

# Run the migration
psql "$SUPABASE_TRANSACTION_URL" -f "$MIGRATION_FILE"

EXIT_CODE=$?

if [ $EXIT_CODE -eq 0 ]; then
  echo ""
  echo "✅ Migration completed successfully!"
else
  echo ""
  echo "❌ Migration failed with exit code: $EXIT_CODE"
  exit $EXIT_CODE
fi
