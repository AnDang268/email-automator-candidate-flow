#!/usr/bin/env node

/**
 * Test real email sending with actual recipient
 */

async function testRealEmail() {
  console.log('🧪 Testing REAL email sending...');

  // Use a real email address - replace with your actual email
  const realTestPayload = {
    to: 'it@kienthanhtin.com', // Using the same sender email to test
    subject: 'TEST EMAIL - Please Check Inbox',
    htmlContent: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #2563eb;">🧪 Email System Test</h2>
        <p>This is a <strong>REAL TEST EMAIL</strong> to verify the SMTP configuration is working correctly.</p>

        <div style="background: #f0f9ff; border-left: 4px solid #2563eb; padding: 15px; margin: 20px 0;">
          <h3>Test Details:</h3>
          <ul>
            <li><strong>Sent from:</strong> HR Email Automation System</li>
            <li><strong>SMTP:</strong> Gmail (smtp.gmail.com:587)</li>
            <li><strong>Time:</strong> ${new Date().toISOString()}</li>
            <li><strong>Test ID:</strong> ${Date.now()}</li>
          </ul>
        </div>

        <p>If you receive this email, the SMTP configuration is working correctly! ✅</p>

        <hr style="margin: 20px 0; border: 1px solid #e5e7eb;">
        <p style="color: #6b7280; font-size: 12px;">
          This is an automated test email from the HR Management System.<br>
          <strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong>
        </p>
      </div>
    `,
    textContent: `
🧪 EMAIL SYSTEM TEST

This is a REAL TEST EMAIL to verify the SMTP configuration is working correctly.

Test Details:
- Sent from: HR Email Automation System
- SMTP: Gmail (smtp.gmail.com:587)
- Time: ${new Date().toISOString()}
- Test ID: ${Date.now()}

If you receive this email, the SMTP configuration is working correctly! ✅

---
This is an automated test email from the HR Management System.
CÔNG TY TNHH KIÊN THÀNH TÍN
    `
  };

  try {
    console.log('📤 Sending to REAL email address:', realTestPayload.to);

    const response = await fetch('http://localhost:8081/api/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(realTestPayload)
    });

    const result = await response.json();

    console.log('📧 API Response Status:', response.status);
    console.log('📧 API Response Body:', JSON.stringify(result, null, 2));

    if (result.success) {
      console.log('\n✅ SUCCESS: Email sent successfully!');
      console.log('📬 Message ID:', result.messageId);
      console.log('📋 Configuration used:', result.config?.name || 'Unknown');
      console.log('🔍 Please check the recipient mailbox (including spam folder)');

      if (result.messageId) {
        console.log('\n🎯 REAL GMAIL RESPONSE - Email was actually sent to Gmail servers!');
        console.log('🔍 Check inbox at:', realTestPayload.to);
        console.log('📧 Also check SPAM folder if not in inbox');
      }
    } else {
      console.log('\n❌ FAILED: Email was not sent');
      console.log('💥 Error:', result.message);
    }

    return result;
  } catch (error) {
    console.error('\n❌ Network/Connection Error:', error.message);
    return null;
  }
}

async function main() {
  console.log('🎯 REAL Email Test');
  console.log('==========================================');
  console.log('🔍 Testing with actual email address to verify real sending');
  console.log('⚠️  Make sure to check both INBOX and SPAM folders\n');

  await testRealEmail();
}

main().catch(error => {
  console.error('❌ Test script failed:', error);
});