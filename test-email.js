/**
 * Test Email API
 */

const testEmail = async () => {
  const apiUrl = 'http://localhost:8081/api/email-mock'; // Use mock API for now

  const emailData = {
    to: 'senvangsoft@gmail.com', // Test email cho ứng viên
    subject: 'Test Email từ HR System - ' + new Date().toLocaleString('vi-VN'),
    htmlContent: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #2563eb;">🧪 Test Email</h1>
        <p>Đây là email test từ hệ thống HR của <strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong>.</p>

        <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <h3>📋 Thông tin test:</h3>
          <ul>
            <li>🕐 Thời gian: ${new Date().toLocaleString('vi-VN')}</li>
            <li>🔧 API: /api/email</li>
            <li>⚡ Status: Working</li>
          </ul>
        </div>

        <p>Nếu bạn nhận được email này, tức là hệ thống email đã hoạt động bình thường!</p>

        <hr style="border: 1px solid #e5e7eb; margin: 30px 0;">
        <p style="font-size: 12px; color: #6b7280;">
          <strong>Kiên Thành Tín HR System</strong><br>
          Email: nhansu@kienthanhtin.com | Phone: 0123456789
        </p>
      </div>
    `,
    textContent: `
TEST EMAIL từ HR System

Đây là email test từ hệ thống HR của CÔNG TY TNHH KIÊN THÀNH TÍN.

Thông tin test:
- Thời gian: ${new Date().toLocaleString('vi-VN')}
- API: /api/email
- Status: Working

Nếu bạn nhận được email này, tức là hệ thống email đã hoạt động bình thường!

---
Kiên Thành Tín HR System
Email: nhansu@kienthanhtin.com | Phone: 0123456789
    `
  };

  console.log('🧪 Testing email API...');
  console.log('📧 Sending to:', emailData.to);
  console.log('📝 Subject:', emailData.subject);

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(emailData)
    });

    const result = await response.json();

    if (response.ok && result.success) {
      console.log('✅ Email sent successfully!');
      console.log('📬 Message ID:', result.messageId);
      console.log('⏰ Timestamp:', result.timestamp);
      console.log('📄 Response:', result);
    } else {
      console.error('❌ Email sending failed:');
      console.error('📄 Error response:', result);
    }

  } catch (error) {
    console.error('💥 Network error:', error.message);
  }
};

// Run test
testEmail();