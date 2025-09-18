/**
 * 📧 Real Email Backend Server
 * 
 * Node.js server sử dụng nodemailer để gửi email thật
 * Chạy độc lập trên port 3001
 */

import express from 'express';
import nodemailer from 'nodemailer';
import cors from 'cors';

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Gmail SMTP config - use consistent credentials from .env
let GMAIL_USER = process.env.GMAIL_EMAIL || 'nhansu@kienthanhtin.com';
let GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD || 'dywf pumi yofk tpbv';

// Tạo nodemailer transporter cho Google Workspace
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: GMAIL_USER,
    pass: GMAIL_APP_PASSWORD
  },
  tls: {
    rejectUnauthorized: false // Allow self-signed certificates for testing
  }
});

// Test connection at startup
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ SMTP Connection failed:', error);
  } else {
    console.log('✅ SMTP Server ready:', success);
  }
});

// Email sending endpoint
app.post('/send-email', async (req, res) => {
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

    console.log('📧 Sending real email:', {
      to,
      subject,
      hasHtml: !!htmlContent,
      hasText: !!textContent,
      template,
      aiGenerate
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

    console.log('✅ Email sent successfully:', {
      messageId: info.messageId,
      to: to,
      response: info.response
    });

    res.json({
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
    console.error('❌ Email sending error:', error);
    
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to send email',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'running',
    timestamp: new Date().toISOString(),
    smtp: {
      user: GMAIL_USER ? `${GMAIL_USER.substring(0, 3)}***@***` : 'not_configured',
      service: 'gmail'
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Email Backend Server running on http://localhost:${PORT}`);
  console.log(`📧 Using Gmail SMTP: ${GMAIL_USER?.substring(0, 3)}***@***`);
  console.log(`🔍 Health check: http://localhost:${PORT}/health`);
});