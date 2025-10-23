/**
 * Test AI Proxy Server - Quick test script
 */

async function testAIProxy() {
  console.log('🧪 Testing AI Proxy Server...\n');

  try {
    // Test 1: Health Check
    console.log('1. Testing health check...');
    const healthResponse = await fetch('http://localhost:3002/health');
    const healthData = await healthResponse.json();
    console.log('✅ Health check:', healthData);

    // Test 2: Status Check
    console.log('\n2. Testing AI status check...');
    const statusResponse = await fetch('http://localhost:3002/api/ai/status');
    const statusData = await statusResponse.json();
    console.log('✅ AI Status:', statusData);

    // Test 3: Simple Gemini Request
    console.log('\n3. Testing Gemini API proxy...');
    const geminiResponse = await fetch('http://localhost:3002/api/ai/gemini', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        content: 'Say "Hello from proxied AI!" - this is a simple test.',
        model: 'gemini-1.5-flash-latest'
      })
    });

    const geminiData = await geminiResponse.json();
    console.log('✅ Gemini proxy response:', geminiData);

    if (geminiData.success) {
      console.log('\n🎉 AI Proxy is working correctly!');
      console.log('🔧 You can now use the frontend without CORS issues');
    } else {
      console.log('\n⚠️ AI Proxy responded but with error:', geminiData.error);
    }

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    console.log('\n🔍 Make sure:');
    console.log('1. AI Proxy server is running on port 3002');
    console.log('2. Gemini API key is configured in Supabase app_config');
    console.log('3. Run: node api/ai-proxy.js');
  }
}

// Run test
testAIProxy();