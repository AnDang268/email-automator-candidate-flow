/**
 * Simple Email Test using nodemailer directly
 */

import nodemailer from 'nodemailer';

const testDirectEmail = async () => {
  console.log('🧪 Testing direct email sending...');

  try {
    // Create transporter
    console.log('🔧 Creating transporter...');
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: 'nhansu@kienthanhtin.com',
        pass: 'dywf pumi yofk tpbv'
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    // Verify connection
    console.log('🔍 Verifying SMTP connection...');
    await transporter.verify();
    console.log('✅ SMTP connection verified');

    // Email options
    const mailOptions = {
      from: '"Kiên Thành Tín HR" <nhansu@kienthanhtin.com>',
      to: 'senvangsoft@gmail.com',
      subject: 'Test Direct Email - ' + new Date().toLocaleString('vi-VN'),
      text: 'Đây là test email trực tiếp từ NodeMailer',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #2563eb;">🚀 Direct Email Test</h1>
          <p>Email này được gửi trực tiếp từ NodeMailer!</p>
          <p><strong>Thời gian:</strong> ${new Date().toLocaleString('vi-VN')}</p>
          <p><strong>Status:</strong> ✅ Working</p>
        </div>
      `
    };

    // Send email
    console.log('📤 Sending email...');
    const info = await transporter.sendMail(mailOptions);

    console.log('✅ Email sent successfully!');
    console.log('📬 Message ID:', info.messageId);
    console.log('📊 Response:', info.response);

  } catch (error) {
    console.error('❌ Email sending failed:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      code: error.code
    });
  }
};

testDirectEmail();