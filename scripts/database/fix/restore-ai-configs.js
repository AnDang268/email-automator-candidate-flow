// Restore essential AI configs that were accidentally deleted
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function restoreEssentialConfigs() {
  console.log('🔄 Restoring essential AI configs that were accidentally deleted...\n');
  
  try {
    // Based on CSV data, restore the individual configs that are actually used
    // Only add the ones that don't conflict with ai_providers_list
    
    // 1. Restore Gemini individual configs (used by backend/fallback)
    console.log('1. Restoring Gemini individual configs...');
    const geminiConfigs = [
      { key: 'ai.gemini.enabled', value: 'true', description: 'Gemini provider enabled status' },
      { key: 'ai.gemini.api_key', value: 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg', description: 'Gemini API key', is_encrypted: true },
      { key: 'ai.gemini.model', value: 'gemini-2.5-flash', description: 'Gemini model to use' },
      { key: 'ai.gemini.endpoint', value: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', description: 'Gemini API endpoint' },
      { key: 'ai.gemini.max_tokens', value: '8192', description: 'Gemini max tokens' },
      { key: 'ai.gemini.temperature', value: '0.1', description: 'Gemini temperature setting' },
      { key: 'ai.gemini.timeout_ms', value: '30000', description: 'Gemini request timeout' }
    ];
    
    for (const config of geminiConfigs) {
      const insertData = {
        key: config.key,
        value: config.value,
        category: 'ai',
        description: config.description,
        is_active: true,
        is_encrypted: config.is_encrypted || false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      // Add encrypted_value if needed
      if (config.is_encrypted) {
        insertData.encrypted_value = config.value;
      }
      
      const { error } = await supabase
        .from('app_config')
        .upsert(insertData);
        
      if (error) {
        console.warn(`⚠️ Failed to restore ${config.key}:`, error.message);
      } else {
        console.log(`✅ Restored ${config.key}`);
      }
    }
    
    // 2. Add OpenAI and Claude placeholders (disabled by default, can be enabled via UI)
    console.log('\n2. Adding OpenAI placeholder configs...');
    const openaiConfigs = [
      { key: 'ai.openai.enabled', value: 'false' },
      { key: 'ai.openai.api_key', value: '' },
      { key: 'ai.openai.model', value: 'gpt-4o-mini' },
      { key: 'ai.openai.endpoint', value: 'https://api.openai.com/v1/chat/completions' },
      { key: 'ai.openai.max_tokens', value: '4096' },
      { key: 'ai.openai.temperature', value: '0.7' },
      { key: 'ai.openai.timeout_ms', value: '30000' }
    ];
    
    for (const config of openaiConfigs) {
      const { error } = await supabase
        .from('app_config')
        .upsert({
          key: config.key,
          value: config.value,
          category: 'ai',
          description: `OpenAI ${config.key.split('.').pop()} setting`,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      if (error) console.warn(`⚠️ OpenAI ${config.key}:`, error.message);
    }
    console.log('✅ Added OpenAI placeholder configs');
    
    console.log('\n3. Adding Claude placeholder configs...');
    const claudeConfigs = [
      { key: 'ai.claude.enabled', value: 'false' },
      { key: 'ai.claude.api_key', value: '' },
      { key: 'ai.claude.model', value: 'claude-3-5-haiku-20241022' },
      { key: 'ai.claude.endpoint', value: 'https://api.anthropic.com/v1/messages' },
      { key: 'ai.claude.max_tokens', value: '8192' },
      { key: 'ai.claude.temperature', value: '0.7' },
      { key: 'ai.claude.timeout_ms', value: '30000' }
    ];
    
    for (const config of claudeConfigs) {
      const { error } = await supabase
        .from('app_config')
        .upsert({
          key: config.key,
          value: config.value,
          category: 'ai',
          description: `Claude ${config.key.split('.').pop()} setting`,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      if (error) console.warn(`⚠️ Claude ${config.key}:`, error.message);
    }
    console.log('✅ Added Claude placeholder configs');
    
    // 4. Verify final state
    console.log('\n4. Verification...');
    const { data: finalConfigs } = await supabase
      .from('app_config')
      .select('key, value, category')
      .eq('category', 'ai')
      .order('key');
      
    const configGroups = {
      json: finalConfigs?.filter(c => c.key === 'ai_providers_list') || [],
      active: finalConfigs?.filter(c => c.key === 'ai.active_provider') || [],
      gemini: finalConfigs?.filter(c => c.key.startsWith('ai.gemini.')) || [],
      openai: finalConfigs?.filter(c => c.key.startsWith('ai.openai.')) || [],
      claude: finalConfigs?.filter(c => c.key.startsWith('ai.claude.')) || []
    };
    
    console.log('\n📊 Final AI Configuration:');
    console.log(`✅ JSON format: ${configGroups.json.length} items`);
    console.log(`✅ Active provider: ${configGroups.active.length} items`);  
    console.log(`✅ Gemini individual: ${configGroups.gemini.length} items`);
    console.log(`✅ OpenAI individual: ${configGroups.openai.length} items`);
    console.log(`✅ Claude individual: ${configGroups.claude.length} items`);
    console.log(`📋 Total: ${finalConfigs?.length} AI configs`);
    
    console.log('\n🎉 Restoration completed! Now you have:');
    console.log('- JSON format for UI management');
    console.log('- Individual configs for backend compatibility');
    console.log('- All providers ready to configure via UI');
    
  } catch (error) {
    console.error('❌ Restoration failed:', error);
  }
}

restoreEssentialConfigs();