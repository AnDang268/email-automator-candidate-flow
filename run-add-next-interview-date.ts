/**
 * Auto-run migration: Add next_interview_date column
 */

import { readFileSync } from 'fs';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

async function runMigration() {
  console.log('📄 Reading migration file...');

  const migrationSQL = readFileSync(
    'supabase/migrations/20251109000002_add_next_interview_date.sql',
    'utf8'
  );

  console.log(`✅ Loaded migration SQL\n`);
  console.log('🚀 Executing migration...\n');

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

  try {
    const { data, error } = await supabase.rpc('exec_sql', {
      sql: migrationSQL
    });

    if (error) {
      console.error('❌ Migration failed:', error);
      throw error;
    }

    console.log('✅ Migration successful!');
    console.log('Result:', data);

    // Verify column exists
    const { data: verifyData, error: verifyError } = await supabase
      .from('candidate_evaluations')
      .select('next_interview_date')
      .limit(1);

    if (verifyError && !verifyError.message.includes('0 rows')) {
      console.error('⚠️ Verification warning:', verifyError);
    } else {
      console.log('\n✅ Verification: next_interview_date column exists!');
    }

  } catch (err) {
    console.error('\n❌ Error:', err);
    console.log('\n📝 Please run migration manually:');
    console.log('1. Go to: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql');
    console.log('2. Copy: supabase/migrations/20251109000002_add_next_interview_date.sql');
    console.log('3. Paste and Run');
    process.exit(1);
  }
}

runMigration();
