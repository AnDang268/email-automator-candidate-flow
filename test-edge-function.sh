#!/bin/bash

# Test admin-update-password Edge Function
# Usage: ./test-edge-function.sh <ACCESS_TOKEN> <TARGET_USER_ID> <NEW_PASSWORD>

if [ "$#" -ne 3 ]; then
    echo "Usage: $0 <ACCESS_TOKEN> <TARGET_USER_ID> <NEW_PASSWORD>"
    echo ""
    echo "Example:"
    echo "  $0 'eyJhbGc...' 'user-uuid-here' 'NewPass123'"
    echo ""
    echo "How to get ACCESS_TOKEN:"
    echo "  1. Login to your app"
    echo "  2. Open browser console (F12)"
    echo "  3. Run: (await supabase.auth.getSession()).data.session.access_token"
    exit 1
fi

ACCESS_TOKEN="$1"
TARGET_USER_ID="$2"
NEW_PASSWORD="$3"

echo "🧪 Testing Edge Function: admin-update-password"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Target User ID: $TARGET_USER_ID"
echo "New Password: $NEW_PASSWORD"
echo ""

curl -L -X POST 'https://gfsokdunlgahmjdarwaf.supabase.co/functions/v1/admin-update-password' \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mjk1Mjg3NzAsImV4cCI6MjA0NTEwNDc3MH0.Cou8tHmCrjJnLkZNO73x4a-pJzvVZpXm7EIJ5SFmaBk' \
  -H 'Content-Type: application/json' \
  --data "{\"targetUserId\":\"$TARGET_USER_ID\",\"newPassword\":\"$NEW_PASSWORD\"}" \
  | jq .

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
