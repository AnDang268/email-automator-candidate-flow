#!/bin/bash

# Script to run the get_all_permissions_list migration
# This fixes the personal permissions dialog issue

echo "==============================================="
echo "Running Permission Migration"
echo "==============================================="
echo ""

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
  echo "⚠️  DATABASE_URL is not set"
  echo "Please set DATABASE_URL environment variable or run with:"
  echo ""
  echo "  export DATABASE_URL='your_database_url'"
  echo "  bash run-permissions-migration.sh"
  echo ""
  exit 1
fi

echo "✅ DATABASE_URL is set"
echo ""

# Run the migration
echo "🔄 Running migration: 20251125000001_fix_get_all_permissions_list.sql"
psql "$DATABASE_URL" -f supabase/migrations/20251125000001_fix_get_all_permissions_list.sql

if [ $? -eq 0 ]; then
  echo ""
  echo "✅ Migration completed successfully!"
  echo ""
  echo "The get_all_permissions_list() function has been created."
  echo "Personal permissions dialog should now work correctly."
  echo ""
else
  echo ""
  echo "❌ Migration failed!"
  echo ""
  echo "Please check the error message above and:"
  echo "1. Verify your DATABASE_URL is correct"
  echo "2. Ensure you have proper database permissions"
  echo "3. Check if the function already exists"
  echo ""
  exit 1
fi

echo "==============================================="
echo "Testing the migration"
echo "==============================================="
echo ""
psql "$DATABASE_URL" -c "SELECT COUNT(*) as permission_count FROM get_all_permissions_list();"

echo ""
echo "==============================================="
echo "Done!"
echo "==============================================="
