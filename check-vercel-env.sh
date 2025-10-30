#!/bin/bash
# Script kiểm tra environment variables cho Vercel deployment

echo "🔍 Kiểm tra Environment Variables cho Vercel Production"
echo "=========================================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

check_env() {
  local var_name=$1
  local var_value=${!var_name}
  
  if [ -z "$var_value" ]; then
    echo -e "${RED}❌ $var_name - MISSING${NC}"
    return 1
  else
    # Mask the value
    local masked_value="${var_value:0:10}..."
    echo -e "${GREEN}✅ $var_name - Present (${masked_value})${NC}"
    return 0
  fi
}

echo "📋 CRITICAL Variables (Must have):"
echo ""

critical_missing=0

check_env "VITE_SUPABASE_URL" || ((critical_missing++))
check_env "VITE_SUPABASE_ANON_KEY" || ((critical_missing++))
check_env "SUPABASE_SERVICE_ROLE_KEY" || ((critical_missing++))

echo ""
echo "🤖 AI Provider Variables (At least 1 needed):"
echo ""

ai_missing=0
check_env "GEMINI_API_KEY" || ((ai_missing++))
check_env "OPENAI_API_KEY" || ((ai_missing++))
check_env "CLAUDE_API_KEY" || ((ai_missing++))

echo ""
echo "📧 Email Variables (Optional):"
echo ""

check_env "GMAIL_USERNAME" || echo -e "${YELLOW}⚠️  GMAIL_USERNAME - Not set (optional)${NC}"
check_env "GMAIL_APP_PASSWORD" || echo -e "${YELLOW}⚠️  GMAIL_APP_PASSWORD - Not set (optional)${NC}"

echo ""
echo "=========================================================="
echo "📊 Summary:"
echo ""

if [ $critical_missing -gt 0 ]; then
  echo -e "${RED}❌ CRITICAL: $critical_missing required variables missing!${NC}"
  echo -e "${RED}   Deployment will FAIL without these.${NC}"
  echo ""
  echo "Fix: Add these to Vercel Dashboard → Settings → Environment Variables"
  exit 1
fi

if [ $ai_missing -eq 3 ]; then
  echo -e "${RED}❌ ERROR: No AI provider keys configured!${NC}"
  echo -e "${RED}   AI features will not work.${NC}"
  echo ""
  echo "Fix: Add at least one of: GEMINI_API_KEY, OPENAI_API_KEY, or CLAUDE_API_KEY"
  exit 1
fi

echo -e "${GREEN}✅ All critical variables present!${NC}"
echo -e "${GREEN}✅ $(expr 3 - $ai_missing) AI provider(s) configured${NC}"
echo ""
echo "🚀 Ready to deploy to Vercel!"
echo ""
echo "Next steps:"
echo "1. git add vercel.json docs/"
echo "2. git commit -m 'fix: Configure Vercel for AI endpoints'"
echo "3. git push origin main"
echo "4. Vercel will auto-deploy"
echo ""
