#!/bin/bash
# Fix Gemini API Key via Supabase REST API

echo "🔧 Fixing Gemini API Key..."

# Supabase configuration
SUPABASE_URL="https://gfsokdunlgahmjdarwaf.supabase.co"
SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw"
GEMINI_API_KEY="AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg"

echo "📤 Updating Gemini API key in database..."

# Update via REST API
curl -X PATCH "$SUPABASE_URL/rest/v1/app_config?key=eq.ai.providers.gemini.api_key" \
  -H "apikey: $SERVICE_ROLE_KEY" \
  -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -H "Prefer: return=representation" \
  -d "{\"encrypted_value\": \"$GEMINI_API_KEY\", \"value\": null, \"is_encrypted\": true, \"updated_at\": \"$(date -u +%Y-%m-%dT%H:%M:%S.%3NZ)\"}"

if [ $? -eq 0 ]; then
  echo ""
  echo "✅ Gemini API key updated successfully!"
  echo ""
  echo "📊 Verifying update..."
  
  # Verify the update
  curl -s "$SUPABASE_URL/rest/v1/app_config?key=eq.ai.providers.gemini.api_key&select=key,value,encrypted_value,is_encrypted,is_active" \
    -H "apikey: $SERVICE_ROLE_KEY" \
    -H "Authorization: Bearer $SERVICE_ROLE_KEY"
  
  echo ""
  echo ""
  echo "✅ Fix completed successfully!"
  echo "Next steps:"
  echo "  1. Verify Gemini is enabled in System Admin"
  echo "  2. Test CV import with real file"
  echo "  3. Check API logs: /api/ai/universal"
else
  echo ""
  echo "❌ Fix failed!"
  echo "Alternative: Run this SQL in Supabase SQL Editor:"
  echo ""
  echo "UPDATE app_config"
  echo "SET encrypted_value = 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg',"
  echo "    value = NULL,"
  echo "    is_encrypted = true,"
  echo "    updated_at = now()"
  echo "WHERE key = 'ai.providers.gemini.api_key';"
fi
