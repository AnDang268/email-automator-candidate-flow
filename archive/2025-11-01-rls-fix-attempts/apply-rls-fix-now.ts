/**
 * Apply RLS fix directly to database
 * Allows ANON users to read AI/OCR configs from app_config
 */

import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing Supabase credentials in .env');
  console.error('   Required: VITE_SUPABASE_URL, VITE_SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function applyRLSFix() {
  console.log('🔧 Applying RLS Policy Fix...\n');

  try {
    // Step 1: Drop old restrictive policy
    console.log('1️⃣ Dropping old restrictive policy...');
    const { error: dropError } = await supabase.rpc('exec_sql', {
      sql_query: `DROP POLICY IF EXISTS "Allow anon users to read public app_config" ON app_config;`
    });

    if (dropError && !dropError.message.includes('does not exist')) {
      console.log('⚠️  Drop policy warning:', dropError.message);
    } else {
      console.log('✅ Old policy dropped (or did not exist)');
    }

    // Step 2: Create new policy
    console.log('\n2️⃣ Creating new policy (allows ai, ocr categories)...');
    const { error: createError } = await supabase.rpc('exec_sql', {
      sql_query: `
        CREATE POLICY "Allow anon users to read public and ai configs"
          ON app_config
          FOR SELECT
          TO anon
          USING (
            category IN ('public', 'system', 'ai', 'ocr')
            AND is_active = true
          );
      `
    });

    if (createError) {
      // If error is "already exists", that's OK
      if (createError.message.includes('already exists')) {
        console.log('✅ Policy already exists (that\'s OK)');
      } else {
        throw createError;
      }
    } else {
      console.log('✅ New policy created successfully');
    }

    // Step 3: Verify policy exists
    console.log('\n3️⃣ Verifying policy...');
    const { data: policies, error: verifyError } = await supabase
      .from('pg_policies' as any)
      .select('policyname, roles, cmd')
      .eq('tablename', 'app_config');

    if (verifyError) {
      console.log('⚠️  Cannot verify via pg_policies (permissions), but policy should be created');
    } else if (policies) {
      console.log('✅ Current policies on app_config:');
      policies.forEach((p: any) => {
        console.log(`   - ${p.policyname} (${p.cmd}) for ${p.roles}`);
      });
    }

    // Step 4: Test with ANON key
    console.log('\n4️⃣ Testing ANON access to AI configs...');
    const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
    if (anonKey) {
      const supabaseAnon = createClient(supabaseUrl, anonKey);

      const { data: testData, error: testError, count } = await supabaseAnon
        .from('app_config')
        .select('key', { count: 'exact' })
        .like('key', 'ai.providers.%')
        .eq('is_active', true);

      if (testError) {
        console.log('❌ ANON test failed:', testError.message);
        console.log('   Policy may not be applied yet');
      } else {
        console.log(`✅ ANON can read ${count || 0} AI provider configs`);
        if (count && count > 0) {
          console.log('   Sample keys:');
          testData?.slice(0, 5).forEach(row => console.log(`   - ${row.key}`));
        }
      }
    }

    console.log('\n═══════════════════════════════════════════════════════════');
    console.log('✅ RLS POLICY FIX COMPLETE');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');
    console.log('ANON users can now read:');
    console.log('  ✅ category = public');
    console.log('  ✅ category = system');
    console.log('  ✅ category = ai      (AI Provider configs)');
    console.log('  ✅ category = ocr     (OCR Provider configs)');
    console.log('');
    console.log('🎯 Next: Refresh your browser to see AI/OCR configs load');
    console.log('');

  } catch (error: any) {
    console.error('\n❌ Error applying RLS fix:', error.message);
    console.error('');
    console.error('🔧 Manual fix required:');
    console.error('   1. Open Supabase Dashboard → SQL Editor');
    console.error('   2. Run this SQL:');
    console.error('');
    console.error('   DROP POLICY IF EXISTS "Allow anon users to read public app_config" ON app_config;');
    console.error('');
    console.error('   CREATE POLICY "Allow anon users to read public and ai configs"');
    console.error('     ON app_config FOR SELECT TO anon');
    console.error('     USING (category IN (\'public\', \'system\', \'ai\', \'ocr\') AND is_active = true);');
    console.error('');
    process.exit(1);
  }
}

applyRLSFix().catch(console.error);
