/**
 * AI Configuration Test and Fix Script
 * Use this to diagnose and fix AI import issues
 */

import { AIConfigService } from '@/services/aiConfigService';
import { AIPromptService } from '@/services/aiPromptService'; 
import { supabase } from '@/integrations/supabase/client';

async function checkAIConfigInDatabase() {
  console.log('🔍 Checking AI Configuration in Database...\n');

  try {
    // 1. Check all AI-related app_config entries
    console.log('1. Checking app_config for AI settings...');
    const { data: aiConfigs, error: configError } = await supabase
      .from('app_config')
      .select('key, value, encrypted_value, is_encrypted, category, description')
      .like('key', 'ai%')
      .order('key');
    
    if (configError) {
      console.error('❌ Error fetching AI configs:', configError);
      return;
    }

    console.log(`Found ${aiConfigs?.length || 0} AI configuration entries:`);
    aiConfigs?.forEach(config => {
      const displayValue = config.key.includes('api_key') ? 
        (config.value ? `${config.value.substring(0, 12)}...` : 
         config.encrypted_value ? `[ENCRYPTED: ${config.encrypted_value.substring(0, 12)}...]` : 'Empty') :
        config.value;
      console.log(`  ✓ ${config.key}: ${displayValue} (${config.is_encrypted ? 'encrypted' : 'plain'})`);
    });

    // 2. Check specific Gemini configuration
    console.log('\n2. Checking Gemini-specific configuration...');
    const geminiKeys = [
      'ai.gemini.enabled',
      'ai.gemini.api_key', 
      'ai.gemini.model',
      'ai.gemini.temperature',
      'ai.gemini.max_tokens'
    ];

    for (const key of geminiKeys) {
      const { data, error } = await supabase
        .from('app_config')
        .select('value, encrypted_value, is_encrypted')
        .eq('key', key)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.log(`  ❌ ${key}: Error - ${error.message}`);
      } else if (!data) {
        console.log(`  ⚠️ ${key}: NOT FOUND`);
      } else {
        const value = data.is_encrypted ? data.encrypted_value : data.value;
        const displayValue = key.includes('api_key') && value ? 
          `${value.substring(0, 12)}...` : value;
        console.log(`  ✅ ${key}: ${displayValue} (${data.is_encrypted ? 'encrypted' : 'plain'})`);
      }
    }

    // 3. Test AIConfigService methods
    console.log('\n3. Testing AIConfigService methods...');
    const isEnabled = await AIConfigService.isEnabled();
    console.log(`  isEnabled(): ${isEnabled ? '✅ TRUE' : '❌ FALSE'}`);

    const legacyConfig = await AIConfigService.getConfig();
    console.log(`  getConfig():`, {
      enabled: legacyConfig.enabled,
      hasApiKey: !!legacyConfig.apiKey && legacyConfig.apiKey !== 'development-api-key-replace-me',
      apiKeySource: legacyConfig.apiKey === import.meta.env.VITE_GEMINI_API_KEY ? 'ENV_VAR' : 'DATABASE',
      apiKeyPreview: legacyConfig.apiKey ? `${legacyConfig.apiKey.substring(0, 12)}...` : 'None',
      model: legacyConfig.model
    });

    // 4. Check environment variables
    console.log('\n4. Environment Variables:');
    console.log(`  VITE_GEMINI_API_KEY: ${import.meta.env.VITE_GEMINI_API_KEY ? 
      `${import.meta.env.VITE_GEMINI_API_KEY.substring(0, 12)}...` : 'Not set'}`);

    return aiConfigs;

  } catch (error) {
    console.error('❌ Error during database check:', error);
  }
}

async function testAndFixAIConfiguration() {
  console.log('🔍 Testing AI Configuration...\n');

  try {
    // First check what's in database
    await checkAIConfigInDatabase();

    // Test basic AI config
    console.log('\n🧪 Testing AI functionality...');
    const isEnabled = await AIConfigService.isEnabled();
    console.log(`   AI Enabled: ${isEnabled ? '✅ YES' : '❌ NO'}`);

    if (!isEnabled) {
      console.log('\n🔧 SUGGESTED FIXES:');
      console.log('1. Check if ai.gemini.api_key exists in app_config table');
      console.log('2. Check if ai.gemini.enabled is set to "true"');
      console.log('3. Verify the API key is valid (not placeholder)');
      console.log('4. Use System Admin → AI tab to configure');
    }

    // Test AI prompts
    console.log('\n📝 Checking AI prompts...');
    const prompts = await AIPromptService.getActivePrompts();
    console.log(`   Found ${prompts.length} active prompts`);

    if (prompts.length === 0) {
      console.log('⚠️ No AI prompts found - run setup-ai-config.sql');
    }

    // Test actual AI extraction if possible
    if (isEnabled && prompts.length > 0) {
      console.log('\n🤖 Testing AI extraction...');
      try {
        const { getAIPromptExtractor } = await import('@/services/aiPromptBasedExtractor');
        const extractor = getAIPromptExtractor();
        await extractor.initialize();
        console.log('   ✅ AI extractor initialized successfully');
      } catch (error) {
        console.log('   ❌ AI extraction failed:', error);
      }
    }

  } catch (error) {
    console.error('❌ Error during testing:', error);
  }
}

// Export for use in browser console
(window as any).testAIConfig = testAndFixAIConfiguration;
(window as any).checkAIConfigDB = checkAIConfigInDatabase;

export { testAndFixAIConfiguration };