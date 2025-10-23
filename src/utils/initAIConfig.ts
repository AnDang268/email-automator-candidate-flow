import { configService } from '@/services/configService';

/**
 * Initialize basic AI configuration if not exists
 */
export async function initializeBasicAIConfig() {
  const configs = [
    { key: 'ai.active_provider', value: 'gemini' },
    { key: 'ai.gemini.enabled', value: 'true' },
    { key: 'ai.gemini.api_key', value: '' },
    { key: 'ai.gemini.temperature', value: '0.7' },
    { key: 'ai.gemini.max_tokens', value: '2048' },
    { key: 'ai.openai.enabled', value: 'false' },
    { key: 'ai.openai.api_key', value: '' },
    { key: 'ai.claude.enabled', value: 'false' },
    { key: 'ai.claude.api_key', value: '' }
  ];

  console.log('🔧 Initializing basic AI configuration...');
  
  for (const config of configs) {
    try {
      const existing = await configService.getConfig(config.key);
      if (!existing) {
        await configService.setConfig(config.key, config.value);
        console.log(`✅ Set ${config.key} = ${config.value}`);
      } else {
        console.log(`⏭️ ${config.key} already exists: ${existing}`);
      }
    } catch (error) {
      console.error(`❌ Failed to set ${config.key}:`, error);
    }
  }
  
  console.log('🎉 Basic AI configuration initialized!');
}