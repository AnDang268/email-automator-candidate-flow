/**
 * Test script to check app_config for AI providers
 * Run with: npx tsx test-ai-providers-db.ts
 */

import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

// Load .env file
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  console.error('Required: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testAIProvidersDB() {
  console.log('🔍 Testing AI Provider Configuration in app_config...\n');
  console.log('Supabase URL:', supabaseUrl);
  console.log('');

  // Query all AI provider configs
  console.log('📊 Querying app_config for ai.providers.%...');
  const { data: configs, error } = await supabase
    .from('app_config')
    .select('key, value, encrypted_value, is_active, is_encrypted')
    .like('key', 'ai.providers.%')
    .order('key');

  if (error) {
    console.error('❌ Error querying database:', error);
    return;
  }

  if (!configs || configs.length === 0) {
    console.log('⚠️  No AI provider configs found in app_config table');
    console.log('');
    console.log('Expected keys format:');
    console.log('  - ai.providers.gemini.api_key (encrypted_value)');
    console.log('  - ai.providers.gemini.enabled (value: "true")');
    console.log('  - ai.providers.gemini.model (value: "gemini-2.5-flash")');
    console.log('  - ai.providers.gemini.provider_type (value: "google")');
    console.log('');
    console.log('You may need to run migration or initialization script.');
    return;
  }

  console.log(`✅ Found ${configs.length} config entries:\n`);

  // Group by provider
  const providerMap = new Map<string, any[]>();

  configs.forEach(config => {
    const parts = config.key.split('.');
    if (parts.length === 4) {
      const providerId = parts[2];
      if (!providerMap.has(providerId)) {
        providerMap.set(providerId, []);
      }
      providerMap.get(providerId)!.push(config);
    }
  });

  // Display grouped configs
  providerMap.forEach((providerConfigs, providerId) => {
    console.log(`🤖 Provider: ${providerId}`);
    console.log(`   Configs: ${providerConfigs.length}`);

    providerConfigs.forEach(config => {
      const setting = config.key.split('.')[3];

      if (config.encrypted_value) {
        console.log(`   - ${setting}: [ENCRYPTED] ${config.encrypted_value.substring(0, 20)}...`);
      } else {
        console.log(`   - ${setting}: ${config.value}`);
      }
      console.log(`     (is_active: ${config.is_active}, is_encrypted: ${config.is_encrypted})`);
    });

    console.log('');
  });

  // Check for active providers
  console.log('\n🔍 Checking for enabled providers...');

  providerMap.forEach((providerConfigs, providerId) => {
    const enabledConfig = providerConfigs.find(c => c.key.endsWith('.enabled'));
    const apiKeyConfig = providerConfigs.find(c => c.key.endsWith('.api_key'));
    const modelConfig = providerConfigs.find(c => c.key.endsWith('.model'));

    const isEnabled = enabledConfig?.value === 'true';
    const hasApiKey = !!apiKeyConfig?.encrypted_value;
    const model = modelConfig?.value || 'N/A';

    const status = isEnabled && hasApiKey ? '✅ ACTIVE' : '⚠️  INACTIVE';
    console.log(`  ${status} ${providerId} (${model})`);

    if (isEnabled && !hasApiKey) {
      console.log(`     ⚠️  Enabled but missing API key`);
    }
    if (!isEnabled && hasApiKey) {
      console.log(`     ℹ️  Has API key but disabled`);
    }
  });

  console.log('\n✅ Test complete!');
}

// Run test
testAIProvidersDB().catch(error => {
  console.error('❌ Test failed:', error);
  process.exit(1);
});
