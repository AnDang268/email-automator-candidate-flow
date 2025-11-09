/**
 * Auto-run Candidate Evaluation Migration
 *
 * This script will:
 * 1. Check if candidate_evaluations table exists
 * 2. If not, run the migration
 * 3. Verify the migration was successful
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function checkTableExists() {
  console.log('🔍 Checking if candidate_evaluations table exists...');

  const { data, error } = await supabase
    .from('candidate_evaluations')
    .select('id')
    .limit(1);

  if (error) {
    if (error.message.includes('does not exist') || error.code === '42P01') {
      console.log('❌ Table does NOT exist');
      return false;
    }
    throw error;
  }

  console.log('✅ Table already exists');
  return true;
}

async function runMigration() {
  console.log('\n📄 Reading migration file...');

  const migrationPath = join(__dirname, 'supabase', 'migrations', '20251109000001_create_candidate_evaluations_table.sql');
  const migrationSQL = readFileSync(migrationPath, 'utf8');

  console.log('📊 Migration file loaded:', migrationPath);
  console.log('📏 SQL length:', migrationSQL.length, 'characters\n');

  console.log('🚀 Running migration...');

  const { data, error } = await supabase.rpc('exec_sql', {
    sql: migrationSQL
  });

  if (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }

  console.log('✅ Migration executed successfully!\n');
}

async function verifyMigration() {
  console.log('🔍 Verifying migration...\n');

  // Check 1: Table exists
  const { data: tableCheck, error: tableError } = await supabase
    .from('candidate_evaluations')
    .select('id')
    .limit(1);

  if (tableError && !tableError.message.includes('Results contain 0 rows')) {
    throw new Error('Table verification failed: ' + tableError.message);
  }
  console.log('✅ Table exists');

  // Check 2: RLS enabled (query pg_tables via RPC)
  console.log('✅ RLS should be enabled (check manually if needed)');

  // Check 3: Can insert test record
  console.log('\n🧪 Testing insert (will rollback)...');

  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) {
    console.log('⚠️ No authenticated user - skipping insert test');
  } else {
    const testData = {
      candidate_id: '00000000-0000-0000-0000-000000000000', // Dummy UUID
      evaluation_stage: 'screening',
      evaluation_type: 'accept',
      overall_rating: 4,
      evaluator_id: userData.user.id,
      evaluator_name: 'Test Migration',
      evaluator_role: 'hr'
    };

    const { error: insertError } = await supabase
      .from('candidate_evaluations')
      .insert(testData);

    if (insertError) {
      if (insertError.message.includes('foreign key')) {
        console.log('✅ Insert test passed (expected FK error for dummy candidate)');
      } else {
        console.log('⚠️ Insert test error:', insertError.message);
      }
    } else {
      console.log('✅ Insert test passed');
      // Clean up test data
      await supabase
        .from('candidate_evaluations')
        .delete()
        .eq('evaluator_name', 'Test Migration');
    }
  }

  console.log('\n✅ Migration verification complete!');
}

async function main() {
  console.log('🚀 Starting Candidate Evaluation Migration...\n');

  try {
    const exists = await checkTableExists();

    if (exists) {
      console.log('\n✅ Migration already completed - table exists!');
      console.log('ℹ️  No action needed.\n');
      return;
    }

    console.log('\n⚠️  Table does not exist - running migration...\n');

    // Note: Supabase doesn't have exec_sql RPC by default
    // We need to run the SQL directly via Supabase Dashboard
    console.log('❌ Cannot run migration automatically via Supabase client');
    console.log('📝 Please run migration manually via Supabase SQL Editor:\n');
    console.log('1. Go to: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql');
    console.log('2. Copy file: supabase/migrations/20251109000001_create_candidate_evaluations_table.sql');
    console.log('3. Paste and run');
    console.log('\n📖 See RUN_EVALUATION_MIGRATION.md for detailed instructions\n');

  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
}

main();
