#!/bin/bash

# TEST EMAIL AUTOMATION SYSTEM
# Script để kiểm tra và test hệ thống email automation

echo "🔍 TESTING EMAIL AUTOMATION SYSTEM"
echo "=================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo -e "${RED}❌ DATABASE_URL not set. Cannot run database tests.${NC}"
    echo "Set DATABASE_URL environment variable first."
    exit 1
fi

echo -e "${BLUE}📊 Running diagnostic queries...${NC}"

# Run diagnostic SQL
echo "Running diagnostic_email_system.sql..."
if command -v psql >/dev/null 2>&1; then
    psql "$DATABASE_URL" -f diagnostic_email_system.sql
else
    echo -e "${YELLOW}⚠️  psql not available. Please run diagnostic_email_system.sql manually.${NC}"
fi

echo -e "\n${BLUE}🔧 Testing Edge Function...${NC}"

# Test if Supabase CLI is available
if command -v supabase >/dev/null 2>&1; then
    echo "Checking Supabase functions..."
    supabase functions list 2>/dev/null || echo -e "${YELLOW}⚠️  Not connected to Supabase project${NC}"
else
    echo -e "${YELLOW}⚠️  Supabase CLI not available${NC}"
fi

echo -e "\n${BLUE}🌐 Testing N8N Webhook Connection...${NC}"

# Test N8N webhook endpoint
N8N_URL="https://n8n.kienthanhtin.com/webhook/hr-automation"
N8N_SECRET="ZZw9OmAzyTHRPygz!mmtWHk?OSk8Wbp7mygdtUrhUIhchtPEtdmYuk/Z=SFqri!S"

echo "Testing connection to: $N8N_URL"

# Test with curl
if command -v curl >/dev/null 2>&1; then
    response=$(curl -s -w "%{http_code}" -o /tmp/n8n_response.txt \
        -X POST \
        -H "Content-Type: application/json" \
        -H "x-webhook-secret: $N8N_SECRET" \
        -d '{"test": "connection", "timestamp": "'$(date -u +%Y-%m-%dT%H:%M:%SZ)'"}' \
        "$N8N_URL" 2>/dev/null)
    
    http_code="${response: -3}"
    
    if [ "$http_code" = "200" ] || [ "$http_code" = "201" ] || [ "$http_code" = "202" ]; then
        echo -e "${GREEN}✅ N8N webhook responding (HTTP $http_code)${NC}"
        if [ -f /tmp/n8n_response.txt ]; then
            echo "Response: $(cat /tmp/n8n_response.txt)"
            rm -f /tmp/n8n_response.txt
        fi
    else
        echo -e "${RED}❌ N8N webhook not responding properly (HTTP $http_code)${NC}"
        if [ -f /tmp/n8n_response.txt ]; then
            echo "Response: $(cat /tmp/n8n_response.txt)"
            rm -f /tmp/n8n_response.txt
        fi
    fi
else
    echo -e "${YELLOW}⚠️  curl not available for testing N8N endpoint${NC}"
fi

echo -e "\n${BLUE}📝 Quick Manual Tests:${NC}"
echo "=================================="

cat << 'EOF'
1. 🔍 Check Supabase Dashboard:
   - Go to Supabase Dashboard > Functions
   - Check process-email-automation logs
   - Look for errors or execution logs

2. 📊 Test webhook queue manually:
   Run this SQL in Supabase SQL Editor:
   ```sql
   SELECT * FROM webhook_queue 
   WHERE operation = 'SEND_EMAIL' 
   ORDER BY created_at DESC 
   LIMIT 5;
   ```

3. 🧪 Test email trigger manually:
   ```sql
   -- Update an application status to trigger email
   UPDATE applications 
   SET status = 'INTERVIEW', email_sent = false 
   WHERE id = 'your-application-id';
   ```

4. 🔧 Check N8N workflow:
   - Login to N8N dashboard
   - Check hr-automation workflow status
   - Look at execution logs

5. 📈 Monitor email queue:
   Use the EmailQueueMonitor component in the web app
   to see real-time email status.

EOF

echo -e "\n${BLUE}🚀 Next Steps Based on Findings:${NC}"
echo "=================================="

cat << 'EOF'
COMMON ISSUES & SOLUTIONS:

❌ No webhooks in queue:
   → Trigger not attached to applications table
   → Run: supabase/migrations/*email_trigger*.sql

❌ Webhooks stuck in queue:
   → Edge function not running
   → Check Supabase Functions dashboard
   → Restart function if needed

❌ N8N not responding:
   → Check N8N server status
   → Verify webhook URL and secret
   → Check N8N workflow is active

❌ Emails not being sent:
   → Check N8N email node configuration
   → Verify email service credentials
   → Check email templates exist

✅ Everything looks good:
   → Create test application
   → Change status to INTERVIEW
   → Monitor webhook_queue table
   → Check email delivery

EOF

echo -e "\n${GREEN}🎯 Diagnostic Complete!${NC}"
echo "Check the output above for any issues found."
echo "Run this script again after making fixes."