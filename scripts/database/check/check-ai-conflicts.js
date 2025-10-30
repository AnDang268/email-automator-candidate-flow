// Check for conflicting AI configurations and resolve duplicates
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkAndResolveAIConflicts() {
  console.log('🔍 Checking for AI configuration conflicts...\n');
  
  try {
    // 1. Get JSON format data
    const { data: jsonConfig } = await supabase
      .from('app_config')
      .select('value')
      .eq('key', 'ai_providers_list')
      .single();
      
    // 2. Get individual configs
    const { data: individualConfigs } = await supabase
      .from('app_config')
      .select('key, value')
      .like('key', 'ai.%.%')
      .eq('category', 'ai')
      .order('key');
      
    // 3. Get active provider
    const { data: activeConfig } = await supabase
      .from('app_config')
      .select('value')
      .eq('key', 'ai.active_provider')
      .single();
      
    console.log('📊 Current Configuration Analysis:');
    console.log(`Active Provider: ${activeConfig?.value}`);
    
    if (jsonConfig?.value) {
      const providers = JSON.parse(jsonConfig.value);
      const enabledJsonProviders = providers.filter(p => p.enabled);
      console.log(`\nJSON Format (ai_providers_list):`);
      console.log(`- Total providers: ${providers.length}`);
      console.log(`- Enabled providers: ${enabledJsonProviders.length}`);
      enabledJsonProviders.forEach(p => {
        console.log(`  ✅ ${p.provider} (${p.name}) - API Key: ${p.apiKey ? 'YES' : 'NO'}`);
      });
    }
    
    // Group individual configs by provider
    const individualByProvider = {};
    individualConfigs?.forEach(config => {
      const parts = config.key.split('.');
      if (parts.length >= 3) {
        const provider = parts[1];
        if (!individualByProvider[provider]) {
          individualByProvider[provider] = {};
        }
        individualByProvider[provider][parts[2]] = config.value;
      }
    });
    
    console.log(`\nIndividual Configs:`);
    Object.entries(individualByProvider).forEach(([provider, configs]) => {
      const enabled = configs.enabled === 'true' || configs.enabled === 'TRUE';
      const hasApiKey = configs.api_key && configs.api_key !== '';
      console.log(`  ${enabled ? '✅' : '❌'} ${provider} - API Key: ${hasApiKey ? 'YES' : 'NO'} - Model: ${configs.model || 'N/A'}`);
    });
    
    // 4. Detect conflicts
    console.log('\n🔍 Conflict Analysis:');
    
    if (jsonConfig?.value && individualConfigs?.length > 0) {
      const jsonProviders = JSON.parse(jsonConfig.value);
      const jsonEnabledMap = {};
      
      jsonProviders.forEach(p => {
        const providerName = p.provider?.toLowerCase();
        if (providerName === 'google') jsonEnabledMap.gemini = p.enabled;
        else if (providerName === 'openai') jsonEnabledMap.openai = p.enabled;  
        else if (providerName === 'anthropic') jsonEnabledMap.claude = p.enabled;
      });
      
      console.log('JSON vs Individual comparison:');
      Object.entries(individualByProvider).forEach(([provider, configs]) => {
        const individualEnabled = configs.enabled === 'true' || configs.enabled === 'TRUE';
        const jsonEnabled = jsonEnabledMap[provider] || false;
        
        if (individualEnabled !== jsonEnabled) {
          console.log(`  ⚠️ CONFLICT: ${provider}`);
          console.log(`    - JSON: ${jsonEnabled ? 'ENABLED' : 'DISABLED'}`);
          console.log(`    - Individual: ${individualEnabled ? 'ENABLED' : 'DISABLED'}`);
          console.log(`    - Recommendation: Use JSON as source of truth`);
        } else {
          console.log(`  ✅ CONSISTENT: ${provider} (both ${individualEnabled ? 'enabled' : 'disabled'})`);
        }
      });
    }
    
    // 5. Resolve strategy
    console.log('\n🛠️ Resolution Strategy:');
    console.log('Option 1: Remove individual configs entirely (use only JSON)');
    console.log('Option 2: Sync individual configs to match JSON');
    console.log('Option 3: Keep both but fix conflicts');
    
    console.log('\nRecommendation: Use JSON as primary, sync individual as fallback');
    
    // Execute sync
    if (jsonConfig?.value) {
      console.log('\n🔄 Syncing individual configs to match JSON...');
      const jsonProviders = JSON.parse(jsonConfig.value);
      
      // Create mapping from JSON to individual format  
      const syncUpdates = [];
      
      jsonProviders.forEach(provider => {
        let providerName;
        if (provider.provider === 'google') providerName = 'gemini';
        else if (provider.provider === 'openai') providerName = 'openai';
        else if (provider.provider === 'anthropic') providerName = 'claude';
        
        if (providerName && provider.enabled) {
          syncUpdates.push(
            { key: `ai.${providerName}.enabled`, value: 'true' },
            { key: `ai.${providerName}.api_key`, value: provider.apiKey || '' },
            { key: `ai.${providerName}.model`, value: provider.model || '' },
            { key: `ai.${providerName}.endpoint`, value: provider.endpoint || '' }
          );
        } else if (providerName) {
          syncUpdates.push({ key: `ai.${providerName}.enabled`, value: 'false' });
        }
      });
      
      // Apply updates
      for (const update of syncUpdates) {
        const { error } = await supabase
          .from('app_config')
          .update({ 
            value: update.value,
            updated_at: new Date().toISOString()
          })
          .eq('key', update.key);
          
        if (error) {
          console.warn(`⚠️ Failed to sync ${update.key}:`, error.message);
        } else {
          console.log(`✅ Synced ${update.key} = ${update.value}`);
        }
      }
    }
    
    console.log('\n🎉 Conflict resolution completed!');
    
  } catch (error) {
    console.error('❌ Conflict check failed:', error);
  }
}

checkAndResolveAIConflicts();