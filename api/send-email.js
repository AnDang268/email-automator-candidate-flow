/**
 * 📧 Vercel API Route - Real Email Sending
 * 
 * Serverless function để gửi email thật qua Vercel
 * Đọc Gmail credentials từ Supabase app_config
 */

import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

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
      textContent
    } = req.body;

    // Input validation for security
    if (!to || typeof to !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Valid recipient email is required'
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email format'
      });
    }

    // Subject length validation
    if (typeof subject !== 'string' || subject.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Subject must be a string with maximum 200 characters'
      });
    }

    // Initialize Supabase client - PRODUCTION VERSION
    const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://gfsokkduglehjdarnagf.supabase.co';
    const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29ra2R1Z2xlaGpkYXJuYWdmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQzNzE0MTAsImV4cCI6MjA0OTk0NzQxMH0.f0HCKa_lEv4q6Aw8o1RfVmGzBxNuW4l3Wii3rVHoJ1s';

    if (!supabaseUrl || !supabaseKey) {
      console.error('Missing Supabase credentials in environment variables');
      return res.status(500).json({
        success: false,
        message: 'Server configuration error: Missing database credentials'
      });
    }
    
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch Gmail credentials từ app_config
    const { data: gmailConfigs, error: configError } = await supabase
      .from('app_config')
      .select('key, value, encrypted_value, is_encrypted')
      .in('key', [
        'email.config.gmail',
        'email.smtp.gmail.password',
        'email.smtp.gmail.host',
        'email.smtp.gmail.port'
      ])
      .eq('is_active', true);

    if (configError) {
      console.error('Error fetching Gmail config:', configError);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch Gmail configuration from database'
      });
    }

    // Parse config values
    const config = {};
    gmailConfigs?.forEach(item => {
      if (item.key === 'email.config.gmail') {
        const gmailConfig = JSON.parse(item.value || '{}');
        config.user = gmailConfig.smtp_username;
        config.host = gmailConfig.smtp_host;
        config.port = gmailConfig.smtp_port;
      } else {
        const key = item.key.split('.').pop(); // get last part (password, host, port)
        config[key] = item.is_encrypted ? item.encrypted_value : item.value;
      }
    });

    // Use config from database first, then fallback to environment variables
    const GMAIL_USER = config.user || process.env.GMAIL_EMAIL || 'it@kienthanhtin.com';
    const GMAIL_APP_PASSWORD = config.password || process.env.GMAIL_APP_PASSWORD || 'dywf pumi yofk tpbv';
    const GMAIL_HOST = config.host || 'smtp.gmail.com';
    const GMAIL_PORT = config.port || '587';

    if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
      return res.status(500).json({
        success: false,
        message: 'Gmail credentials not found in database or environment variables'
      });
    }

    console.log('📧 Vercel: Sending real email:', {
      to: to?.substring(0, 3) + '***@***',
      subject,
      hasHtml: !!htmlContent,
      hasText: !!textContent
    });

    // Tạo nodemailer transporter với config từ database
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      host: GMAIL_HOST,
      port: parseInt(GMAIL_PORT),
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
      to: to?.substring(0, 3) + '***@***',
      response: 'Email sent successfully'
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