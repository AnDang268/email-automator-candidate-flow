#!/bin/bash

# ================================================================
# Run Migrations in Correct Order
# ================================================================
# This script runs all candidate evaluation feature migrations
# in the correct dependency order.
#
# Usage:
#   ./scripts/run-migrations-in-order.sh
#
# Or with custom DB URL:
#   DATABASE_URL="postgresql://..." ./scripts/run-migrations-in-order.sh
# ================================================================

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Candidate Evaluation Feature Setup${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
  echo -e "${YELLOW}⚠️  DATABASE_URL not set. Using Supabase CLI default.${NC}"
  echo -e "${YELLOW}   To use custom DB: DATABASE_URL='your-url' ./scripts/run-migrations-in-order.sh${NC}"
  echo ""
  DB_CMD="npx supabase db push"
else
  echo -e "${GREEN}✓ Using custom DATABASE_URL${NC}"
  echo ""
  DB_CMD="psql $DATABASE_URL"
fi

# Define migration order
MIGRATIONS=(
  "20251110000000_create_interview_schedules.sql"
  "20251114100000_add_performance_indexes.sql"
  "20251115000002_add_interview_notification_system.sql"
  "20251115000003_add_calendar_management_module.sql"
  "20251115000004_add_candidate_status_field.sql"
)

# Check all migrations exist
echo -e "${BLUE}1️⃣  Checking migration files...${NC}"
MISSING=0
for migration in "${MIGRATIONS[@]}"; do
  if [ ! -f "supabase/migrations/$migration" ]; then
    echo -e "${RED}   ✗ Missing: $migration${NC}"
    MISSING=1
  else
    echo -e "${GREEN}   ✓ Found: $migration${NC}"
  fi
done

if [ $MISSING -eq 1 ]; then
  echo -e "${RED}❌ Some migration files are missing!${NC}"
  exit 1
fi
echo ""

# Check for interview_schedules table
echo -e "${BLUE}2️⃣  Checking dependencies...${NC}"
if [ -n "$DATABASE_URL" ]; then
  INTERVIEW_SCHEDULES_EXISTS=$(psql "$DATABASE_URL" -t -c "SELECT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'interview_schedules');" | xargs)

  if [ "$INTERVIEW_SCHEDULES_EXISTS" = "f" ]; then
    echo -e "${YELLOW}   ⚠️  Table 'interview_schedules' does not exist${NC}"
    echo -e "${YELLOW}   → Will run 20251110000000_create_interview_schedules.sql${NC}"
  else
    echo -e "${GREEN}   ✓ Table 'interview_schedules' exists${NC}"
  fi
else
  echo -e "${YELLOW}   ⚠️  Skipping dependency check (no DATABASE_URL)${NC}"
fi
echo ""

# Run migrations
echo -e "${BLUE}3️⃣  Running migrations...${NC}"
echo ""

if [ -n "$DATABASE_URL" ]; then
  # Manual execution via psql
  for migration in "${MIGRATIONS[@]}"; do
    echo -e "${BLUE}   → Running: $migration${NC}"

    if psql "$DATABASE_URL" -f "supabase/migrations/$migration" > /dev/null 2>&1; then
      echo -e "${GREEN}   ✓ Success${NC}"
    else
      echo -e "${RED}   ✗ Failed!${NC}"
      echo -e "${RED}      Check error above and fix before continuing.${NC}"
      exit 1
    fi
    echo ""
  done
else
  # Use Supabase CLI
  echo -e "${BLUE}   Running: npx supabase db push${NC}"
  npx supabase db push
  echo ""
fi

# Verify tables
echo -e "${BLUE}4️⃣  Verifying installation...${NC}"
if [ -n "$DATABASE_URL" ]; then
  psql "$DATABASE_URL" <<EOF
SELECT
  tablename,
  CASE
    WHEN tablename IN ('interview_schedules', 'calendar_events', 'calendar_event_types', 'meeting_rooms', 'google_calendar_config')
    THEN '✅'
    ELSE '⚠️'
  END as status
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'interview_schedules',
    'candidates',
    'calendar_events',
    'calendar_event_types',
    'meeting_rooms',
    'google_calendar_config'
  )
ORDER BY tablename;
EOF
else
  echo -e "${YELLOW}   ⚠️  Skipping verification (no DATABASE_URL)${NC}"
fi
echo ""

# Success
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  ✅ All migrations completed!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "Next steps:"
echo -e "  1. Deploy frontend: ${BLUE}npm run build${NC}"
echo -e "  2. Test features:"
echo -e "     - Navigate to /analytics for Analytics Dashboard"
echo -e "     - Navigate to /calendar for Calendar Management"
echo -e "     - Create interview schedule to test notifications"
echo ""
echo -e "📖 See MIGRATION_ORDER.md for detailed documentation"
echo ""
