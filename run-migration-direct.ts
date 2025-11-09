/**
 * Run migration directly via Supabase REST API
 */

import { readFileSync } from 'fs';
import { join } from 'path';

const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

async function runMigration() {
  console.log('📄 Reading migration file...');

  const migrationSQL = readFileSync(
    join(process.cwd(), 'supabase', 'migrations', '20251109000001_create_candidate_evaluations_table.sql'),
    'utf8'
  );

  console.log(`✅ Loaded ${migrationSQL.length} characters of SQL\n`);

  console.log('🚀 Executing migration via Supabase REST API...\n');

  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify({
      query: migrationSQL
    })
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('❌ Migration failed:');
    console.error(error);
    throw new Error(`HTTP ${response.status}: ${error}`);
  }

  const result = await response.json();
  console.log('✅ Migration successful!');
  console.log('Result:', result);
}

runMigration().catch(err => {
  console.error('\n❌ Error:', err.message);
  console.log('\n📝 Please run migration manually:');
  console.log('1. Go to: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql');
  console.log('2. Copy: supabase/migrations/20251109000001_create_candidate_evaluations_table.sql');
  console.log('3. Paste and Run');
  process.exit(1);
});
