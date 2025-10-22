/**
 * AI Configuration Test and Fix Script
 * Use this to diagnose and fix AI import issues
 */

import { AIConfigService } from '@/services/aiConfigService';
import { AIPromptService } from '@/services/aiPromptService'; 
import { supabase } from '@/integrations/supabase/client';

async function testAndFixAIConfiguration() {
  console.log('🔍 Testing AI Configuration...\n');

  try {
    // 1. Test basic AI config
    console.log('1. Testing AIConfigService.isEnabled()...');
    const isEnabled = await AIConfigService.isEnabled();
    console.log(`   Result: ${isEnabled ? '✅ ENABLED' : '❌ DISABLED'}`);

    if (!isEnabled) {
      console.log('   Checking why AI is disabled...');
      
      // Check Gemini config
      const { data: geminiConfig } = await supabase
        .from('app_config')
        .select('key, value, encrypted_value')
        .like('key', 'ai.gemini.%');
      
      console.log('   Gemini config in database:');
      geminiConfig?.forEach(config => {
        const value = config.key.includes('api_key') ? 
          (config.value ? `${config.value.substring(0, 8)}...` : 'Empty') :
          config.value;
        console.log(`     ${config.key}: ${value}`);
      });
    }

    // 2. Test legacy config
    console.log('\n2. Testing legacy config...');
    const legacyConfig = await AIConfigService.getConfig();
    console.log('   Legacy config:', {
      enabled: legacyConfig.enabled,
      hasValidApiKey: !!legacyConfig.apiKey && legacyConfig.apiKey !== 'development-api-key-replace-me',
      apiKeyPreview: legacyConfig.apiKey ? `${legacyConfig.apiKey.substring(0, 8)}...` : 'None',
      model: legacyConfig.model
    });

    // 3. Test AI prompts
    console.log('\n3. Testing AI prompts...');
    const prompts = await AIPromptService.getActivePrompts();
    console.log(`   Found ${prompts.length} active prompts:`);
    prompts.forEach(prompt => {
      console.log(`     - ${prompt.field_name} (priority: ${prompt.priority})`);
    });

    // 4. Test actual AI extraction
    if (isEnabled && prompts.length > 0) {
      console.log('\n4. Testing actual AI extraction...');
      try {
        const { getAIPromptExtractor } = await import('@/services/aiPromptBasedExtractor');
        const extractor = getAIPromptExtractor();
        await extractor.initialize();
        console.log('   ✅ AI extractor initialized successfully');
        
        // Test with sample text
        const sampleText = `
          Nguyễn Văn An
          Email: nguyenvanan@gmail.com
          Phone: 0123456789
          Experience: 3 years software developer
          Education: Bachelor Computer Science
        `;
        
        const result = await extractor.extractCandidateDataCompat(sampleText);
        console.log('   ✅ Sample extraction result:', {
          fullName: result.fullName,
          email: result.email,
          phone: result.phone
        });
        
      } catch (error) {
        console.log('   ❌ AI extraction failed:', error);
      }
    }

    // 5. Provide fixes if needed
    if (!isEnabled) {
      console.log('\n🔧 SUGGESTED FIXES:');
      console.log('1. Run the SQL script: setup-ai-config.sql');
      console.log('2. Update ai.gemini.api_key with your actual Gemini API key');
      console.log('3. Or go to System Admin → AI/ML tab to configure via UI');
    }

  } catch (error) {
    console.error('❌ Error during testing:', error);
  }
}

// Export for use in browser console
(window as any).testAIConfig = testAndFixAIConfiguration;

export { testAndFixAIConfiguration };