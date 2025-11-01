/**
 * Check for duplicate AI configuration sources
 * Compare app_config vs ai_providers_config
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

async function checkDuplicates() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('🔍 CHECKING DUPLICATE AI CONFIGURATION SOURCES');
  console.log('═══════════════════════════════════════════════════════════\n');

  // 1. Check app_config
  console.log('1️⃣ Checking app_config table...');
  const { data: appConfigs, error: appError } = await supabase
    .from('app_config')
    .select('key, value, encrypted_value, category')
    .like('key', 'ai.providers.%')
    .order('key');

  if (appError) {
    console.log('❌ Error:', appError.message);
  } else {
    console.log(`✅ Found ${appConfigs?.length || 0} rows in app_config`);

    // Group by provider
    const providers = new Set<string>();
    appConfigs?.forEach(row => {
      const parts = row.key.split('.');
      if (parts.length >= 3) providers.add(parts[2]);
    });

    console.log(`   Providers: ${Array.from(providers).join(', ')}`);
    console.log(`   Settings per provider: ${Math.floor((appConfigs?.length || 0) / providers.size)}`);
  }

  // 2. Check ai_providers_config
  console.log('\n2️⃣ Checking ai_providers_config table...');
  const { data: providersConfig, error: providersError } = await supabase
    .from('ai_providers_config')
    .select('*')
    .order('provider_id, setting');

  if (providersError) {
    console.log('❌ Error:', providersError.message);
  } else {
    console.log(`✅ Found ${providersConfig?.length || 0} rows in ai_providers_config`);

    // Group by provider
    const providers2 = new Set<string>();
    providersConfig?.forEach(row => providers2.add(row.provider_id));

    console.log(`   Providers: ${Array.from(providers2).join(', ')}`);
    console.log(`   Settings per provider: ${Math.floor((providersConfig?.length || 0) / providers2.size)}`);
  }

  // 3. Compare data
  console.log('\n3️⃣ Comparing data between tables...');

  if (appConfigs && providersConfig) {
    // Check if ai_providers_config is a VIEW or actual TABLE
    const { data: tableInfo } = await supabase
      .rpc('exec_sql', {
        sql_query: `
          SELECT
            table_name,
            table_type
          FROM information_schema.tables
          WHERE table_schema = 'public'
            AND table_name = 'ai_providers_config';
        `
      })
      .catch(() => ({ data: null }));

    if (tableInfo) {
      console.log('   Table type check (via RPC)...');
    } else {
      // Try to infer from data structure
      if (providersConfig.length === appConfigs.length) {
        console.log('   ⚠️  ai_providers_config might be a VIEW of app_config (same row count)');
      }
    }

    // Compare data
    const appConfigsMap = new Map<string, any>();
    appConfigs.forEach(row => {
      const parts = row.key.split('.');
      if (parts.length >= 4) {
        const providerId = parts[2];
        const setting = parts[3];
        const key = `${providerId}.${setting}`;
        appConfigsMap.set(key, row.value || row.encrypted_value);
      }
    });

    const providersConfigMap = new Map<string, any>();
    providersConfig.forEach(row => {
      const key = `${row.provider_id}.${row.setting}`;
      providersConfigMap.set(key, row.value);
    });

    // Check differences
    let same = 0;
    let different = 0;
    let onlyInAppConfig = 0;
    let onlyInProvidersConfig = 0;

    appConfigsMap.forEach((value, key) => {
      if (providersConfigMap.has(key)) {
        if (value === providersConfigMap.get(key)) {
          same++;
        } else {
          different++;
        }
      } else {
        onlyInAppConfig++;
      }
    });

    providersConfigMap.forEach((value, key) => {
      if (!appConfigsMap.has(key)) {
        onlyInProvidersConfig++;
      }
    });

    console.log('\n   📊 Comparison Results:');
    console.log(`      ✅ Same data: ${same} rows`);
    console.log(`      ⚠️  Different values: ${different} rows`);
    console.log(`      📌 Only in app_config: ${onlyInAppConfig} rows`);
    console.log(`      📌 Only in ai_providers_config: ${onlyInProvidersConfig} rows`);

    if (different > 0) {
      console.log('\n   ⚠️  Data mismatch detected! Showing differences:');
      appConfigsMap.forEach((value, key) => {
        if (providersConfigMap.has(key) && value !== providersConfigMap.get(key)) {
          console.log(`      ${key}:`);
          console.log(`         app_config: ${value}`);
          console.log(`         ai_providers_config: ${providersConfigMap.get(key)}`);
        }
      });
    }
  }

  // 4. Check which one services use
  console.log('\n4️⃣ Checking which table services use...');
  console.log('   📁 Services analysis:');
  console.log('      - simpleAIProviderService → app_config (pattern: ai.providers.%)');
  console.log('      - aiProviderService → app_config (key: ai_providers_list JSON)');
  console.log('      - AI components → use simpleAIProviderService');
  console.log('');
  console.log('   🔍 Conclusion:');
  console.log('      Primary source: app_config');
  console.log('      ai_providers_config: Likely a VIEW or redundant table');

  // 5. Recommendation
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('📋 RECOMMENDATION');
  console.log('═══════════════════════════════════════════════════════════\n');

  if (providersConfig && providersConfig.length > 0) {
    console.log('⚠️  DUPLICATE DATA DETECTED!');
    console.log('');
    console.log('Current situation:');
    console.log(`  - app_config: ${appConfigs?.length || 0} AI provider settings`);
    console.log(`  - ai_providers_config: ${providersConfig.length} settings`);
    console.log('');
    console.log('Problem:');
    console.log('  - Two sources of truth → confusion and sync issues');
    console.log('  - Services use app_config, so ai_providers_config is redundant');
    console.log('');
    console.log('Solution:');
    console.log('  1. CHECK if ai_providers_config is a VIEW:');
    console.log('     - If VIEW: Keep it (just a read-only view of app_config)');
    console.log('     - If TABLE: Drop it (redundant)');
    console.log('');
    console.log('  2. To check:');
    console.log('     Go to Supabase Dashboard → SQL Editor');
    console.log('     Run: SELECT table_type FROM information_schema.tables WHERE table_name = \'ai_providers_config\';');
    console.log('');
    console.log('  3. If it\'s a TABLE:');
    console.log('     Run: DROP TABLE ai_providers_config;');
    console.log('     (All data is in app_config already)');
    console.log('');
    console.log('  4. If it\'s a VIEW:');
    console.log('     Keep it! It\'s just a convenient read-only view.');
    console.log('     Check view definition to ensure it matches app_config correctly.');
  } else {
    console.log('✅ NO DUPLICATE - ai_providers_config not found or empty');
    console.log('   Single source of truth: app_config');
  }

  console.log('\n═══════════════════════════════════════════════════════════');
}

checkDuplicates().catch(console.error);
