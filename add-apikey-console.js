/**
 * Add OCR.space API Key via Browser Console
 * 
 * Usage:
 * 1. Open browser console (F12)
 * 2. Go to http://localhost:8080
 * 3. Copy and paste this entire script
 * 4. Press Enter
 */

(async function addOCRSpaceAPIKey() {
  console.log('🔧 Adding OCR.space API Key...');
  
  try {
    // Import Supabase client
    const { supabase } = await import('./src/integrations/supabase/client');
    
    // Get current config
    const { data: currentConfig, error: fetchError } = await supabase
      .from('app_config')
      .select('value')
      .eq('key', 'ocr_providers_list')
      .single();
    
    if (fetchError) {
      console.error('❌ Failed to fetch config:', fetchError);
      return;
    }
    
    if (!currentConfig) {
      console.error('❌ No OCR providers config found. Run migration first!');
      return;
    }
    
    console.log('📊 Current providers:', currentConfig.value.providers.length);
    
    // Update OCR.space provider
    const updatedProviders = currentConfig.value.providers.map(provider => {
      if (provider.id === 'ocr_space' || provider.id === 'ocrspace') {
        console.log('✏️ Updating OCR.space provider...');
        return {
          ...provider,
          enabled: true,
          is_default: false,
          config: {
            ...provider.config,
            apiKey: 'K87989264488957'
          }
        };
      }
      
      // Keep Tesseract as default
      if (provider.id === 'tesseract') {
        return {
          ...provider,
          enabled: true,
          is_default: true
        };
      }
      
      // Disable others without API keys
      if (provider.id === 'google_vision' || provider.id === 'google-vision') {
        return {
          ...provider,
          enabled: false
        };
      }
      
      return provider;
    });
    
    // Update database
    const { error: updateError } = await supabase
      .from('app_config')
      .update({ 
        value: { providers: updatedProviders },
        updated_at: new Date().toISOString()
      })
      .eq('key', 'ocr_providers_list');
    
    if (updateError) {
      console.error('❌ Failed to update config:', updateError);
      return;
    }
    
    console.log('✅ OCR.space API key added successfully!');
    console.log('📋 Updated providers:');
    
    updatedProviders.forEach(p => {
      const hasKey = p.config?.apiKey ? '🔑 Has API key' : '⚪ No API key';
      const status = p.enabled ? '✅ Enabled' : '❌ Disabled';
      const defaultMark = p.is_default ? '⭐ Default' : '';
      
      console.log(`  ${status} ${p.display_name} ${hasKey} ${defaultMark}`);
    });
    
    console.log('\n🎯 Next steps:');
    console.log('1. Upload PDF again');
    console.log('2. System will try Tesseract first (default)');
    console.log('3. If Tesseract fails, will use OCR.space API');
    console.log('4. Check console logs for provider selection');
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
})();
