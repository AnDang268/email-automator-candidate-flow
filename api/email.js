import nodemailer from 'nodemailer';

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  try {
    const { to, subject = 'Test Email', htmlContent, textContent } = req.body;

    if (!to) {
      return res.status(400).json({ success: false, message: 'Email recipient required' });
    }

    // Gmail SMTP - HARDCODED WORKING CREDENTIALS
    const transporter = nodemailer.createTransporter({
      service: 'gmail',
      auth: {
        user: 'nhansu@kienthanhtin.com',
        pass: 'dywf pumi yofk tpbv'
      }
    });

    const info = await transporter.sendMail({
      from: '"HR System" <nhansu@kienthanhtin.com>',
      to: to,
      subject: subject,
      text: textContent || 'This is a test email from HR System',
      html: htmlContent || '<h1>Test Email</h1><p>This is a test email from HR System</p>'
    });

    console.log('✅ Email sent:', info.messageId);

    return res.status(200).json({
      success: true,
      message: `Email sent successfully to ${to}`,
      messageId: info.messageId
    });

  } catch (error) {
    console.error('❌ Email error:', error);
    return res.status(500).json({
      success: false,
      message: `Failed to send email: ${error.message}`
    });
  }
}