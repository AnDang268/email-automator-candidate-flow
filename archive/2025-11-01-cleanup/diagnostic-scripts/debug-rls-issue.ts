/**
 * Debug RLS issue - why ANON can't read AI configs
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

async function debugRLS() {
  console.log('🔍 Debugging RLS Issue...\n');

  // Test with SERVICE ROLE (bypasses RLS)
  console.log('1️⃣ Testing with SERVICE ROLE KEY (should see all)...');
  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

  const { data: adminData, error: adminError } = await supabaseAdmin
    .from('app_config')
    .select('key, category, is_active, is_public')
    .like('key', 'ai.providers.gemini.%')
    .limit(5);

  if (adminError) {
    console.log('❌ Admin error:', adminError.message);
  } else {
    console.log(`✅ SERVICE ROLE can read ${adminData?.length || 0} rows`);
    adminData?.forEach(row => {
      console.log(`   ${row.key}:`);
      console.log(`      category: ${row.category}`);
      console.log(`      is_active: ${row.is_active}`);
      console.log(`      is_public: ${row.is_public}`);
    });
  }

  console.log('\n2️⃣ Testing with ANON KEY (respects RLS)...');
  const supabaseAnon = createClient(supabaseUrl, anonKey);

  const { data: anonData, error: anonError } = await supabaseAnon
    .from('app_config')
    .select('key, category, is_active')
    .like('key', 'ai.providers.gemini.%')
    .limit(5);

  if (anonError) {
    console.log('❌ ANON error:', anonError.message);
    console.log('   Code:', anonError.code);
    console.log('   Details:', anonError.details);
    console.log('   Hint:', anonError.hint);
  } else {
    console.log(`✅ ANON can read ${anonData?.length || 0} rows`);
    if (anonData && anonData.length > 0) {
      anonData.forEach(row => {
        console.log(`   ${row.key} (category: ${row.category}, active: ${row.is_active})`);
      });
    } else {
      console.log('   ⚠️  ANON sees 0 rows - RLS is blocking!');
    }
  }

  // Test different filters
  console.log('\n3️⃣ Testing ANON with different filters...');

  const tests = [
    { name: 'All app_config', filter: {} },
    { name: 'Category = ai', filter: { category: 'ai' } },
    { name: 'is_active = true', filter: { is_active: true } },
    { name: 'Both filters', filter: { category: 'ai', is_active: true } },
  ];

  for (const test of tests) {
    let query = supabaseAnon.from('app_config').select('key', { count: 'exact', head: true });

    if (test.filter.category) {
      query = query.eq('category', test.filter.category);
    }
    if (test.filter.is_active !== undefined) {
      query = query.eq('is_active', test.filter.is_active);
    }

    const { count, error } = await query;

    if (error) {
      console.log(`   ❌ ${test.name}: Error - ${error.message}`);
    } else {
      console.log(`   ${count && count > 0 ? '✅' : '⚠️ '} ${test.name}: ${count || 0} rows`);
    }
  }

  // Check RLS policies
  console.log('\n4️⃣ Checking RLS policies on app_config...');
  const { data: policies } = await supabaseAdmin
    .rpc('exec_sql', {
      sql_query: `
        SELECT policyname, roles::text, cmd
        FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'app_config'
        ORDER BY policyname;
      `
    })
    .catch(() => ({ data: null }));

  if (policies) {
    console.log('   Policies found (via RPC)');
  } else {
    console.log('   ⚠️  Cannot query pg_policies (might need different approach)');
  }

  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('📋 DIAGNOSIS:');
  console.log('═══════════════════════════════════════════════════════════');

  if (anonData && anonData.length > 0) {
    console.log('✅ ANON can read AI configs - RLS is working correctly!');
  } else {
    console.log('❌ ANON CANNOT read AI configs');
    console.log('');
    console.log('Possible causes:');
    console.log('1. RLS policy not applied correctly');
    console.log('2. Policy condition not matching (category, is_active, etc.)');
    console.log('3. Another policy taking precedence');
    console.log('4. Table-level permissions issue');
    console.log('');
    console.log('Recommended fix:');
    console.log('Go to Supabase Dashboard → Authentication → Policies → app_config');
    console.log('Create policy for ANON role:');
    console.log('  SELECT: category IN (\'public\', \'system\', \'ai\', \'ocr\') AND is_active = true');
  }
}

debugRLS().catch(console.error);
