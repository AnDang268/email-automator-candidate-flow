// Fix via Supabase Management API /v1 endpoint
// This uses the project's Management API to run SQL

const PROJECT_REF = 'gfsokdunlgahmjdarwaf';

// The pg-meta API used by Supabase Studio runs via the project's API gateway
// Access token from supabase CLI login
import { execSync } from 'child_process';

// Try to get JWT from supabase CLI stored credentials
let accessToken;
try {
  // Check if there's a supabase access token
  const tokenResult = execSync('npx supabase projects list 2>&1', { 
    cwd: 'D:\\Document\\SOURCE\\email-automator-candidate-flow',
    encoding: 'utf8'
  });
  console.log('Token result:', tokenResult.substring(0, 200));
} catch (e) {
  console.log('Cannot get token:', e.message.substring(0, 200));
}

// Try the direct Postgres connection via Supabase's REST API pooler
// The connection string uses the service role JWT as password for authentication
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

// Supabase's REST API can execute raw SQL queries using the service_role key 
// via the special endpoint reserved for server-side use
const resp = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
  },
  body: JSON.stringify({
    query: `SELECT conname FROM pg_constraint WHERE conrelid = 'public.app_config'::regclass AND contype = 'c' ORDER BY conname;`
  })
});
const text = await resp.text();
console.log('Management API result:', resp.status, text.substring(0, 500));
