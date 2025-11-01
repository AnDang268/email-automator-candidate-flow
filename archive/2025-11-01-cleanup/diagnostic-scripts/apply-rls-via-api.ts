/**
 * Apply RLS fix directly via Supabase REST API
 * Uses service role key to execute SQL
 */

import * as dotenv from 'dotenv';
import fetch from 'node-fetch';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing credentials');
  process.exit(1);
}

async function applyRLSFix() {
  console.log('🔧 Applying RLS fix via Supabase API...\n');

  const sql = `
    -- Drop old policies
    DROP POLICY IF EXISTS "Allow anon users to read public app_config" ON app_config;
    DROP POLICY IF EXISTS "Allow anon users to read public and ai configs" ON app_config;
    DROP POLICY IF EXISTS "Anon read public configs" ON app_config;
    DROP POLICY IF EXISTS "anon_read_public" ON app_config;

    -- Create new comprehensive policy
    CREATE POLICY "anon_can_read_public_system_ai_ocr"
      ON app_config
      FOR SELECT
      TO anon
      USING (
        is_active = true
        AND category IN ('public', 'system', 'ai', 'ocr')
      );
  `;

  try {
    console.log('📝 Executing SQL via POST /rest/v1/rpc/exec_sql...');

    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': serviceRoleKey,
        'Authorization': `Bearer ${serviceRoleKey}`,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        sql_query: sql
      })
    });

    if (!response.ok) {
      const error = await response.text();
      console.log('❌ Error response:', error);

      // Try alternative: Direct query via REST API
      console.log('\n🔄 Trying alternative method: Direct SQL execution...');

      // Execute each statement separately
      const statements = [
        `DROP POLICY IF EXISTS "Allow anon users to read public app_config" ON app_config`,
        `DROP POLICY IF EXISTS "Allow anon users to read public and ai configs" ON app_config`,
        `CREATE POLICY "anon_can_read_public_system_ai_ocr" ON app_config FOR SELECT TO anon USING (is_active = true AND category = ANY(ARRAY['public'::text, 'system'::text, 'ai'::text, 'ocr'::text]))`
      ];

      for (let i = 0; i < statements.length; i++) {
        console.log(`   [${i+1}/${statements.length}] Executing...`);
        // Note: This approach requires a stored procedure or direct Postgres access
        // which we don't have via REST API
      }

      throw new Error('Cannot execute SQL via REST API. Need Supabase Dashboard SQL Editor.');
    }

    const result = await response.json();
    console.log('✅ SQL executed successfully:', result);

  } catch (error: any) {
    console.error('\n❌ Failed to apply RLS fix via API');
    console.error('   Error:', error.message);
    console.log('\n📌 MANUAL FIX REQUIRED:');
    console.log('   1. Open Supabase Dashboard: https://supabase.com/dashboard');
    console.log('   2. Go to SQL Editor');
    console.log('   3. Run this SQL:\n');
    console.log('   ' + sql.split('\n').map(line => line.trim()).filter(line => line).join('\n   '));
    console.log('\n   Or use the file: force-fix-rls.sql');
    process.exit(1);
  }
}

applyRLSFix().catch(console.error);
