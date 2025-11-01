#!/bin/bash
# Bash script to execute AI providers migration via Supabase REST API

echo "🚀 Starting AI Providers Config Migration..."

# Supabase configuration
SUPABASE_URL="https://gfsokdunlgahmjdarwaf.supabase.co"
SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw"

echo "📤 Executing migration function..."

# Call the migration function
curl -X POST "$SUPABASE_URL/rest/v1/rpc/migrate_ai_providers_list_to_rows" \
  -H "apikey: $SERVICE_ROLE_KEY" \
  -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{}'

if [ $? -eq 0 ]; then
  echo ""
  echo "✅ Migration executed successfully!"
  echo ""
  echo "📊 Verifying new config rows..."
  
  curl -s "$SUPABASE_URL/rest/v1/app_config?key=like.ai.providers.*&select=key,value,is_encrypted,is_active&order=key" \
    -H "apikey: $SERVICE_ROLE_KEY" \
    -H "Authorization: Bearer $SERVICE_ROLE_KEY" | \
    jq -r '.[] | "  - \(.key): \(if .is_encrypted then "***encrypted***" else .value end) (active: \(.is_active))"'
  
  echo ""
  echo "✅ Migration completed successfully!"
  echo "Next steps:"
  echo "  1. Verify in Supabase Dashboard: Table Editor → app_config"
  echo "  2. Test CV import with real file"
  echo "  3. Check Vercel deployment logs"
else
  echo ""
  echo "❌ Migration failed!"
  echo "Alternative: Run migration manually in Supabase SQL Editor:"
  echo "  1. Open: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql"
  echo "  2. Paste contents of: supabase/migrations/20251101000000_simplify_ai_providers_config.sql"
  echo "  3. Click Run button"
fi
