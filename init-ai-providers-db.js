/**
 * Initialize AI Provider Configuration in Database
 */
import { supabase } from './src/integrations/supabase/client.js';

async function initAIProviders() {
  console.log('í´– Initializing AI Provider Configuration...');
  
  const configs = [
    // Active provider
    { key: 'ai.active_provider', value: 'gemini', description: 'Currently active AI provider' },
    
    // Gemini configuration
    { key: 'ai.provider.gemini.enabled', value: 'true', description: 'Enable Gemini AI provider' },
    { key: 'ai.provider.gemini.api_key', value: '', description: 'Gemini API key' },
    { key: 'ai.provider.gemini.model', value: 'gemini-1.5-flash', description: 'Gemini model name' },
    { key: 'ai.provider.gemini.temperature', value: '0.7', description: 'Gemini temperature setting' },
    { key: 'ai.provider.gemini.max_tokens', value: '2048', description: 'Gemini max tokens' },
    { key: 'ai.provider.gemini.timeout_ms', value: '30000', description: 'Gemini request timeout' },
    
    // OpenAI configuration
    { key: 'ai.provider.openai.enabled', value: 'true', description: 'Enable OpenAI provider' },
    { key: 'ai.provider.openai.api_key', value: '', description: 'OpenAI API key' },
    { key: 'ai.provider.openai.model', value: 'gpt-4o-mini', description: 'OpenAI model name' },
    { key: 'ai.provider.openai.temperature', value: '0.7', description: 'OpenAI temperature setting' },
    { key: 'ai.provider.openai.max_tokens', value: '2048', description: 'OpenAI max tokens' },
    { key: 'ai.provider.openai.timeout_ms', value: '30000', description: 'OpenAI request timeout' },
    
    // Claude configuration
    { key: 'ai.provider.claude.enabled', value: 'true', description: 'Enable Claude AI provider' },
    { key: 'ai.provider.claude.api_key', value: '', description: 'Claude API key' },
    { key: 'ai.provider.claude.model', value: 'claude-3-5-sonnet-20241022', description: 'Claude model name' },
    { key: 'ai.provider.claude.temperature', value: '0.7', description: 'Claude temperature setting' },
    { key: 'ai.provider.claude.max_tokens', value: '2048', description: 'Claude max tokens' },
    { key: 'ai.provider.claude.timeout_ms', value: '30000', description: 'Claude request timeout' },
    
    // Global AI settings
    { key: 'ai.fallback_enabled', value: 'true', description: 'Enable fallback to other providers on failure' },
    { key: 'ai.logging_enabled', value: 'true', description: 'Enable AI usage logging' },
    { key: 'ai.features.smart_composer', value: 'true', description: 'Enable smart email composer' },
    { key: 'ai.features.cv_parser', value: 'true', description: 'Enable CV parsing with AI' },
    { key: 'ai.features.email_templates', value: 'true', description: 'Enable AI email templates' }
  ];

  let success = 0;
  let skipped = 0;
  let errors = 0;

  for (const config of configs) {
    try {
      // Check if config already exists
      const { data: existing } = await supabase
        .from('app_config')
        .select('*')
        .eq('key', config.key)
        .single();

      if (existing) {
        console.log(`â­ï¸  Skipping ${config.key} (already exists)`);
        skipped++;
        continue;
      }

      // Insert new config
      const { error } = await supabase
        .from('app_config')
        .insert({
          key: config.key,
          value: config.value,
          description: config.description,
          category: 'ai',
          is_public: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (error) throw error;

      console.log(`âœ… Created ${config.key} = ${config.value}`);
      success++;
    } catch (error) {
      console.error(`âŒ Failed to create ${config.key}:`, error.message);
      errors++;
    }
  }

  console.log(`\ní¾‰ AI Provider initialization complete:`);
  console.log(`   âœ… Created: ${success}`);
  console.log(`   â­ï¸  Skipped: ${skipped}`);
  console.log(`   âŒ Errors: ${errors}`);
  
  if (success > 0) {
    console.log('\ní´§ Next steps:');
    console.log('   1. Add your API keys in System Admin â†’ AI/ML tab');
    console.log('   2. Test AI providers to ensure they work');
    console.log('   3. Configure active provider as needed');
  }
}

initAIProviders().catch(console.error);
