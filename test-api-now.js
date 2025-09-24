#!/usr/bin/env node

/**
 * Test the email API through the Vite proxy
 */

async function testEmailAPI() {
  console.log('🧪 Testing Email API through Vite proxy...');

  const testPayload = {
    to: 'test@example.com',
    subject: 'Test Email - API Fixed',
    htmlContent: '<p>This is a test to verify the SMTP configuration is working</p>',
    textContent: 'This is a test to verify the SMTP configuration is working'
  };

  try {
    console.log('📤 Sending test request to Vite proxy...');
    const response = await fetch('http://localhost:8081/api/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testPayload)
    });

    const result = await response.json();

    console.log('📧 API Response:');
    console.log('Status:', response.status);
    console.log('Success:', result.success);
    console.log('Message:', result.message);

    if (result.success) {
      console.log('✅ Email API test successful!');
      console.log('Config used:', result.config?.name || 'Unknown');
      if (result.messageId) {
        console.log('📬 Message ID:', result.messageId);
      }
    } else {
      console.log('❌ Email API test failed:', result.message);
    }

    return result;
  } catch (error) {
    console.error('❌ Error testing email API:', error.message);
    return null;
  }
}

async function testDirectAPI() {
  console.log('🔍 Testing API server directly...');

  try {
    const response = await fetch('http://localhost:3001/health');
    const result = await response.json();

    console.log('🏥 API Server Health Check:');
    console.log('Status:', response.status);
    console.log('Service:', result.service);
    console.log('Timestamp:', result.timestamp);

    return result;
  } catch (error) {
    console.error('❌ Direct API test failed:', error.message);
    return null;
  }
}

async function main() {
  console.log('🎯 Email API Integration Test');
  console.log('==========================================');

  // Test API server health first
  await testDirectAPI();

  console.log('');

  // Test email functionality through proxy
  await testEmailAPI();
}

main().catch(error => {
  console.error('❌ Test failed:', error);
});