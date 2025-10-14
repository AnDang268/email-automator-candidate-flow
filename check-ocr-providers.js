/**
 * Quick fix: Check and fix OCR provider IDs in database
 */

// Run this in browser console (F12)

console.log('🔍 Checking OCR providers in database...');

// Import service
const { OCRConfigAppService } = await import('./src/services/ocrAppConfigService');

// Get all providers
const providers = await OCRConfigAppService.getProviders();

console.log('📊 Current providers:', providers);

// Check for ID mismatches
providers.forEach(p => {
  console.log(`Provider: ${p.display_name}`);
  console.log(`  ID: ${p.id}`);
  console.log(`  Enabled: ${p.enabled}`);
  console.log(`  Default: ${p.is_default}`);
  
  if (p.id.includes('_')) {
    console.warn(`⚠️ Provider ID has underscore: ${p.id} - Should be: ${p.id.replace(/_/g, '')}`);
  }
});

// If no providers, initialize
if (providers.length === 0) {
  console.log('🔧 No providers found! Initializing...');
  await OCRConfigAppService.initializeIfNeeded();
  const newProviders = await OCRConfigAppService.getProviders();
  console.log('✅ Initialized providers:', newProviders);
} else {
  console.log(`✅ Found ${providers.length} provider(s)`);
}
