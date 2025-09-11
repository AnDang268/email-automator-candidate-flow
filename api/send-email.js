/**
 * 📧 Vercel API Route - Real Email Sending
 * 
 * Serverless function để gửi email thật qua Vercel
 */

import nodemailer from 'nodemailer';

export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed'
    });
  }

  try {
    const {
      to,
      subject = 'Email từ HR System',
      htmlContent,
      textContent,
      template,
      templateData,
      aiGenerate,
      aiPrompt
    } = req.body;

    // Gmail SMTP config từ environment variables - PHẢI CẤU HÌNH TRONG VERCEL
    const GMAIL_USER = process.env.GMAIL_USER;
    const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD;
    
    if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
      return res.status(500).json({
        success: false,
        message: 'Gmail credentials not configured in Vercel environment variables'
      });
    }

    console.log('📧 Vercel: Sending real email:', {
      to,
      subject,
      hasHtml: !!htmlContent,
      hasText: !!textContent,
      template,
      aiGenerate
    });

    // Tạo nodemailer transporter
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: GMAIL_USER,
        pass: GMAIL_APP_PASSWORD
      }
    });

    // Tạo email options
    const mailOptions = {
      from: `HR System <${GMAIL_USER}>`,
      to: to,
      subject: subject,
      text: textContent,
      html: htmlContent
    };

    // Gửi email thật
    const info = await transporter.sendMail(mailOptions);

    console.log('✅ Vercel: Email sent successfully:', {
      messageId: info.messageId,
      to: to,
      response: info.response
    });

    return res.status(200).json({
      success: true,
      message: `Email đã được gửi thành công tới ${to}`,
      data: {
        messageId: info.messageId,
        to: to,
        subject: subject,
        timestamp: new Date().toISOString(),
        response: info.response
      }
    });

  } catch (error) {
    console.error('❌ Vercel Email error:', error);
    
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to send email via Vercel',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
}