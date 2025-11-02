/**
 * Check AI Providers Configuration
 */
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkAIProviders() {
  console.log('🔍 Checking AI Providers Configuration\n');

  // Check app_config for ai_providers_list
  const { data: config, error: configError } = await supabase
    .from('app_config')
    .select('*')
    .eq('key', 'ai_providers_list')
    .maybeSingle();

  console.log('📊 AI Providers List (app_config):');
  if (configError) {
    console.error('   ❌ Error:', configError.message);
  } else if (!config) {
    console.log('   ⚠️  NOT FOUND - ai_providers_list does not exist in app_config');
  } else {
    console.log('   ✅ Found in app_config');
    console.log('   Key:', config.key);
    console.log('   Category:', config.category);
    console.log('   Is Public:', config.is_public);
    console.log('   Value Type:', typeof config.value);

    if (config.value) {
      try {
        const providers = Array.isArray(config.value) ? config.value : JSON.parse(config.value);
        console.log(`   Providers Count: ${providers.length}`);
        providers.forEach((p: any) => {
          console.log(`   - ${p.name} (${p.id})`);
          console.log(`     Provider: ${p.provider}, Model: ${p.model}`);
          console.log(`     Enabled: ${p.enabled}, Has API Key: ${!!p.apiKey}`);
        });
      } catch (e) {
        console.error('   ❌ Failed to parse value:', e);
        console.log('   Raw value:', config.value);
      }
    }
  }
  console.log('');

  // Check active provider
  const { data: activeConfig, error: activeError } = await supabase
    .from('app_config')
    .select('*')
    .eq('key', 'ai.active_provider')
    .maybeSingle();

  console.log('📊 Active AI Provider (app_config):');
  if (activeError) {
    console.error('   ❌ Error:', activeError.message);
  } else if (!activeConfig) {
    console.log('   ⚠️  NOT FOUND - ai.active_provider does not exist');
  } else {
    console.log('   ✅ Found');
    console.log('   Active Provider ID:', activeConfig.value);
  }
  console.log('');

  // Check all ai-related configs
  const { data: allAIConfigs, error: allError } = await supabase
    .from('app_config')
    .select('key, category, is_public')
    .or('key.ilike.%ai%,category.eq.ai')
    .order('key');

  console.log('📊 All AI-related configs:');
  if (allError) {
    console.error('   ❌ Error:', allError.message);
  } else if (!allAIConfigs || allAIConfigs.length === 0) {
    console.log('   ⚠️  NO AI CONFIGS FOUND');
  } else {
    console.log(`   Found ${allAIConfigs.length} AI-related configs:`);
    allAIConfigs.forEach(c => {
      console.log(`   - ${c.key} (category: ${c.category}, public: ${c.is_public})`);
    });
  }
}

checkAIProviders();
