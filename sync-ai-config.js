// Sync AI Configuration based on CSV analysis
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function syncAIConfig() {
  console.log('🔧 Syncing AI Configuration based on CSV analysis...\n');
  
  try {
    // 1. Fix active provider (should be provider name, not model ID)
    console.log('1. Fixing active provider...');
    const { error: activeError } = await supabase
      .from('app_config')
      .update({ 
        value: 'gemini',
        updated_at: new Date().toISOString()
      })
      .eq('key', 'ai.active_provider');
      
    if (activeError) throw activeError;
    console.log('✅ Fixed ai.active_provider = "gemini"');
    
    // 2. Clean up legacy configs
    console.log('\n2. Cleaning up legacy configs...');
    const { error: cleanupError } = await supabase
      .from('app_config')
      .delete()
      .like('key', 'ai.legacy.%');
      
    if (cleanupError) throw cleanupError;
    console.log('✅ Removed ai.legacy.* configs');
    
    // 3. Add missing OpenAI configs
    console.log('\n3. Adding OpenAI individual configs...');
    const openaiConfigs = [
      { key: 'ai.openai.enabled', value: 'false', description: 'OpenAI provider enabled status' },
      { key: 'ai.openai.api_key', value: '', description: 'OpenAI API key' },
      { key: 'ai.openai.model', value: 'gpt-4o-mini', description: 'OpenAI model to use' },
      { key: 'ai.openai.endpoint', value: 'https://api.openai.com/v1/chat/completions', description: 'OpenAI API endpoint' },
      { key: 'ai.openai.max_tokens', value: '4096', description: 'OpenAI max tokens' },
      { key: 'ai.openai.temperature', value: '0.7', description: 'OpenAI temperature setting' },
      { key: 'ai.openai.timeout_ms', value: '30000', description: 'OpenAI request timeout' }
    ];
    
    for (const config of openaiConfigs) {
      const { error } = await supabase
        .from('app_config')
        .upsert({
          ...config,
          category: 'ai',
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      if (error) console.warn(`⚠️ OpenAI config ${config.key}:`, error.message);
    }
    console.log('✅ Added OpenAI configs');
    
    // 4. Add missing Claude configs
    console.log('\n4. Adding Claude individual configs...');
    const claudeConfigs = [
      { key: 'ai.claude.enabled', value: 'false', description: 'Claude provider enabled status' },
      { key: 'ai.claude.api_key', value: '', description: 'Claude API key' },
      { key: 'ai.claude.model', value: 'claude-3-5-haiku-20241022', description: 'Claude model to use' },
      { key: 'ai.claude.endpoint', value: 'https://api.anthropic.com/v1/messages', description: 'Claude API endpoint' },
      { key: 'ai.claude.max_tokens', value: '8192', description: 'Claude max tokens' },
      { key: 'ai.claude.temperature', value: '0.7', description: 'Claude temperature setting' },
      { key: 'ai.claude.timeout_ms', value: '30000', description: 'Claude request timeout' }
    ];
    
    for (const config of claudeConfigs) {
      const { error } = await supabase
        .from('app_config')
        .upsert({
          ...config,
          category: 'ai',
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      if (error) console.warn(`⚠️ Claude config ${config.key}:`, error.message);
    }
    console.log('✅ Added Claude configs');
    
    // 5. Verify the sync
    console.log('\n5. Verifying configuration...');
    
    const { data: activeProvider } = await supabase
      .from('app_config')
      .select('key, value')
      .eq('key', 'ai.active_provider')
      .single();
      
    const { data: enabledProviders } = await supabase
      .from('app_config')
      .select('key, value')
      .like('key', 'ai.%.enabled')
      .order('key');
      
    console.log('\n📊 Final Configuration:');
    console.log('Active Provider:', activeProvider?.value);
    console.log('Provider Status:');
    enabledProviders?.forEach(config => {
      const provider = config.key.split('.')[1];
      const status = config.value === 'true' || config.value === 'TRUE' ? '✅ ENABLED' : '⚪ DISABLED';
      console.log(`  ${provider}: ${status}`);
    });
    
    console.log('\n🎉 AI Configuration sync completed successfully!');
    
  } catch (error) {
    console.error('❌ Sync failed:', error);
  }
}

syncAIConfig();