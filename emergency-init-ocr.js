/**
 * EMERGENCY FIX: Initialize OCR Providers
 * 
 * Run this in browser console if OCR providers are not initialized
 * 
 * Instructions:
 * 1. Open browser: http://localhost:8080
 * 2. Login as admin
 * 3. Press F12 (open console)
 * 4. Copy-paste this entire file into console
 * 5. Press Enter
 * 6. Wait for "✅ COMPLETE!"
 * 7. Try importing PDF again
 */

console.log('🚀 Starting OCR Provider Initialization...\n');

(async function initializeOCRProviders() {
  try {
    // Step 1: Check current providers
    console.log('📋 Step 1: Checking existing providers...');
    const { OCRConfigAppService } = await import('./src/services/ocrAppConfigService');
    
    let providers = await OCRConfigAppService.getProviders();
    console.log(`   Found ${providers.length} provider(s)`);
    
    if (providers.length > 0) {
      console.log('\n✅ Providers already exist!');
      console.table(providers.map(p => ({
        Name: p.display_name,
        Enabled: p.enabled ? '✅' : '❌',
        Default: p.is_default ? '⭐' : '',
        Priority: p.priority
      })));
      
      // Check if any enabled
      const enabled = providers.filter(p => p.enabled);
      if (enabled.length > 0) {
        console.log(`\n✅ ${enabled.length} provider(s) enabled and ready!`);
        return;
      } else {
        console.log('\n⚠️ No providers are enabled!');
        console.log('   Go to: System Admin → OCR tab → Enable at least one provider');
        return;
      }
    }
    
    // Step 2: Initialize providers
    console.log('\n📦 Step 2: Initializing default providers...');
    await OCRConfigAppService.initializeIfNeeded();
    
    // Step 3: Verify
    console.log('\n🔍 Step 3: Verifying initialization...');
    providers = await OCRConfigAppService.getProviders();
    console.log(`   Found ${providers.length} provider(s)`);
    
    if (providers.length === 0) {
      console.error('\n❌ ERROR: Initialization failed!');
      console.log('   Providers were not created in database.');
      console.log('   Check Supabase connection and permissions.');
      return;
    }
    
    // Step 4: Display results
    console.log('\n✅ INITIALIZATION COMPLETE!');
    console.log('\n📊 OCR Providers:');
    console.table(providers.map(p => ({
      Name: p.display_name,
      Status: p.enabled ? '✅ Enabled' : '❌ Disabled',
      Default: p.is_default ? '⭐ YES' : 'No',
      Priority: p.priority,
      Description: p.description
    })));
    
    // Step 5: Test DynamicOCRService
    console.log('\n🧪 Step 5: Testing DynamicOCRService...');
    const { DynamicOCRService } = await import('./src/services/dynamicOCRService');
    const summary = await DynamicOCRService.getConfigSummary();
    
    console.log('   Config Summary:');
    console.log(`   - Total Providers: ${summary.totalProviders}`);
    console.log(`   - Enabled: ${summary.enabledProviders}`);
    console.log(`   - Default: ${summary.defaultProvider || 'None'}`);
    console.log(`   - Available: ${summary.availableProviders.join(', ')}`);
    
    // Final instructions
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ READY TO TEST!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n📝 Next steps:');
    console.log('   1. Try importing PDF again');
    console.log('   2. Watch console for OCR logs');
    console.log('   3. Should see: "Found X enabled OCR provider(s)"');
    console.log('\n📖 If still fails:');
    console.log('   - Check PDF quality (should be scanned at 300+ DPI)');
    console.log('   - Or enable OCR.space for better results');
    console.log('   - Read: DEBUG_OCR_IMPORT.md');
    console.log('\n');
    
  } catch (error) {
    console.error('\n❌ INITIALIZATION FAILED!');
    console.error('Error:', error);
    console.log('\n🔧 Possible fixes:');
    console.log('   1. Check Supabase connection');
    console.log('   2. Verify app_config table exists');
    console.log('   3. Run migrations manually');
    console.log('   4. Check browser console for specific error');
  }
})();
