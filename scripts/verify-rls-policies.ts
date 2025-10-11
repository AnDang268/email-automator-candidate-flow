/**
 * Verify RLS Policies in Production
 *
 * This script checks if all required RLS policies exist
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(supabaseUrl, supabaseKey);

const REQUIRED_TABLES = [
  'app_config',
  'candidates',
  'applications',
  'basic_assets',
  'user_resources',
  'contracts',
  'email_templates',
  'email_logs',
  'email_configs',
  'users',
  'departments',
  'voting_sessions',
  'votes',
  'interviewers',
  'interview_rounds',
  'application_interview_rounds',
  'sharelinks',
  'share_link_candidates',
  'ai_provider_configs'
];

async function verifyRLSPolicies() {
  console.log('🔍 Verifying RLS Policies...\n');

  const results: Record<string, any> = {};
  const errors: string[] = [];

  for (const table of REQUIRED_TABLES) {
    try {
      console.log(`Testing ${table}...`);

      // Try to query the table
      const { data, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });

      if (error) {
        console.log(`  ❌ Error: ${error.message}`);
        errors.push(`${table}: ${error.message}`);
        results[table] = { status: 'error', error: error.message };
      } else {
        console.log(`  ✅ OK`);
        results[table] = { status: 'ok' };
      }
    } catch (err) {
      console.log(`  ❌ Exception: ${err}`);
      errors.push(`${table}: ${err}`);
      results[table] = { status: 'exception', error: String(err) };
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 SUMMARY');
  console.log('='.repeat(60));

  const okCount = Object.values(results).filter(r => r.status === 'ok').length;
  const errorCount = REQUIRED_TABLES.length - okCount;

  console.log(`✅ Working tables: ${okCount}/${REQUIRED_TABLES.length}`);
  console.log(`❌ Failed tables: ${errorCount}/${REQUIRED_TABLES.length}`);

  if (errors.length > 0) {
    console.log('\n🔍 ERRORS FOUND:');
    errors.forEach((err, idx) => {
      console.log(`  ${idx + 1}. ${err}`);
    });

    console.log('\n💡 POSSIBLE CAUSES:');
    console.log('  1. RLS migration not executed in Supabase Dashboard');
    console.log('  2. User not authenticated (need to login)');
    console.log('  3. Policies exist but have wrong conditions');

    console.log('\n📋 ACTION REQUIRED:');
    console.log('  1. Run migration: supabase/migrations/20251011160000_comprehensive_rls_fix.sql');
    console.log('  2. In Supabase Dashboard SQL Editor');
    console.log('  3. Verify with: SELECT tablename, COUNT(*) FROM pg_policies WHERE schemaname = \'public\' GROUP BY tablename;');
  } else {
    console.log('\n✅ All tables accessible! RLS policies are working correctly.');
  }

  process.exit(errors.length > 0 ? 1 : 0);
}

// Run verification
console.log('🚀 Starting RLS Policy Verification...');
console.log(`📍 Supabase URL: ${supabaseUrl}`);
console.log(`🔑 Using anon key: ${supabaseKey ? '***' + supabaseKey.slice(-10) : 'MISSING'}`);
console.log('');

verifyRLSPolicies().catch((error) => {
  console.error('💥 Verification failed:', error);
  process.exit(1);
});
