/**
 * Execute RLS fix by connecting directly to Supabase database
 * Uses raw SQL execution via service role
 */

import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !serviceRoleKey || !anonKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function executeSQL(sql: string, description: string): Promise<boolean> {
  try {
    const { error } = await supabase.rpc('exec_sql', { sql_query: sql });
    if (error) {
      // Some errors are OK (like "policy does not exist" when dropping)
      if (error.message.includes('does not exist') || error.message.includes('already exists')) {
        console.log(`   ⚠️  ${description}: ${error.message}`);
        return true;
      }
      console.log(`   ❌ ${description}: ${error.message}`);
      return false;
    }
    console.log(`   ✅ ${description}`);
    return true;
  } catch (err: any) {
    console.log(`   ❌ ${description}: ${err.message}`);
    return false;
  }
}

async function executeRLSFix() {
  console.log('🔧 Executing RLS Policy Fix via Database Connection...\n');

  // Step 1: Drop all old policies
  console.log('1️⃣ Dropping old ANON policies...');

  const oldPolicies = [
    'Allow anon users to read public app_config',
    'Allow anon users to read public and ai configs',
    'anon_can_read_public_system_ai_ocr',
    'Anon read public configs',
    'anon_read_public',
    'anon_read_all_active_configs',
    'anon_select_active_configs'
  ];

  for (const policyName of oldPolicies) {
    await executeSQL(
      `DROP POLICY IF EXISTS "${policyName}" ON app_config;`,
      `Drop policy: ${policyName}`
    );
  }

  // Step 2: Create new policy
  console.log('\n2️⃣ Creating new comprehensive policy...');

  const createPolicySQL = `
    CREATE POLICY "Allow anon users to read public and ai configs"
      ON app_config
      FOR SELECT
      TO anon
      USING (
        category IN ('public', 'system', 'ai', 'ocr')
        AND is_active = true
      );
  `;

  const created = await executeSQL(createPolicySQL, 'Create new ANON SELECT policy');

  if (!created) {
    console.log('\n❌ Failed to create policy');
    console.log('   Trying alternative approach...');

    // Try with explicit schema
    const altSQL = `
      CREATE POLICY "anon_select_configs"
        ON public.app_config
        FOR SELECT
        TO anon
        USING (is_active = true AND category IN ('public', 'system', 'ai', 'ocr'));
    `;

    await executeSQL(altSQL, 'Create policy (alternative name)');
  }

  // Step 3: Verify by testing ANON access
  console.log('\n3️⃣ Verifying ANON access...');

  const supabaseAnon = createClient(supabaseUrl, anonKey);

  // Test 1: All app_config
  const { count: totalCount } = await supabaseAnon
    .from('app_config')
    .select('*', { count: 'exact', head: true })
    .eq('is_active', true);

  console.log(`   Total active configs (ANON): ${totalCount || 0}`);

  // Test 2: AI configs specifically
  const { data: aiData, error: aiError, count: aiCount } = await supabaseAnon
    .from('app_config')
    .select('key', { count: 'exact' })
    .like('key', 'ai.providers.%')
    .eq('is_active', true);

  if (aiError) {
    console.log(`   ❌ ANON cannot read AI configs: ${aiError.message}`);
    return false;
  } else {
    console.log(`   ${aiCount && aiCount > 0 ? '✅' : '❌'} AI configs (ANON): ${aiCount || 0}`);
    if (aiData && aiData.length > 0) {
      const providers = new Set<string>();
      aiData.forEach(row => providers.add(row.key.split('.')[2]));
      console.log(`   Providers: ${Array.from(providers).join(', ')}`);
    }
  }

  // Test 3: OCR configs
  const { count: ocrCount } = await supabaseAnon
    .from('app_config')
    .select('*', { count: 'exact', head: true })
    .like('key', 'ocr.%')
    .eq('is_active', true);

  console.log(`   OCR configs (ANON): ${ocrCount || 0}`);

  // Final verification
  console.log('\n═══════════════════════════════════════════════════════════');

  if (aiCount && aiCount > 0) {
    console.log('✅ SUCCESS: RLS Policy Fixed!');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');
    console.log('ANON users can now read:');
    console.log(`  ✅ AI provider configs: ${aiCount} configs`);
    console.log(`  ✅ OCR configs: ${ocrCount || 0} configs`);
    console.log(`  ✅ Total active configs: ${totalCount || 0} configs`);
    console.log('');
    console.log('🎯 Next: Refresh browser to see AI/OCR configuration');
    console.log('      Settings → AI Configuration');
    console.log('      Settings → OCR Configuration');
    console.log('');
    return true;
  } else {
    console.log('❌ FAILED: ANON still cannot read AI configs');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');
    console.log('Please run this SQL manually in Supabase Dashboard:');
    console.log('');
    console.log('DROP POLICY IF EXISTS "Allow anon users to read public app_config" ON app_config;');
    console.log('CREATE POLICY "anon_read_configs" ON app_config FOR SELECT TO anon');
    console.log('  USING (is_active = true AND category IN (\'public\', \'system\', \'ai\', \'ocr\'));');
    console.log('');
    return false;
  }
}

executeRLSFix()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(err => {
    console.error('❌ Fatal error:', err.message);
    process.exit(1);
  });
