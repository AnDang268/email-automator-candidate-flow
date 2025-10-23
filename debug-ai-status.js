// Debug AI config state
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://kiixnpbogtbydfqsxkjf.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpaXhucGJvZ3RieWRmcXN4a2pmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjY0NzkzOTYsImV4cCI6MjA0MjA1NTM5Nn0.AcoesppRo6GeqHfC2gmlxOqaWfx8fhDo63VKnkDChQs';

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugAIConfig() {
  console.log('🔍 Debugging AI Configuration...');
  
  try {
    // Check ai.gemini.enabled
    const { data: geminiEnabled, error: e1 } = await supabase
      .from('app_config')
      .select('*')
      .eq('key', 'ai.gemini.enabled')
      .maybeSingle();
    
    console.log('ai.gemini.enabled:', geminiEnabled);
    
    // Check ai.active_provider
    const { data: activeProvider, error: e2 } = await supabase
      .from('app_config')
      .select('*')
      .eq('key', 'ai.active_provider')
      .maybeSingle();
    
    console.log('ai.active_provider:', activeProvider);
    
    // Check ai.gemini.api_key
    const { data: apiKey, error: e3 } = await supabase
      .from('app_config')
      .select('key, value, encrypted_value, is_encrypted')
      .eq('key', 'ai.gemini.api_key')
      .maybeSingle();
    
    console.log('ai.gemini.api_key:', {
      key: apiKey?.key,
      hasValue: !!apiKey?.value,
      hasEncryptedValue: !!apiKey?.encrypted_value,
      isEncrypted: apiKey?.is_encrypted
    });
    
    // Check legacy config 
    const { data: legacyConfig, error: e4 } = await supabase
      .from('app_config')
      .select('*')
      .eq('key', 'ai_config')
      .maybeSingle();
    
    console.log('ai_config (legacy):', legacyConfig);

  } catch (error) {
    console.error('Error:', error);
  }
}

debugAIConfig();