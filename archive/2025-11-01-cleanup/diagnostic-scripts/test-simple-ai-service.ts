/**
 * Quick test script for simpleAIProviderService
 * Run with: npx tsx test-simple-ai-service.ts
 */

import { simpleAIProviderService } from './src/services/simpleAIProviderService';

async function testAIProviders() {
  console.log('🔍 Testing simpleAIProviderService...\n');

  // Test 1: Get all providers
  console.log('Test 1: Get all providers');
  const result = await simpleAIProviderService.getProviders();
  
  if (!result.success) {
    console.error('❌ Failed:', result.error);
    return;
  }

  console.log(`✅ Found ${result.data?.length || 0} providers:\n`);
  
  result.data?.forEach(provider => {
    console.log(`  Provider: ${provider.id}`);
    console.log(`  - Name: ${provider.name}`);
    console.log(`  - Enabled: ${provider.enabled}`);
    console.log(`  - Model: ${provider.model}`);
    console.log(`  - Has API Key: ${provider.apiKey ? 'Yes' : 'No'}`);
    console.log(`  - Temperature: ${provider.temperature}`);
    console.log(`  - Max Tokens: ${provider.maxTokens}`);
    console.log('');
  });

  // Test 2: Get active provider
  console.log('\nTest 2: Get active provider');
  const activeResult = await simpleAIProviderService.getActiveProvider();
  
  if (activeResult.success && activeResult.data) {
    console.log(`✅ Active provider: ${activeResult.data.id} (${activeResult.data.name})`);
  } else {
    console.log('⚠️ No active provider found');
  }
}

// Run test
testAIProviders().catch(console.error);
