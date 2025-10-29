// Check AI Provider Data in Database
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkAIData() {
  console.log('🔍 Checking AI Provider Data...\n');
  
  // 1. Check ai_providers_list (JSON format)
  console.log('1. Checking ai_providers_list (JSON format):');
  const { data: providersList, error: providersError } = await supabase
    .from('app_config')
    .select('key, value')
    .eq('key', 'ai_providers_list');
    
  if (providersError) {
    console.log('❌ Error:', providersError);
  } else if (providersList?.length > 0) {
    console.log('✅ Found ai_providers_list:', providersList[0].value);
  } else {
    console.log('❌ No ai_providers_list found');
  }
  
  console.log('\n2. Checking individual ai.*.* format:');
  const { data: individualConfigs, error: individualError } = await supabase
    .from('app_config')
    .select('key, value')
    .like('key', 'ai.%.%')
    .eq('category', 'ai')
    .order('key');
    
  if (individualError) {
    console.log('❌ Error:', individualError);
  } else if (individualConfigs?.length > 0) {
    console.log(`✅ Found ${individualConfigs.length} individual configs:`);
    individualConfigs.forEach(config => {
      console.log(`   ${config.key} = ${config.value}`);
    });
  } else {
    console.log('❌ No individual ai.*.* configs found');
  }
  
  console.log('\n3. Checking active provider:');
  const { data: activeProvider, error: activeError } = await supabase
    .from('app_config')
    .select('key, value')
    .eq('key', 'ai.active_provider');
    
  if (activeError) {
    console.log('❌ Error:', activeError);
  } else if (activeProvider?.length > 0) {
    console.log('✅ Active provider:', activeProvider[0].value);
  } else {
    console.log('❌ No active provider set');
  }
}

checkAIData().catch(console.error);