// Test AIProviderService.getAllProviderConfigs() directly
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Simulate the getAllProviderConfigs method
async function testGetAllProviderConfigs() {
  console.log('🧪 Testing getAllProviderConfigs logic...\n');
  
  try {
    console.log('1. Checking ai_providers_list (JSON format)...');
    const { data: providersListData, error: providersError } = await supabase
      .from('app_config')
      .select('value')
      .eq('key', 'ai_providers_list')
      .maybeSingle();

    console.log('Query result:', {
      hasData: !!providersListData,
      hasValue: !!providersListData?.value,
      valueType: typeof providersListData?.value,
      error: providersError
    });

    if (providersError) {
      console.error('❌ Error fetching ai_providers_list:', providersError);
      return;
    }

    if (providersListData?.value) {
      console.log('✅ Found ai_providers_list');
      
      // Parse the providers list JSON
      let providersList;
      try {
        providersList = Array.isArray(providersListData.value) 
          ? providersListData.value 
          : JSON.parse(providersListData.value);
        
        console.log('✅ JSON parsed successfully');
        console.log('Providers count:', providersList.length);
        console.log('First provider:', providersList[0]);
        
        // Test mapping logic
        const configs = {};
        providersList.forEach((provider, index) => {
          console.log(`\nProcessing provider ${index + 1}:`);
          console.log('  provider.provider:', provider.provider);
          console.log('  provider.id:', provider.id);
          console.log('  provider.enabled:', provider.enabled);
          
          // Map provider name
          const providerName = provider.provider || provider.id;
          let mappedProvider = null;
          const name = providerName.toLowerCase();
          
          if (name.includes('gemini') || name.includes('google')) mappedProvider = 'gemini';
          else if (name.includes('openai') || name.includes('gpt')) mappedProvider = 'openai';
          else if (name.includes('claude') || name.includes('anthropic')) mappedProvider = 'claude';
          
          console.log('  mappedProvider:', mappedProvider);
          
          if (mappedProvider) {
            configs[mappedProvider] = {
              provider: mappedProvider,
              enabled: provider.enabled || false,
              apiKey: provider.apiKey || '',
              endpoint: provider.endpoint || '',
              model: provider.model || '',
              temperature: provider.temperature || 0.7,
              maxTokens: provider.maxTokens || 4096,
              timeoutMs: provider.timeoutMs || 30000,
            };
          }
        });
        
        console.log('\n📊 Final configs:', configs);
        console.log('Enabled providers:', Object.values(configs).filter(c => c.enabled).length);
        
      } catch (parseError) {
        console.error('❌ JSON parse error:', parseError);
      }
      
    } else {
      console.log('⚠️ No ai_providers_list found, checking fallback...');
      
      // Test fallback to individual configs
      const { data, error } = await supabase
        .from('app_config')
        .select('key, value, encrypted_value')
        .like('key', 'ai.%.%')
        .eq('category', 'ai');

      if (error) {
        console.error('❌ Fallback query error:', error);
      } else {
        console.log('✅ Fallback configs found:', data.length);
        data.forEach(config => {
          console.log(`  ${config.key} = ${config.value || config.encrypted_value}`);
        });
      }
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testGetAllProviderConfigs();