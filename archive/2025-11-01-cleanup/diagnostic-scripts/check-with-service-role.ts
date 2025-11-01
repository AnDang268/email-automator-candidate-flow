/**
 * Check AI providers using SERVICE ROLE KEY (bypasses RLS)
 */

import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl) {
  console.error('❌ Missing VITE_SUPABASE_URL');
  process.exit(1);
}

async function checkWithDifferentKeys() {
  console.log('🔍 Checking AI Providers with different auth levels...\n');
  console.log('Supabase URL:', supabaseUrl);
  console.log('');

  // Test 1: With ANON key
  console.log('1️⃣ Testing with ANON KEY (normal user)...');
  if (anonKey) {
    const supabaseAnon = createClient(supabaseUrl, anonKey);
    const { data, error, count } = await supabaseAnon
      .from('app_config')
      .select('key, value, encrypted_value, is_active', { count: 'exact' })
      .like('key', 'ai.providers.%')
      .eq('is_active', true);

    if (error) {
      console.log('   ❌ Error:', error.message);
    } else {
      console.log(`   ✅ Found ${count || 0} rows`);
      if (data && data.length > 0) {
        data.slice(0, 3).forEach(row => {
          console.log(`      - ${row.key}`);
        });
        if (data.length > 3) console.log(`      ... and ${data.length - 3} more`);
      }
    }
  } else {
    console.log('   ⚠️  ANON KEY not found in .env');
  }

  console.log('');

  // Test 2: With SERVICE ROLE key
  console.log('2️⃣ Testing with SERVICE ROLE KEY (admin - bypasses RLS)...');
  if (serviceRoleKey) {
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const { data, error, count } = await supabaseAdmin
      .from('app_config')
      .select('key, value, encrypted_value, is_active', { count: 'exact' })
      .like('key', 'ai.providers.%');

    if (error) {
      console.log('   ❌ Error:', error.message);
    } else {
      console.log(`   ✅ Found ${count || 0} rows (including inactive)`);
      if (data && data.length > 0) {
        // Group by provider
        const providers = new Set<string>();
        data.forEach(row => {
          const parts = row.key.split('.');
          if (parts.length === 4) providers.add(parts[2]);
        });

        console.log(`   📊 Providers: ${Array.from(providers).join(', ')}`);
        console.log('');
        console.log('   Detailed breakdown:');

        data.forEach(row => {
          const val = row.encrypted_value ? '[ENCRYPTED]' : (row.value || 'null');
          const active = row.is_active ? '✅' : '❌';
          console.log(`      ${active} ${row.key} = ${val}`);
        });
      }
    }
  } else {
    console.log('   ⚠️  SERVICE ROLE KEY not found in .env');
    console.log('   💡 Add VITE_SUPABASE_SERVICE_ROLE_KEY to .env for admin access');
  }

  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('📋 Diagnosis:');
  console.log('═══════════════════════════════════════════════════════════');

  if (!serviceRoleKey) {
    console.log('⚠️  Cannot check with admin access - SERVICE_ROLE_KEY missing');
  } else if (count === 0) {
    console.log('❌ No AI provider configs in database');
    console.log('   → SQL INSERT you showed is from a DIFFERENT database');
    console.log('   → Need to run initialization on THIS database');
  } else {
    console.log('✅ Data exists in database!');
    console.log('   → If UI cannot load, check RLS policies');
    console.log('   → Check browser console for errors');
  }
}

checkWithDifferentKeys().catch(console.error);
