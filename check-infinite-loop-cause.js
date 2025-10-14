// ============================================================================
// SCRIPT: Kiểm tra nguyên nhân vòng lặp vô hạn trong console
// Copy/paste vào Browser Console (F12 → Console tab)
// ============================================================================

(async () => {
  console.log('🔍 Checking OCR Provider Configuration...\n');
  
  try {
    // Import Supabase client
    const { supabase } = await import('./src/integrations/supabase/client.js');
    
    // Get OCR provider configuration
    const { data, error } = await supabase
      .from('app_config')
      .select('value')
      .eq('key', 'ocr_providers_list')
      .single();
    
    if (error) {
      console.error('❌ Failed to fetch config:', error);
      return;
    }
    
    if (!data || !data.value || !data.value.providers) {
      console.error('❌ No OCR providers found in database!');
      console.log('💡 Solution: Run migration to initialize providers');
      return;
    }
    
    const providers = data.value.providers;
    
    console.log('📊 OCR Providers Status:\n');
    console.table(providers.map(p => ({
      '🆔 ID': p.id,
      '📛 Name': p.display_name,
      '✅ Enabled': p.enabled ? '✅ YES' : '❌ NO',
      '🔑 Has API Key': p.config?.apiKey && p.config.apiKey.trim() !== '' ? '🔑 YES' : '❌ NO',
      '⭐ Priority': p.priority,
      '🎯 Default': p.is_default ? '⭐ YES' : '-'
    })));
    
    // Analyze potential issues
    console.log('\n🔍 Analysis:\n');
    
    const enabledProviders = providers.filter(p => p.enabled);
    console.log(`✅ Enabled providers: ${enabledProviders.length}`);
    
    const problemProviders = enabledProviders.filter(p => {
      const needsKey = ['ocr_space', 'ocrspace', 'google_vision', 'google-vision'].includes(p.id);
      const hasKey = p.config?.apiKey && p.config.apiKey.trim() !== '';
      return needsKey && !hasKey;
    });
    
    if (problemProviders.length > 0) {
      console.error('\n❌ FOUND PROBLEM! The following providers are ENABLED but missing API keys:');
      console.table(problemProviders.map(p => ({
        'ID': p.id,
        'Name': p.display_name,
        'Issue': 'Enabled without API key → causes infinite loop!'
      })));
      
      console.log('\n🔥 ROOT CAUSE OF INFINITE LOOP:');
      console.log('   When import runs, it tries these providers');
      console.log('   → They throw "API key not configured" error');
      console.log('   → Error logged to console (spam!)');
      console.log('   → Loop continues trying other providers');
      console.log('   → Eventually retries... INFINITE LOOP! 🔄\n');
      
      console.log('💡 SOLUTIONS:\n');
      console.log('Option 1: DISABLE these providers (recommended):');
      console.log('   → Run: FIX_INFINITE_LOOP_DISABLE_OCRSPACE.sql\n');
      
      console.log('Option 2: ADD API keys:');
      problemProviders.forEach(p => {
        console.log(`   → ${p.display_name}: Update config with API key`);
      });
      
      console.log('\n📝 Quick Fix (disable in console):\n');
      problemProviders.forEach(p => {
        console.log(`// Disable ${p.display_name}`);
        console.log(`const updated = data.value.providers.map(prov => prov.id === '${p.id}' ? {...prov, enabled: false} : prov);`);
        console.log(`await supabase.from('app_config').update({ value: { providers: updated } }).eq('key', 'ocr_providers_list');\n`);
      });
      
    } else {
      console.log('✅ No issues found! All enabled providers have API keys (or don\'t need them)');
    }
    
    // Check for Tesseract
    const tesseract = providers.find(p => p.id === 'tesseract');
    if (tesseract) {
      console.log(`\n🆓 Tesseract.js: ${tesseract.enabled ? '✅ Enabled' : '❌ Disabled'}`);
      console.log('   Note: Tesseract is FREE and runs client-side (no API key needed)');
      if (!tesseract.enabled) {
        console.warn('   ⚠️ WARNING: Tesseract should be enabled as fallback!');
      }
    }
    
  } catch (err) {
    console.error('❌ Script error:', err);
    console.log('💡 Make sure you run this in Browser Console (F12), not terminal');
  }
})();
