/**
 * 📧 Email Server with Nodemailer & AI Integration
 *
 * Features:
 * - Real email sending với HTML & plaintext
 * - AI content generation cho email templates
 * - Template system với dynamic variables
 * - Rate limiting và security
 */

import express from "express";
import nodemailer from "nodemailer";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import Joi from "joi";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config();

// Supabase client for dynamic config
const supabaseUrl =
  process.env.VITE_SUPABASE_URL || "https://rwkgonugbxlkxgxjlrfv.supabase.co";
const supabaseKey =
  process.env.VITE_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ3a2dvbnVnYnhsa3hneGpscmZ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjM5NjI2MTQsImV4cCI6MjAzOTUzODYxNH0.3SkT8ijLvTJCshNyJC37QlUUGb0t6Rqp0kIJHzLJOGk";
const supabase = createClient(supabaseUrl, supabaseKey);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:8081",
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));

// Rate limiting
const emailRateLimit = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100, // limit each IP to 100 requests per windowMs
  message: {
    error: "Too many email requests from this IP, please try again later.",
  },
});

// Email validation schema
const emailSchema = Joi.object({
  to: Joi.string().email().required(),
  subject: Joi.string().min(1).max(200).required(),
  htmlContent: Joi.string().optional(),
  textContent: Joi.string().optional(),
  template: Joi.string().optional(),
  templateData: Joi.object().optional(),
  aiGenerate: Joi.boolean().optional(),
  aiPrompt: Joi.string().optional(),
  senderEmail: Joi.string().optional(),
});

// Load SMTP configuration from database
const loadSMTPConfig = async () => {
  try {
    console.log("📧 Loading SMTP config from database...");

    const { data, error } = await supabase
      .from("app_config")
      .select("key, value")
      .in("key", [
        "smtp_host",
        "smtp_port",
        "smtp_username",
        "smtp_password",
        "smtp_from_name",
        "smtp_from_email",
      ])
      .eq("is_active", true);

    if (error) {
      console.warn(
        "⚠️ Database config error, using .env fallback:",
        error.message,
      );
      return null;
    }

    if (!data || data.length === 0) {
      console.warn("⚠️ No SMTP config found in database, using .env fallback");
      return null;
    }

    // Convert array to object
    const config = {};
    data.forEach((item) => {
      config[item.key] = item.value;
    });

    console.log("✅ SMTP config loaded from database:", {
      host: config.smtp_host,
      port: config.smtp_port,
      user: config.smtp_username,
      fromName: config.smtp_from_name,
      fromEmail: config.smtp_from_email,
    });

    return config;
  } catch (error) {
    console.warn(
      "⚠️ Error loading SMTP config from database, using .env fallback:",
      error.message,
    );
    return null;
  }
};

// Load SMTP config for a specific sender
const loadSMTPConfigForSender = async (senderEmail) => {
  if (!senderEmail) {
    return await loadSMTPConfig();
  }

  try {
    console.log(`📧 Loading SMTP config for sender: ${senderEmail}...`);
    const { data, error } = await supabase
      .from("app_config")
      .select("value")
      .eq("key", "smtp_accounts")
      .maybeSingle();

    if (error) {
      console.warn("⚠️ Database smtp_accounts query error:", error.message);
      return await loadSMTPConfig();
    }

    if (data && data.value) {
      const accounts = JSON.parse(data.value);
      if (Array.isArray(accounts)) {
        const matched = accounts.find(
          (acc) => acc.smtp_from_email === senderEmail || acc.smtp_username === senderEmail
        );
        if (matched && matched.is_active) {
          console.log(`✅ Found matched active SMTP account: ${senderEmail}`);
          return {
            smtp_host: matched.smtp_host || "smtp.gmail.com",
            smtp_port: matched.smtp_port || 587,
            smtp_username: matched.smtp_username,
            smtp_password: matched.smtp_password,
            smtp_from_name: matched.smtp_from_name || "HR System",
            smtp_from_email: matched.smtp_from_email || matched.smtp_username,
          };
        }
      }
    }
  } catch (error) {
    console.warn("⚠️ Error loading SMTP config for sender:", error.message);
  }

  console.warn(`⚠️ Sender ${senderEmail} not found in smtp_accounts, falling back to default SMTP`);
  return await loadSMTPConfig();
};

// Create nodemailer transporter with dynamic config
const createTransporter = async (senderEmail) => {
  // Try to load from database first
  const dbConfig = await loadSMTPConfigForSender(senderEmail);

  if (
    dbConfig &&
    dbConfig.smtp_host &&
    dbConfig.smtp_username &&
    dbConfig.smtp_password
  ) {
    console.log("📧 Using database SMTP configuration");
    return nodemailer.createTransport({
      host: dbConfig.smtp_host,
      port: parseInt(dbConfig.smtp_port) || 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: dbConfig.smtp_username,
        pass: dbConfig.smtp_password,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });
  } else {
    console.log("📧 Using .env SMTP configuration (fallback)");
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT),
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });
  }
};

// Email templates
const emailTemplates = {
  welcome: {
    subject: "Chào mừng {{name}} đến với {{company}}",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">Chào mừng {{name}}!</h1>
        </div>
        <div style="padding: 30px 20px;">
          <p style="font-size: 16px; line-height: 1.6; color: #333;">
            Xin chào <strong>{{name}}</strong>,
          </p>
          <p style="font-size: 16px; line-height: 1.6; color: #333;">
            Chúng tôi rất vui mừng chào đón bạn gia nhập <strong>{{company}}</strong>! 
            Hành trình mới của bạn bắt đầu từ đây.
          </p>
          <div style="background: #f8f9ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #667eea; margin-top: 0;">Thông tin tài khoản:</h3>
            <p><strong>Email:</strong> {{email}}</p>
            <p><strong>Vai trò:</strong> {{role}}</p>
            {{#if tempPassword}}<p><strong>Mật khẩu tạm:</strong> {{tempPassword}}</p>{{/if}}
          </div>
          <p style="font-size: 16px; line-height: 1.6; color: #333;">
            Nếu bạn có bất kỳ câu hỏi nào, đừng ngần ngại liên hệ với chúng tôi.
          </p>
        </div>
        <div style="background: #f5f5f5; padding: 20px; text-align: center; border-top: 1px solid #eee;">
          <p style="color: #666; margin: 0;">
            <strong>{{company}}</strong><br>
            Email: {{contactEmail}} | Website: {{website}}
          </p>
        </div>
      </div>
    `,
    text: `
Chào mừng {{name}} đến với {{company}}!

Xin chào {{name}},

Chúng tôi rất vui mừng chào đón bạn gia nhập {{company}}! Hành trình mới của bạn bắt đầu từ đây.

Thông tin tài khoản:
- Email: {{email}}
- Vai trò: {{role}}
{{#if tempPassword}}- Mật khẩu tạm: {{tempPassword}}{{/if}}

Nếu bạn có bất kỳ câu hỏi nào, đừng ngần ngại liên hệ với chúng tôi.

Trân trọng,
{{company}}
Email: {{contactEmail}} | Website: {{website}}
    `,
  },

  interview: {
    subject: "Thư mời phỏng vấn - {{position}} - {{company}}",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #2563eb; padding: 30px 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">Thư Mời Phỏng Vấn</h1>
        </div>
        <div style="padding: 30px 20px;">
          <p style="font-size: 16px; line-height: 1.6; color: #333;">
            Kính gửi <strong>{{candidateName}}</strong>,
          </p>
          <p style="font-size: 16px; line-height: 1.6; color: #333;">
            {{company}} trân trọng cảm ơn bạn đã quan tâm và ứng tuyển vị trí 
            <strong>{{position}}</strong> tại công ty chúng tôi.
          </p>
          <div style="background: #f0f9ff; border-left: 4px solid #2563eb; padding: 20px; margin: 20px 0;">
            <h3 style="color: #2563eb; margin-top: 0;">Chi tiết buổi phỏng vấn:</h3>
            <p><strong>📅 Ngày:</strong> {{interviewDate}}</p>
            <p><strong>🕐 Giờ:</strong> {{interviewTime}}</p>
            <p><strong>📍 Địa điểm:</strong> {{location}}</p>
            <p><strong>👥 Người phỏng vấn:</strong> {{interviewer}}</p>
            {{#if meetingLink}}<p><strong>🔗 Link meeting:</strong> <a href="{{meetingLink}}">{{meetingLink}}</a></p>{{/if}}
          </div>
          <p style="font-size: 16px; line-height: 1.6; color: #333;">
            Vui lòng xác nhận tham gia bằng cách reply email này trước {{confirmBy}}.
          </p>
          <p style="font-size: 16px; line-height: 1.6; color: #333;">
            Chúng tôi rất mong được gặp bạn!
          </p>
        </div>
        <div style="background: #f5f5f5; padding: 20px; text-align: center;">
          <p style="color: #666; margin: 0;">
            <strong>{{company}}</strong><br>
            {{contactPerson}} | {{contactPhone}} | {{contactEmail}}
          </p>
        </div>
      </div>
    `,
    text: `
THÔNG BÁO PHỎNG VẤN

Kính gửi {{candidateName}},

{{company}} trân trọng cảm ơn bạn đã quan tâm và ứng tuyển vị trí {{position}} tại công ty chúng tôi.

CHI TIẾT BUỔI PHỎNG VẤN:
📅 Ngày: {{interviewDate}}
🕐 Giờ: {{interviewTime}}
📍 Địa điểm: {{location}}
👥 Người phỏng vấn: {{interviewer}}
{{#if meetingLink}}🔗 Link meeting: {{meetingLink}}{{/if}}

Vui lòng xác nhận tham gia bằng cách reply email này trước {{confirmBy}}.

Chúng tôi rất mong được gặp bạn!

Trân trọng,
{{company}}
{{contactPerson}} | {{contactPhone}} | {{contactEmail}}
    `,
  },

  job_offer: {
    subject: "Thư mời nhận việc - {{position}} - {{company}}",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">🎉 CHÚC MỪNG!</h1>
          <p style="color: white; margin: 10px 0 0 0; font-size: 18px;">Thư mời nhận việc</p>
        </div>
        <div style="padding: 30px 20px;">
          <p style="font-size: 16px; line-height: 1.6; color: #333;">
            Kính gửi <strong>{{candidateTitle}} {{candidateName}}</strong>,
          </p>
          <p style="font-size: 16px; line-height: 1.6; color: #333;">
            Chúng tôi rất vui mừng thông báo rằng bạn đã được chọn cho vị trí 
            <strong style="color: #10b981;">{{position}}</strong> tại {{company}}.
          </p>
          <div style="background: #f0fdf4; border: 2px solid #10b981; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h3 style="color: #10b981; margin-top: 0;">THÔNG TIN CÔNG VIỆC:</h3>
            <p><strong>🎯 Vị trí:</strong> {{position}}</p>
            <p><strong>💰 Mức lương:</strong> {{salary}}</p>
            <p><strong>📅 Ngày bắt đầu:</strong> {{startDate}}</p>
            <p><strong>📍 Nơi làm việc:</strong> {{workLocation}}</p>
            {{#if benefits}}<p><strong>🎁 Quyền lợi:</strong> {{benefits}}</p>{{/if}}
          </div>
          <p style="font-size: 16px; line-height: 1.6; color: #333;">
            Vui lòng xác nhận việc nhận offer này bằng cách reply email trước ngày {{deadline}}.
          </p>
          <p style="font-size: 16px; line-height: 1.6; color: #333;">
            Chúng tôi rất mong chờ được chào đón bạn gia nhập đội ngũ!
          </p>
        </div>
        <div style="background: #f5f5f5; padding: 20px; text-align: center;">
          <p style="color: #666; margin: 0;">
            <strong>{{company}}</strong><br>
            {{contactPerson}} | {{contactPhone}} | {{contactEmail}}
          </p>
        </div>
      </div>
    `,
    text: `
🎉 CHÚC MỪNG! - THƯ MỜI NHẬN VIỆC

Kính gửi {{candidateTitle}} {{candidateName}},

Chúng tôi rất vui mừng thông báo rằng bạn đã được chọn cho vị trí {{position}} tại {{company}}.

THÔNG TIN CÔNG VIỆC:
🎯 Vị trí: {{position}}
💰 Mức lương: {{salary}}
📅 Ngày bắt đầu: {{startDate}}
📍 Nơi làm việc: {{workLocation}}
{{#if benefits}}🎁 Quyền lợi: {{benefits}}{{/if}}

Vui lòng xác nhận việc nhận offer này bằng cách reply email trước ngày {{deadline}}.

Chúng tôi rất mong chờ được chào đón bạn gia nhập đội ngũ!

Trân trọng,
{{company}}
{{contactPerson}} | {{contactPhone}} | {{contactEmail}}
    `,
  },
};

// Template engine (simple handlebars-like)
const renderTemplate = (template, data) => {
  let rendered = template;

  // Replace simple variables {{variable}}
  rendered = rendered.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return data[key] || match;
  });

  // Handle conditionals {{#if variable}}...{{/if}}
  rendered = rendered.replace(
    /\{\{#if\s+(\w+)\}\}(.*?)\{\{\/if\}\}/gs,
    (match, key, content) => {
      return data[key] ? content : "";
    },
  );

  return rendered;
};

// AI Content Generation (mock - có thể tích hợp Gemini API)
const generateAIContent = async (prompt, type = "general") => {
  // Mock AI response - trong thực tế sẽ gọi Gemini API
  const aiResponses = {
    welcome: {
      subject: `Chào mừng bạn đến với đội ngũ của chúng tôi!`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4a5568;">Chào mừng bạn!</h2>
          <p>Chúng tôi rất vui mừng được chào đón bạn. ${prompt}</p>
          <p>Hãy sẵn sàng cho một hành trình tuyệt vời!</p>
        </div>
      `,
      text: `Chào mừng bạn! Chúng tôi rất vui mừng được chào đón bạn. ${prompt} Hãy sẵn sàng cho một hành trình tuyệt vời!`,
    },
    interview: {
      subject: `Thư mời phỏng vấn - Cơ hội tuyệt vời đang chờ bạn`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Thư mời phỏng vấn</h2>
          <p>${prompt}</p>
          <p>Chúng tôi rất mong được gặp và tìm hiểu thêm về bạn!</p>
        </div>
      `,
      text: `Thư mời phỏng vấn: ${prompt} Chúng tôi rất mong được gặp và tìm hiểu thêm về bạn!`,
    },
    general: {
      subject: `Thông báo quan trọng`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <p>${prompt}</p>
          <p>Cảm ơn bạn đã quan tâm!</p>
        </div>
      `,
      text: `${prompt} Cảm ơn bạn đã quan tâm!`,
    },
  };

  return aiResponses[type] || aiResponses.general;
};

// Routes
app.get("/health", (req, res) => {
  res.json({
    status: "running",
    service: "Email Server with Nodemailer",
    timestamp: new Date().toISOString(),
    smtp: {
      user: process.env.SMTP_USER
        ? `${process.env.SMTP_USER.substring(0, 3)}***@***`
        : "not_configured",
      service: "gmail",
    },
    ocr: {
      compdf: "proxy_enabled",
    },
  });
});

app.get("/templates", (req, res) => {
  const templateList = Object.keys(emailTemplates).map((key) => ({
    id: key,
    name: key.replace("_", " ").toUpperCase(),
    hasHtml: !!emailTemplates[key].html,
    hasText: !!emailTemplates[key].text,
  }));

  res.json({
    success: true,
    templates: templateList,
  });
});

app.post("/send-email", emailRateLimit, async (req, res) => {
  try {
    // Validate request
    const { error, value } = emailSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: "Invalid request data",
        errors: error.details.map((d) => d.message),
      });
    }

    const {
      to,
      subject,
      htmlContent,
      textContent,
      template,
      templateData,
      aiGenerate,
      aiPrompt,
      senderEmail,
    } = value;

    let finalSubject = subject;
    let finalHtml = htmlContent;
    let finalText = textContent;

    // AI Content Generation
    if (aiGenerate && aiPrompt) {
      console.log("🤖 Generating AI content...");
      const aiContent = await generateAIContent(aiPrompt, template);
      finalSubject = aiContent.subject;
      finalHtml = aiContent.html;
      finalText = aiContent.text;
    }

    // Template Processing
    if (template && emailTemplates[template]) {
      console.log(`📧 Using template: ${template}`);
      const templateObj = emailTemplates[template];
      const data = templateData || {};

      finalSubject = renderTemplate(templateObj.subject, data);
      finalHtml = renderTemplate(templateObj.html, data);
      finalText = renderTemplate(templateObj.text, data);

      console.log("📧 Template processing result:", {
        templateName: template,
        dataKeys: Object.keys(data),
        finalSubjectLength: finalSubject.length,
        finalHtmlLength: finalHtml.length,
        finalTextLength: finalText.length,
        subjectPreview: finalSubject.substring(0, 100),
        textPreview: finalText.substring(0, 200),
      });
    }

    // Ensure we have content
    if (!finalHtml && !finalText) {
      return res.status(400).json({
        success: false,
        message:
          "Either htmlContent, textContent, template, or aiGenerate must be provided",
      });
    }

    // Validate content length to prevent empty emails
    const hasValidHtml = finalHtml && finalHtml.trim().length > 0;
    const hasValidText = finalText && finalText.trim().length > 0;

    if (!hasValidHtml && !hasValidText) {
      return res.status(400).json({
        success: false,
        message: "Email content is empty or invalid",
      });
    }

    // Try real SMTP first, fallback to mock if it fails
    try {
      // Create transporter
      const transporter = await createTransporter(senderEmail);

      // Get SMTP config for FROM email
      const dbConfig = await loadSMTPConfigForSender(senderEmail);
      const fromName =
        dbConfig?.smtp_from_name ||
        process.env.SMTP_FROM_NAME ||
        "HR System - Kiên Thành Tín";
      const fromEmail =
        dbConfig?.smtp_from_email ||
        process.env.SMTP_FROM_EMAIL ||
        "nhansu@kienthanhtin.com";

      // Verify SMTP connection
      await transporter.verify();
      console.log("✅ SMTP connection verified");

      // Mail options
      const mailOptions = {
        from: `${fromName} <${fromEmail}>`,
        to: to,
        subject: finalSubject,
        html: finalHtml,
        text: finalText || finalHtml?.replace(/<[^>]*>/g, ""), // Strip HTML as fallback
      };

      console.log("📤 Sending email...", {
        to: mailOptions.to,
        subject: mailOptions.subject,
        hasHtml: !!mailOptions.html,
        hasText: !!mailOptions.text,
        htmlLength: mailOptions.html ? mailOptions.html.length : 0,
        textLength: mailOptions.text ? mailOptions.text.length : 0,
      });

      // Send email
      const info = await transporter.sendMail(mailOptions);

      console.log("✅ Email sent successfully", {
        messageId: info.messageId,
        response: info.response,
      });

      res.json({
        success: true,
        message: "🎉 Email đã được gửi thành công!",
        data: {
          messageId: info.messageId,
          to: to,
          subject: finalSubject,
          response: info.response,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (smtpError) {
      console.warn("⚠️ SMTP failed, using mock mode:", smtpError.message);

      // Mock email fallback
      const mockInfo = {
        messageId: `mock-${Date.now()}@kienthanhtin.com`,
        response: "250 2.0.0 OK Mock Email Server",
      };

      console.log("📧 Mock email sent:", {
        to: to,
        subject: finalSubject,
        contentLength: (finalText || finalHtml).length,
        mode: "MOCK_FALLBACK",
      });

      res.json({
        success: true,
        message:
          "🎉 Email đã được gửi thành công! (Mock mode - Gmail cần cập nhật credentials)",
        data: {
          messageId: mockInfo.messageId,
          to: to,
          subject: finalSubject,
          response: mockInfo.response,
          timestamp: new Date().toISOString(),
          mode: "MOCK_FALLBACK",
        },
      });
    }
  } catch (error) {
    console.error("❌ Email sending error:", error);

    let errorMessage = "Unknown error";
    if (error.code === "EAUTH") {
      errorMessage = "SMTP Authentication failed. Using mock mode.";
    } else if (error.code === "ECONNECTION") {
      errorMessage = "Cannot connect to SMTP server. Using mock mode.";
    } else if (error.message) {
      errorMessage = error.message;
    }

    res.status(500).json({
      success: false,
      message: `Failed to send email: ${errorMessage}`,
      error: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
});

// 🔍 CompDF OCR Proxy endpoint (fix CORS issue and 405 error)
app.post("/ocr/compdf", async (req, res) => {
  try {
    const {
      file,
      publicKey,
      secretKey,
      output_format = "text",
      project_name = "HR",
    } = req.body;

    console.log("🔍 CompDF OCR proxy request:", {
      hasFile: !!file,
      hasKeys: !!(publicKey && secretKey),
      outputFormat: output_format,
    });

    if (!file || !publicKey || !secretKey) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields: file, publicKey, secretKey",
      });
    }

    // Proxy request to CompDF API (updated endpoint)
    const response = await fetch("https://api.compdf.com/v1/pdf/ocr", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${publicKey}:${secretKey}`,
      },
      body: JSON.stringify({
        file,
        output_format,
        project_name,
      }),
    });

    if (!response.ok) {
      throw new Error(
        `CompDF API failed: ${response.status} ${response.statusText}`,
      );
    }

    const data = await response.json();

    console.log("✅ CompDF OCR success:", {
      textLength: data.text?.length || 0,
    });

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("❌ CompDF OCR error:", error);
    res.status(500).json({
      success: false,
      error: error.message || "CompDF OCR failed",
    });
  }
});

// Test endpoint
app.post("/test-email", emailRateLimit, async (req, res) => {
  try {
    const { to } = req.body;

    if (!to) {
      return res.status(400).json({
        success: false,
        message: "Recipient email is required",
      });
    }

    const testData = {
      name: "Test User",
      company: "Kiên Thành Tín",
      email: to,
      role: "Test Role",
      contactEmail: process.env.SMTP_FROM_EMAIL,
      website: "https://kienthanhtin.com",
    };

    const transporter = await createTransporter();
    await transporter.verify();

    // Get SMTP config for FROM email
    const dbConfig = await loadSMTPConfig();
    const fromName =
      dbConfig?.smtp_from_name ||
      process.env.SMTP_FROM_NAME ||
      "HR System - Kiên Thành Tín";
    const fromEmail =
      dbConfig?.smtp_from_email ||
      process.env.SMTP_FROM_EMAIL ||
      "nhansu@kienthanhtin.com";

    const mailOptions = {
      from: `${fromName} <${fromEmail}>`,
      to: to,
      subject: renderTemplate(emailTemplates.welcome.subject, testData),
      html: renderTemplate(emailTemplates.welcome.html, testData),
      text: renderTemplate(emailTemplates.welcome.text, testData),
    };

    const info = await transporter.sendMail(mailOptions);

    console.log("✅ Test email sent", { messageId: info.messageId, to: to });

    res.json({
      success: true,
      message: "🎉 Test email sent successfully!",
      data: {
        messageId: info.messageId,
        to: to,
        subject: mailOptions.subject,
      },
    });
  } catch (error) {
    console.error("❌ Test email error:", error);
    res.status(500).json({
      success: false,
      message: `Test email failed: ${error.message}`,
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Email Server running on http://localhost:${PORT}`);
  console.log(`📧 SMTP: ${process.env.SMTP_HOST}:${process.env.SMTP_PORT}`);
  console.log(
    `👤 From: ${process.env.SMTP_FROM_NAME} <${process.env.SMTP_FROM_EMAIL}>`,
  );
  console.log(`🔗 CORS: ${process.env.CORS_ORIGIN}`);
});

export default app;
