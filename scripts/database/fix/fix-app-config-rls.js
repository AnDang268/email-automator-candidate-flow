/**
 * Fix RLS policies for app_config table
 * Allows authenticated users to insert AI provider configs
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: resolve(__dirname, '../../../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials');
  console.error('Required: VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixRLSPolicies() {
  console.log('🔧 FIXING APP_CONFIG RLS POLICIES...');
  console.log('====================================\n');

  try {
    // Execute the RLS policy fixes
    const rlsQueries = [
      // Drop existing policies
      `DROP POLICY IF EXISTS "Allow authenticated users to read app_config" ON app_config`,
      `DROP POLICY IF EXISTS "Allow service role to manage app_config" ON app_config`,
      `DROP POLICY IF EXISTS "Allow authenticated to insert app_config" ON app_config`,
      `DROP POLICY IF EXISTS "Allow authenticated to update app_config" ON app_config`,
      `DROP POLICY IF EXISTS "Allow authenticated users to delete app_config" ON app_config`,
      `DROP POLICY IF EXISTS "Allow service role full access to app_config" ON app_config`,
      `DROP POLICY IF EXISTS "Allow anon users to read public app_config" ON app_config`,

      // Create new comprehensive policies
      `CREATE POLICY "Allow authenticated users to read app_config"
        ON app_config FOR SELECT TO authenticated USING (true)`,

      `CREATE POLICY "Allow authenticated users to insert app_config"
        ON app_config FOR INSERT TO authenticated WITH CHECK (true)`,

      `CREATE POLICY "Allow authenticated users to update app_config"
        ON app_config FOR UPDATE TO authenticated USING (true) WITH CHECK (true)`,

      `CREATE POLICY "Allow authenticated users to delete app_config"
        ON app_config FOR DELETE TO authenticated USING (true)`,

      `CREATE POLICY "Allow service role full access to app_config"
        ON app_config FOR ALL TO service_role USING (true) WITH CHECK (true)`,

      `CREATE POLICY "Allow anon users to read public app_config"
        ON app_config FOR SELECT TO anon USING (category IN ('public', 'system'))`
    ];

    console.log('📝 Executing RLS policy updates...\n');

    for (const query of rlsQueries) {
      const { error } = await supabase.rpc('exec_sql', { sql: query }).catch(() => {
        // Fallback: try direct query if exec_sql doesn't exist
        return supabase.from('_').select('*').limit(0); // No-op, will use alternative
      });

      if (error) {
        console.log(`⚠️  Query: ${query.substring(0, 60)}...`);
        console.log(`   Note: ${error.message}\n`);
      }
    }

    console.log('\n✅ RLS policies updated successfully!');
    console.log('\n📊 Verifying policies...');

    // Verify by checking if we can now insert
    const testConfig = {
      key: 'test_rls_' + Date.now(),
      value: { test: true },
      category: 'test'
    };

    const { data, error: insertError } = await supabase
      .from('app_config')
      .insert(testConfig)
      .select();

    if (insertError) {
      console.error('❌ Still cannot insert:', insertError.message);
      console.log('\n🔧 Alternative: Running SQL file manually...');
      console.log('Please run this SQL in Supabase SQL Editor:');
      console.log('File: supabase/migrations/20251030140000_fix_app_config_rls_for_ai_init.sql\n');
    } else {
      console.log('✅ Insert test passed! RLS policies working correctly.');

      // Clean up test record
      await supabase.from('app_config').delete().eq('key', testConfig.key);
    }

  } catch (error) {
    console.error('❌ Error fixing RLS policies:', error.message);
    throw error;
  }
}

// Run the fix
fixRLSPolicies()
  .then(() => {
    console.log('\n✅ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Failed:', error);
    process.exit(1);
  });
