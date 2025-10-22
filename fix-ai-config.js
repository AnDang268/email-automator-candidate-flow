// Quick Fix: Simplify AI Config Check
// Paste this in browser console to debug AI processing issues

window.fixAIConfig = async () => {
  console.log('🔧 Fixing AI Config...');
  
  try {
    // Get supabase client
    const { supabase } = window;
    
    if (!supabase) {
      console.error('❌ Supabase not available');
      return;
    }

    // 1. Check current AI configs
    console.log('📋 Current AI configs:');
    const { data: aiConfigs } = await supabase
      .from('app_config')
      .select('key, value, encrypted_value, is_encrypted')
      .like('key', 'ai.%')
      .eq('is_active', true);

    aiConfigs?.forEach(config => {
      const displayValue = config.is_encrypted && config.encrypted_value 
        ? '***ENCRYPTED***' 
        : config.value;
      console.log(`  ${config.key}: ${displayValue}`);
    });

    // 2. Simple AI availability check
    const geminiEnabled = aiConfigs?.find(c => c.key === 'ai.gemini.enabled')?.value === 'true';
    const geminiApiKey = aiConfigs?.find(c => c.key === 'ai.gemini.api_key');
    const apiKeyValue = geminiApiKey?.is_encrypted && geminiApiKey.encrypted_value
      ? geminiApiKey.encrypted_value
      : geminiApiKey?.value;

    console.log('🤖 AI Status:');
    console.log(`  Gemini Enabled: ${geminiEnabled}`);
    console.log(`  API Key Present: ${!!apiKeyValue}`);
    console.log(`  AI Available: ${geminiEnabled && !!apiKeyValue}`);

    // 3. Check if AI processing is actually stuck
    console.log('📊 Current import state (if applicable):');
    if (window.currentImportState) {
      console.log('  Import State:', window.currentImportState);
    }

    // 4. Force disable any pending AI requests
    if (window.abortController) {
      console.log('🛑 Aborting pending AI requests...');
      window.abortController.abort();
    }

    return {
      aiEnabled: geminiEnabled && !!apiKeyValue,
      configs: aiConfigs
    };

  } catch (error) {
    console.error('💥 Error checking AI config:', error);
  }
};

// Run the check
window.fixAIConfig();