/**
 * Check all RLS policies on app_config table
 */

import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function checkRLSPolicies() {
  console.log('🔍 Checking RLS policies on app_config table...\n');

  try {
    // Query pg_policies view
    const { data, error } = await supabase.rpc('exec_sql', {
      sql_query: `
        SELECT
          schemaname,
          tablename,
          policyname,
          permissive,
          roles::text as roles,
          cmd,
          qual::text as using_expression,
          with_check::text as with_check_expression
        FROM pg_policies
        WHERE tablename = 'app_config'
        ORDER BY policyname;
      `
    });

    if (error) {
      console.error('❌ Error querying policies:', error);
      return;
    }

    if (!data || data.length === 0) {
      console.log('⚠️  No policies found for app_config table');
      console.log('   RLS might be disabled or policies not created');
      return;
    }

    console.log(`📋 Found ${data.length} RLS policies:\n`);

    data.forEach((policy: any, index: number) => {
      console.log(`${index + 1}. Policy: ${policy.policyname}`);
      console.log(`   Roles: ${policy.roles}`);
      console.log(`   Command: ${policy.cmd}`);
      console.log(`   Permissive: ${policy.permissive}`);
      console.log(`   USING: ${policy.using_expression || 'N/A'}`);
      console.log(`   WITH CHECK: ${policy.with_check_expression || 'N/A'}`);
      console.log('');
    });

    // Check if ANON role has SELECT permission
    const anonPolicy = data.find((p: any) =>
      p.roles.includes('anon') && p.cmd === 'SELECT'
    );

    if (anonPolicy) {
      console.log('✅ ANON role has SELECT policy');
      console.log(`   Policy: ${anonPolicy.policyname}`);
      console.log(`   Condition: ${anonPolicy.using_expression}`);
    } else {
      console.log('❌ NO SELECT policy found for ANON role');
      console.log('   This is why the UI cannot load AI providers');
    }

  } catch (error: any) {
    console.error('❌ Error:', error.message);
  }
}

checkRLSPolicies().catch(console.error);
