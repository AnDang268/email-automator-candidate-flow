/**
 * Check current state of AI configs and RLS policies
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

async function checkState() {
  console.log('🔍 Checking Current State...\n');

  // Check with SERVICE ROLE (bypasses RLS)
  console.log('1️⃣ Checking with SERVICE ROLE KEY...');
  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

  const { data: adminData, error: adminError, count: adminCount } = await supabaseAdmin
    .from('app_config')
    .select('key, value, category, is_active', { count: 'exact' })
    .like('key', 'ai.providers.%')
    .eq('is_active', true);

  if (adminError) {
    console.log('❌ Admin error:', adminError.message);
  } else {
    console.log(`✅ SERVICE ROLE sees ${adminCount} AI configs`);
    if (adminData && adminData.length > 0) {
      const providers = new Set<string>();
      adminData.forEach(row => {
        const providerId = row.key.split('.')[2];
        providers.add(providerId);
      });
      console.log(`   Providers: ${Array.from(providers).join(', ')}`);
      console.log(`   Sample configs:`);
      adminData.slice(0, 5).forEach(row => {
        console.log(`   - ${row.key} = ${row.value} (category: ${row.category}, active: ${row.is_active})`);
      });
    }
  }

  // Check with ANON KEY (respects RLS)
  console.log('\n2️⃣ Checking with ANON KEY...');
  const supabaseAnon = createClient(supabaseUrl, anonKey);

  const { data: anonData, error: anonError, count: anonCount } = await supabaseAnon
    .from('app_config')
    .select('key, value, category, is_active', { count: 'exact' })
    .like('key', 'ai.providers.%');

  if (anonError) {
    console.log('❌ ANON error:', anonError.message);
    console.log('   Code:', anonError.code);
    console.log('   Details:', anonError.details);
  } else {
    console.log(`${anonCount && anonCount > 0 ? '✅' : '❌'} ANON sees ${anonCount} AI configs`);
    if (anonData && anonData.length > 0) {
      console.log(`   Sample configs:`);
      anonData.slice(0, 5).forEach(row => {
        console.log(`   - ${row.key}`);
      });
    } else {
      console.log('   ⚠️  RLS is blocking ANON access!');
    }
  }

  // Try different filters with ANON
  console.log('\n3️⃣ Testing ANON with different filters...');

  const tests = [
    { name: 'All app_config', filter: {} },
    { name: 'is_active = true', filter: { is_active: true } },
    { name: 'category = ai', filter: { category: 'ai' } },
    { name: 'category = ai + active', filter: { category: 'ai', is_active: true } },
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
      console.log(`   ❌ ${test.name}: ${error.message}`);
    } else {
      console.log(`   ${count && count > 0 ? '✅' : '⚠️ '} ${test.name}: ${count || 0} rows`);
    }
  }

  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('📋 DIAGNOSIS');
  console.log('═══════════════════════════════════════════════════════════');

  if (adminCount && adminCount > 0) {
    console.log('✅ Data EXISTS in database (SERVICE ROLE can see it)');
  } else {
    console.log('❌ NO DATA in database - need to initialize providers');
  }

  if (anonCount && anonCount > 0) {
    console.log('✅ RLS policy is WORKING (ANON can read AI configs)');
  } else {
    console.log('❌ RLS policy is BLOCKING (ANON cannot read AI configs)');
    console.log('');
    console.log('🔧 REQUIRED FIX:');
    console.log('   Run fix-rls-direct.sql in Supabase Dashboard → SQL Editor');
  }

  console.log('');
}

checkState().catch(console.error);
