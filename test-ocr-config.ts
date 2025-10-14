/**
 * Test script to check OCR configuration
 * Run: bun run test-ocr-config.ts
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials!');
  console.log('Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testOCRConfig() {
  console.log('🔍 Testing OCR Configuration...\n');
  
  // 1. Check if app_config table exists
  console.log('1️⃣ Checking app_config table...');
  const { data: appConfigCheck, error: appConfigError } = await supabase
    .from('app_config')
    .select('key')
    .limit(1);
    
  if (appConfigError) {
    console.error('❌ app_config table error:', appConfigError.message);
    return;
  }
  console.log('✅ app_config table exists\n');
  
  // 2. Check for ocr_providers_list key
  console.log('2️⃣ Checking ocr_providers_list in app_config...');
  const { data: ocrConfig, error: ocrError } = await supabase
    .from('app_config')
    .select('*')
    .eq('key', 'ocr_providers_list')
    .single();
    
  if (ocrError) {
    console.error('❌ ocr_providers_list not found:', ocrError.message);
    console.log('\n⚠️ OCR providers not initialized in database!');
    console.log('Run migration: supabase\\migrations\\20250114000000_insert_ocr_providers_appconfig.sql');
    return;
  }
  
  console.log('✅ ocr_providers_list found in app_config\n');
  
  // 3. Parse and display providers
  console.log('3️⃣ OCR Providers Configuration:');
  console.log('─────────────────────────────────────────────────────');
  
  const providersData = ocrConfig.value as any;
  const providers = providersData.providers || [];
  
  if (providers.length === 0) {
    console.log('❌ No providers configured!');
    return;
  }
  
  providers.forEach((provider: any, index: number) => {
    console.log(`\n${index + 1}. ${provider.display_name} (${provider.provider_name})`);
    console.log(`   Status: ${provider.enabled ? '✅ ENABLED' : '❌ DISABLED'}`);
    console.log(`   Default: ${provider.is_default ? '⭐ YES' : 'No'}`);
    console.log(`   Priority: ${provider.priority}`);
    console.log(`   Description: ${provider.description}`);
    
    if (provider.config) {
      console.log(`   Config:`);
      
      if (provider.config.apiKey) {
        const maskedKey = provider.config.apiKey.substring(0, 8) + '...';
        console.log(`     - API Key: ${maskedKey} (hidden)`);
      }
      
      if (provider.config.language) {
        console.log(`     - Language: ${provider.config.language}`);
      }
      
      if (provider.config.scale) {
        console.log(`     - Scale: ${provider.config.scale}x`);
      }
      
      if (provider.config.confidenceThreshold) {
        console.log(`     - Min Confidence: ${provider.config.confidenceThreshold}%`);
      }
    }
    
    // Usage stats
    console.log(`   Stats:`);
    console.log(`     - Total Requests: ${provider.total_requests || 0}`);
    console.log(`     - Success Rate: ${provider.success_rate || 0}%`);
    console.log(`     - Avg Time: ${provider.avg_processing_time || 0}ms`);
  });
  
  console.log('\n─────────────────────────────────────────────────────');
  
  // 4. Summary
  const enabledProviders = providers.filter((p: any) => p.enabled);
  const defaultProvider = providers.find((p: any) => p.is_default);
  
  console.log('\n4️⃣ Summary:');
  console.log(`   Total Providers: ${providers.length}`);
  console.log(`   Enabled: ${enabledProviders.length}`);
  console.log(`   Default: ${defaultProvider?.display_name || 'None'}`);
  
  if (enabledProviders.length === 0) {
    console.log('\n⚠️ WARNING: No OCR providers are enabled!');
    console.log('   Enable at least one provider in System Admin > OCR tab');
  } else {
    console.log('\n✅ OCR system ready!');
    console.log(`   Will use: ${enabledProviders.map((p: any) => p.display_name).join(' → ')}`);
  }
}

testOCRConfig()
  .then(() => {
    console.log('\n✅ Test complete!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  });
