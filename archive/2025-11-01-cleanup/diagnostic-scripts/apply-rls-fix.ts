/**
 * Apply RLS fix for app_config table
 * Allows ANON users to read AI provider configs
 */

import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing credentials');
  console.error('Required: VITE_SUPABASE_URL and VITE_SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function applyRLSFix() {
  console.log('🔧 Applying RLS fix for app_config table...\n');

  try {
    // Step 1: Drop old restrictive policy
    console.log('1️⃣ Dropping old restrictive policy...');
    const { error: dropError } = await supabase.rpc('exec_sql', {
      sql_query: `DROP POLICY IF EXISTS "Allow anon users to read public app_config" ON app_config;`
    });

    if (dropError) {
      console.log('   ⚠️  Could not drop old policy (might not exist):', dropError.message);
    } else {
      console.log('   ✅ Old policy dropped');
    }

    // Step 2: Create new permissive policy
    console.log('\n2️⃣ Creating new permissive policy for ANON users...');
    const createPolicySQL = `
      CREATE POLICY "Allow anon users to read public and ai configs"
        ON app_config
        FOR SELECT
        TO anon
        USING (
          category IN ('public', 'system', 'ai')
          AND is_active = true
        );
    `;

    const { error: createError } = await supabase.rpc('exec_sql', {
      sql_query: createPolicySQL
    });

    if (createError) {
      console.log('   ❌ Error creating policy:', createError.message);
      throw createError;
    }

    console.log('   ✅ New policy created successfully');

    // Step 3: Verify by reading AI configs with ANON key
    console.log('\n3️⃣ Verifying with ANON key...');

    const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
    if (!anonKey) {
      console.log('   ⚠️  Cannot verify - ANON key not found');
    } else {
      const supabaseAnon = createClient(supabaseUrl, anonKey);
      const { data, error, count } = await supabaseAnon
        .from('app_config')
        .select('key', { count: 'exact' })
        .like('key', 'ai.providers.%')
        .eq('is_active', true);

      if (error) {
        console.log('   ❌ Verification failed:', error.message);
      } else {
        console.log(`   ✅ ANON can now read ${count || 0} AI provider configs`);
        if (data && data.length > 0) {
          console.log('   📋 Sample keys:');
          data.slice(0, 5).forEach(row => {
            console.log(`      - ${row.key}`);
          });
        }
      }
    }

    console.log('\n✅ RLS fix applied successfully!');
    console.log('📌 Now refresh your browser to see AI providers load');

  } catch (error: any) {
    console.error('\n❌ Failed to apply RLS fix:', error.message);
    process.exit(1);
  }
}

applyRLSFix().catch(error => {
  console.error('❌ Script error:', error);
  process.exit(1);
});
