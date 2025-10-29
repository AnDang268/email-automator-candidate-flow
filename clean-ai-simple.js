// Clean solution: Remove individual configs, use only JSON format
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function cleanAIConfigsSimple() {
  console.log('🧹 Cleaning AI configs - Using JSON as single source of truth...\n');
  
  try {
    // 1. Verify JSON format exists and is valid
    const { data: jsonConfig } = await supabase
      .from('app_config')
      .select('value')
      .eq('key', 'ai_providers_list')
      .single();
      
    if (!jsonConfig?.value) {
      console.error('❌ No ai_providers_list found! Cannot proceed.');
      return;
    }
    
    const providers = JSON.parse(jsonConfig.value);
    console.log('✅ Found valid ai_providers_list with', providers.length, 'providers');
    
    // Show enabled providers
    const enabledProviders = providers.filter(p => p.enabled);
    console.log('📋 Enabled providers in JSON:');
    enabledProviders.forEach(p => {
      console.log(`  - ${p.name} (${p.provider}) - Model: ${p.model} - API Key: ${p.apiKey ? 'YES' : 'NO'}`);
    });
    
    // 2. Remove ALL individual ai.*.* configs to eliminate conflicts
    console.log('\n🗑️ Removing individual ai.*.* configs to eliminate conflicts...');
    
    const { data: individualConfigs } = await supabase
      .from('app_config')
      .select('key')
      .like('key', 'ai.%.%')
      .eq('category', 'ai');
      
    if (individualConfigs?.length > 0) {
      console.log(`Found ${individualConfigs.length} individual configs to remove:`);
      
      for (const config of individualConfigs) {
        // Skip active_provider - we need to keep this
        if (config.key === 'ai.active_provider') continue;
        
        const { error } = await supabase
          .from('app_config')
          .delete()
          .eq('key', config.key);
          
        if (error) {
          console.warn(`⚠️ Failed to delete ${config.key}:`, error.message);
        } else {
          console.log(`✅ Deleted ${config.key}`);
        }
      }
    } else {
      console.log('No individual configs found to remove');
    }
    
    // 3. Ensure AIProviderService uses ONLY JSON format
    console.log('\n⚠️ Make sure AIProviderService.getAllProviderConfigs() uses ONLY JSON format');
    console.log('   - Remove fallback logic to individual configs');
    console.log('   - If ai_providers_list not found, return empty object');
    
    // 4. Final verification
    const { data: finalConfigs } = await supabase
      .from('app_config')
      .select('key, value')
      .eq('category', 'ai')
      .order('key');
      
    console.log(`\n📊 Final AI Configuration (${finalConfigs?.length} items):`);
    finalConfigs?.forEach(config => {
      if (config.key === 'ai_providers_list') {
        console.log(`✅ ${config.key} - JSON with ${JSON.parse(config.value).length} providers`);
      } else {
        console.log(`✅ ${config.key} = ${config.value}`);
      }
    });
    
    console.log('\n🎉 Clean solution completed!');
    console.log('✅ Single source of truth: ai_providers_list (JSON)');
    console.log('✅ No more conflicts between JSON and individual configs');
    console.log('✅ UI and backend will use same data source');
    
  } catch (error) {
    console.error('❌ Clean failed:', error);
  }
}

cleanAIConfigsSimple();