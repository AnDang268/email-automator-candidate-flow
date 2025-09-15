import nodemailer from 'nodemailer';

export default async function handler(req, res) {
  // Enhanced CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  try {
    console.log('📧 Processing email request...');
    console.log('Request body:', JSON.stringify(req.body, null, 2));

    const { to, subject = 'Email từ HR System', htmlContent, textContent } = req.body;

    // Validation
    if (!to) {
      console.error('❌ No recipient email provided');
      return res.status(400).json({ success: false, message: 'Email recipient required' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      console.error('❌ Invalid email format:', to);
      return res.status(400).json({ success: false, message: 'Invalid email format' });
    }

    console.log('✅ Email validation passed');

    // Gmail SMTP Configuration with enhanced settings
    console.log('🔧 Creating transporter...');
    const transporter = nodemailer.createTransporter({
      service: 'gmail',
      host: 'smtp.gmail.com',
      port: 587,
      secure: false, // Use TLS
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

    // Prepare email options
    const mailOptions = {
      from: '"Kiên Thành Tín HR" <nhansu@kienthanhtin.com>',
      to: to,
      subject: subject,
      text: textContent || 'Email này được gửi từ hệ thống HR của Kiên Thành Tín.',
      html: htmlContent || `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Email từ Hệ thống HR</h2>
          <p>Xin chào,</p>
          <p>Đây là email được gửi từ hệ thống quản lý nhân sự của <strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong>.</p>
          <hr style="border: 1px solid #eee; margin: 20px 0;">
          <p style="font-size: 12px; color: #666;">
            Email này được gửi tự động từ hệ thống. Vui lòng không reply trực tiếp.
            <br>Để liên hệ: nhansu@kienthanhtin.com | 0123456789
          </p>
        </div>
      `
    };

    console.log('📤 Sending email to:', to);
    console.log('📝 Subject:', subject);

    // Send email
    const info = await transporter.sendMail(mailOptions);

    console.log('✅ Email sent successfully!');
    console.log('📬 Message ID:', info.messageId);
    console.log('📊 Response:', info.response);

    return res.status(200).json({
      success: true,
      message: `Email sent successfully to ${to}`,
      messageId: info.messageId,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Email sending failed:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      code: error.code,
      command: error.command
    });

    // Enhanced error messages
    let errorMessage = error.message;
    if (error.code === 'EAUTH') {
      errorMessage = 'Email authentication failed. Please check credentials.';
    } else if (error.code === 'ENOTFOUND') {
      errorMessage = 'SMTP server not found. Please check network connection.';
    } else if (error.code === 'ECONNECTION') {
      errorMessage = 'Failed to connect to SMTP server.';
    }

    return res.status(500).json({
      success: false,
      message: `Failed to send email: ${errorMessage}`,
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
      timestamp: new Date().toISOString()
    });
  }
}