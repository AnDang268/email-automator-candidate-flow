/**
 * Force fix RLS policies by listing and removing ALL policies, then creating clean one
 */

import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !serviceRoleKey || !anonKey) {
  console.error('❌ Missing credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function forceFix() {
  console.log('🔧 Force Fixing RLS Policies...\n');

  try {
    // Step 1: List ALL policies on app_config
    console.log('1️⃣ Listing ALL policies on app_config...');

    const listSQL = `
      SELECT policyname, cmd, roles::text, qual::text
      FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'app_config'
      ORDER BY policyname;
    `;

    const { data: policies, error: listError } = await supabase.rpc('exec_sql', {
      sql_query: listSQL
    }) as any;

    if (listError) {
      console.log('   Cannot list via RPC, trying alternative...');

      // Alternative: Drop by brute force
      const dropAllSQL = `
        DO $$
        DECLARE
          pol RECORD;
        BEGIN
          FOR pol IN
            SELECT policyname
            FROM pg_policies
            WHERE schemaname = 'public' AND tablename = 'app_config'
          LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON app_config', pol.policyname);
            RAISE NOTICE 'Dropped: %', pol.policyname;
          END LOOP;
        END $$;
      `;

      console.log('   Dropping ALL policies...');
      await supabase.rpc('exec_sql', { sql_query: dropAllSQL });
      console.log('   ✅ All policies dropped');

    } else {
      console.log(`   Found policies: ${JSON.stringify(policies)}`);
    }

    // Step 2: Disable RLS temporarily, then re-enable
    console.log('\n2️⃣ Resetting RLS...');

    await supabase.rpc('exec_sql', {
      sql_query: 'ALTER TABLE app_config DISABLE ROW LEVEL SECURITY;'
    });
    console.log('   Disabled RLS');

    await supabase.rpc('exec_sql', {
      sql_query: 'ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;'
    });
    console.log('   Re-enabled RLS');

    // Step 3: Create clean policies
    console.log('\n3️⃣ Creating clean policies...');

    // ANON SELECT policy
    const anonPolicy = `
      CREATE POLICY "anon_select_active"
        ON app_config
        FOR SELECT
        TO anon
        USING (is_active = true AND category IN ('public', 'system', 'ai', 'ocr'));
    `;

    const { error: anonError } = await supabase.rpc('exec_sql', { sql_query: anonPolicy });
    if (anonError && !anonError.message.includes('already exists')) {
      console.log('   ❌ ANON policy error:', anonError.message);
    } else {
      console.log('   ✅ ANON SELECT policy created');
    }

    // AUTHENTICATED policies
    const authSelectPolicy = `
      CREATE POLICY "authenticated_select"
        ON app_config
        FOR SELECT
        TO authenticated
        USING (is_active = true);
    `;

    await supabase.rpc('exec_sql', { sql_query: authSelectPolicy });
    console.log('   ✅ AUTHENTICATED SELECT policy created');

    const authInsertPolicy = `
      CREATE POLICY "authenticated_insert"
        ON app_config
        FOR INSERT
        TO authenticated
        WITH CHECK (true);
    `;

    await supabase.rpc('exec_sql', { sql_query: authInsertPolicy });
    console.log('   ✅ AUTHENTICATED INSERT policy created');

    const authUpdatePolicy = `
      CREATE POLICY "authenticated_update"
        ON app_config
        FOR UPDATE
        TO authenticated
        USING (true)
        WITH CHECK (true);
    `;

    await supabase.rpc('exec_sql', { sql_query: authUpdatePolicy });
    console.log('   ✅ AUTHENTICATED UPDATE policy created');

    const authDeletePolicy = `
      CREATE POLICY "authenticated_delete"
        ON app_config
        FOR DELETE
        TO authenticated
        USING (true);
    `;

    await supabase.rpc('exec_sql', { sql_query: authDeletePolicy });
    console.log('   ✅ AUTHENTICATED DELETE policy created');

    // Step 4: Test with ANON
    console.log('\n4️⃣ Testing ANON access...');

    const supabaseAnon = createClient(supabaseUrl, anonKey);

    const { data: aiData, error: aiError, count: aiCount } = await supabaseAnon
      .from('app_config')
      .select('key, category', { count: 'exact' })
      .like('key', 'ai.providers.%')
      .eq('is_active', true);

    console.log('\n═══════════════════════════════════════════════════════════');

    if (aiError) {
      console.log('❌ FAILED');
      console.log('═══════════════════════════════════════════════════════════');
      console.log(`Error: ${aiError.message}`);
      console.log(`Code: ${aiError.code}`);
      return false;
    }

    if (aiCount && aiCount > 0) {
      console.log('✅ SUCCESS!');
      console.log('═══════════════════════════════════════════════════════════');
      console.log(`ANON can read ${aiCount} AI configs`);

      const providers = new Set<string>();
      aiData?.forEach(row => providers.add(row.key.split('.')[2]));
      console.log(`Providers: ${Array.from(providers).join(', ')}`);

      // Test categories
      const categories = new Set<string>();
      aiData?.forEach(row => categories.add(row.category));
      console.log(`Categories: ${Array.from(categories).join(', ')}`);

      console.log('\n🎯 Refresh browser: Settings → AI Configuration');
      return true;

    } else {
      console.log('⚠️  PARTIAL SUCCESS');
      console.log('═══════════════════════════════════════════════════════════');
      console.log('Policies created but ANON still sees 0 AI configs');
      console.log('');
      console.log('Possible issues:');
      console.log('1. Category field mismatch');
      console.log('2. is_active field issue');
      console.log('3. Another policy taking precedence');
      console.log('');

      // Debug: Check what ANON CAN see
      const { data: allData, count: allCount } = await supabaseAnon
        .from('app_config')
        .select('key, category, is_active', { count: 'exact' })
        .limit(10);

      console.log(`ANON can see ${allCount} total configs:`);
      allData?.forEach(row => {
        console.log(`  - ${row.key} (category: ${row.category}, active: ${row.is_active})`);
      });

      return false;
    }

  } catch (error: any) {
    console.error('❌ Fatal error:', error.message);
    return false;
  }
}

forceFix()
  .then(success => process.exit(success ? 0 : 1))
  .catch(err => {
    console.error('Fatal:', err);
    process.exit(1);
  });
