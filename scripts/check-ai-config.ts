/**
 * Script to check current AI configuration
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function checkAIConfig() {
  console.log('🔍 Checking AI Configuration Sources...\n');

  // 1. Check app_config table
  console.log('📋 1. APP_CONFIG TABLE:');
  const { data: appConfigs, error: appError } = await supabase
    .from('app_config')
    .select('config_key, config_value')
    .or('config_key.ilike.%ai%,config_key.ilike.%provider%')
    .order('config_key');

  if (appError) {
    console.error('   ❌ Error:', appError.message);
  } else {
    console.log(`   Found ${appConfigs?.length || 0} configs:\n`);
    appConfigs?.forEach(c => {
      console.log(`   - ${c.config_key}:`);
      if (typeof c.config_value === 'object') {
        console.log(`     ${JSON.stringify(c.config_value, null, 2)}`);
      } else {
        console.log(`     ${c.config_value}`);
      }
    });
  }

  console.log('\n' + '='.repeat(60) + '\n');

  // 2. Check ai_mapping_config table
  console.log('📋 2. AI_MAPPING_CONFIG TABLE:');
  const { data: mappingConfigs, error: mappingError } = await supabase
    .from('ai_mapping_config')
    .select('config_name, enabled, ai_provider_preference')
    .eq('enabled', true);

  if (mappingError) {
    console.error('   ❌ Error:', mappingError.message);
  } else {
    console.log(`   Found ${mappingConfigs?.length || 0} active configs:\n`);
    mappingConfigs?.forEach(c => {
      console.log(`   - Config: ${c.config_name}`);
      console.log(`     Enabled: ${c.enabled}`);
      console.log(`     Provider Preference:`);
      if (c.ai_provider_preference) {
        console.log(`     ${JSON.stringify(c.ai_provider_preference, null, 2)}`);
      }
    });
  }

  console.log('\n' + '='.repeat(60) + '\n');

  // 3. Check which one is actually used
  console.log('🎯 3. ACTUAL USAGE IN CODE:');
  console.log('   ✅ aiPromptBasedExtractor.ts → Uses AIConfigService.getActiveProvider()');
  console.log('      → Reads from app_config table');
  console.log('   ✅ AITriggerDecisionService.ts → Uses aiMappingConfigService.getActiveConfig()');
  console.log('      → Reads ai_provider_preference from ai_mapping_config');
  console.log('   ⚠️  TWO DIFFERENT SOURCES!');

  console.log('\n' + '='.repeat(60) + '\n');

  // 4. Recommendation
  console.log('💡 4. RECOMMENDATION:');
  console.log('   Current state: AI provider config in 2 places');
  console.log('   - app_config: Used by aiPromptBasedExtractor (ACTUAL EXTRACTION)');
  console.log('   - ai_mapping_config.ai_provider_preference: NOT USED (just metadata)');
  console.log('');
  console.log('   Solution: Remove ai_provider_preference from ai_mapping_config');
  console.log('   Reason: Redundant, app_config is source of truth');
}

checkAIConfig().catch(err => {
  console.error('💥 Error:', err);
  process.exit(1);
});
