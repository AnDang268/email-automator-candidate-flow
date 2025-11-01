/**
 * Check if ai_providers_config is a VIEW or TABLE
 * Then determine action: keep (if VIEW) or drop (if TABLE)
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

async function checkAIProvidersConfigType() {
  console.log('🔍 Checking ai_providers_config object type...\n');

  try {
    // Check if it's a VIEW or TABLE
    const { data: typeCheck, error: typeError } = await supabase
      .rpc('exec_sql', {
        sql_query: `
          SELECT
            c.relname as name,
            CASE
              WHEN c.relkind = 'r' THEN 'TABLE'
              WHEN c.relkind = 'v' THEN 'VIEW'
              WHEN c.relkind = 'm' THEN 'MATERIALIZED VIEW'
              ELSE 'UNKNOWN'
            END as object_type
          FROM pg_class c
          JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname = 'public'
            AND c.relname = 'ai_providers_config';
        `
      })
      .single();

    if (typeError) {
      console.log('⚠️  Could not check via RPC. Trying alternative method...\n');

      // Alternative: Check by trying to query pg_views
      const { data: viewCheck } = await supabase
        .from('information_schema.views' as any)
        .select('table_name')
        .eq('table_schema', 'public')
        .eq('table_name', 'ai_providers_config')
        .maybeSingle();

      if (viewCheck) {
        console.log('✅ ai_providers_config is a VIEW\n');
        console.log('📋 RECOMMENDATION:');
        console.log('   ✅ KEEP IT - Views are read-only and convenient');
        console.log('   ✅ It provides a structured way to query app_config');
        console.log('   ✅ No duplication - it just queries app_config dynamically');
        console.log('');
        console.log('📌 ACTION: No action needed. VIEW is OK to keep.');
        return;
      }

      // Check if it's a table
      const { data: tableCheck } = await supabase
        .from('information_schema.tables' as any)
        .select('table_name')
        .eq('table_schema', 'public')
        .eq('table_name', 'ai_providers_config')
        .maybeSingle();

      if (tableCheck) {
        console.log('❌ ai_providers_config is a TABLE\n');
        console.log('🚨 PROBLEM:');
        console.log('   - This is REDUNDANT duplication');
        console.log('   - All data exists in app_config already');
        console.log('   - Causes confusion about source of truth');
        console.log('   - Services use app_config, not this table');
        console.log('');
        console.log('📋 RECOMMENDATION: DROP IT\n');
        console.log('📌 ACTION: Run this SQL in Supabase Dashboard:\n');
        console.log('```sql');
        console.log('-- Backup first (if paranoid)');
        console.log('CREATE TABLE ai_providers_config_backup AS');
        console.log('SELECT * FROM ai_providers_config;');
        console.log('');
        console.log('-- Then drop the redundant table');
        console.log('DROP TABLE IF EXISTS ai_providers_config CASCADE;');
        console.log('```');
        return;
      }

      console.log('⚠️  Could not determine object type');
      return;
    }

    console.log(`✅ Found: ai_providers_config is a ${typeCheck.object_type}\n`);

    if (typeCheck.object_type === 'VIEW') {
      console.log('📋 RECOMMENDATION:');
      console.log('   ✅ KEEP IT - Views are read-only and convenient');
      console.log('   ✅ It provides a structured way to query app_config');
      console.log('   ✅ No duplication - it just queries app_config dynamically');
      console.log('');
      console.log('📌 ACTION: No action needed. VIEW is OK to keep.');
    } else if (typeCheck.object_type === 'TABLE') {
      console.log('🚨 PROBLEM:');
      console.log('   - This is REDUNDANT duplication');
      console.log('   - All data exists in app_config already');
      console.log('   - Causes confusion about source of truth');
      console.log('   - Services use app_config, not this table');
      console.log('');
      console.log('📋 RECOMMENDATION: DROP IT\n');
      console.log('📌 ACTION: Run this SQL in Supabase Dashboard:\n');
      console.log('```sql');
      console.log('-- Backup first (if paranoid)');
      console.log('CREATE TABLE ai_providers_config_backup AS');
      console.log('SELECT * FROM ai_providers_config;');
      console.log('');
      console.log('-- Then drop the redundant table');
      console.log('DROP TABLE IF EXISTS ai_providers_config CASCADE;');
      console.log('```');
    }

    // Show current data comparison
    console.log('\n═══════════════════════════════════════════════════════════');
    console.log('📊 CURRENT DATA COMPARISON');
    console.log('═══════════════════════════════════════════════════════════\n');

    const { data: appConfigCount } = await supabase
      .from('app_config')
      .select('key', { count: 'exact', head: true })
      .like('key', 'ai.providers.%');

    const { data: aiProvidersCount } = await supabase
      .from('ai_providers_config')
      .select('*', { count: 'exact', head: true });

    console.log(`app_config (ai.providers.%): ${appConfigCount || 0} rows`);
    console.log(`ai_providers_config: ${aiProvidersCount || 0} rows`);
    console.log('');
    console.log('✅ System uses: app_config (primary source)');
    console.log('⚠️  ai_providers_config: Duplicate data');

  } catch (error: any) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkAIProvidersConfigType().catch(console.error);
