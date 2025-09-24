#!/usr/bin/env node

/**
 * Test Email API endpoint
 */

async function testEmailAPI() {
  console.log('🧪 Testing Email API endpoint...');

  const testPayload = {
    to: 'test@example.com',
    subject: 'Test Email',
    htmlContent: '<p>This is a test email</p>',
    textContent: 'This is a test email'
  };

  try {
    const response = await fetch('http://localhost:3002/api/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testPayload)
    });

    const result = await response.json();

    console.log('📧 API Response:');
    console.log('Status:', response.status);
    console.log('Result:', JSON.stringify(result, null, 2));

    if (result.success) {
      console.log('✅ Email API test successful');
    } else {
      console.log('❌ Email API test failed:', result.message);
    }

    return result;
  } catch (error) {
    console.error('❌ Error testing email API:', error.message);
    return null;
  }
}

// Check if the development server is running first
async function checkServer() {
  try {
    const response = await fetch('http://localhost:3002/api/email', {
      method: 'OPTIONS',
    });
    return response.ok;
  } catch (error) {
    console.log('⚠️  Development server not running on port 3002');
    console.log('💡 You need to start the server first:');
    console.log('   npm run dev');
    return false;
  }
}

async function main() {
  console.log('🎯 Email API Test Script');
  console.log('==========================================');

  const serverRunning = await checkServer();

  if (!serverRunning) {
    return;
  }

  await testEmailAPI();
}

main().catch(error => {
  console.error('❌ Test failed:', error);
});