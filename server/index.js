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
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseAnonKey =
  process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
  throw new Error("Email server requires Supabase URL, anon key, and service role key.");
}
const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:8080",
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

const requireHrUser = async (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  try {
    const accessToken = authorization.slice("Bearer ".length).trim();
    const requestSupabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { Authorization: authorization } },
    });
    const { data: authData, error: authError } =
      await requestSupabase.auth.getUser(accessToken);
    if (authError || !authData.user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const { data: profile, error: profileError } = await requestSupabase
      .from("profiles")
      .select("role, role_code, is_active")
      .eq("id", authData.user.id)
      .maybeSingle();
    if (profileError) throw profileError;

    const allowedRoles = ["admin", "hr_admin", "hr_staff"];
    if (
      !profile ||
      profile.is_active === false ||
      (!allowedRoles.includes(profile.role) &&
        !allowedRoles.includes(profile.role_code) &&
        profile.role_code !== "super_admin")
    ) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    req.authUserId = authData.user.id;
    return next();
  } catch (error) {
    console.error("Email request authorization failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return res
      .status(500)
      .json({ success: false, message: "Authorization check failed" });
  }
};

// Email validation schema
const emailSchema = Joi.object({
  to: Joi.string().email().max(320).required(),
  subject: Joi.string().min(1).max(200).pattern(/^[^\r\n]*$/).required(),
  htmlContent: Joi.string().max(8 * 1024 * 1024).optional(),
  textContent: Joi.string().max(8 * 1024 * 1024).optional(),
  template: Joi.string().optional(),
  templateData: Joi.object().optional(),
  aiGenerate: Joi.boolean().optional(),
  aiPrompt: Joi.string().max(10_000).optional(),
  senderEmail: Joi.string().email().max(320).optional(),
  attachments: Joi.array()
    .items(
      Joi.object({
        filename: Joi.string().min(1).max(255).pattern(/^[^\\/\r\n]+$/).required(),
        content: Joi.string()
          .min(4)
          .max(10 * 1024 * 1024)
          .pattern(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/)
          .required(),
        contentType: Joi.string()
          .max(127)
          .pattern(/^[\w.+-]+\/[\w.+-]+$/)
          .required(),
      }).unknown(false),
    )
    .max(5)
    .optional(),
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
      fromName: config.smtp_from_name,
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
    console.log("Loading SMTP config for a sender");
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
          console.log("Found matching active SMTP account");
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

  console.warn("Requested sender is unavailable; using default SMTP configuration");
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
      secure: Number.parseInt(dbConfig.smtp_port, 10) === 465,
      auth: {
        user: dbConfig.smtp_username,
        pass: dbConfig.smtp_password,
      },
      tls: {
        rejectUnauthorized: true,
      },
    });
  } else {
    const smtpPort = Number.parseInt(process.env.SMTP_PORT || "", 10);
    if (
      !process.env.SMTP_HOST ||
      !smtpPort ||
      !process.env.SMTP_USER ||
      !process.env.SMTP_PASSWORD
    ) {
      throw new Error("SMTP environment configuration is incomplete");
    }

    console.log("Using SMTP environment configuration");
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
      tls: {
        rejectUnauthorized: true,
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

app.post(["/send-email", "/email"], emailRateLimit, requireHrUser, async (req, res) => {
  try {
    // Validate request
    const { error, value } = emailSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: "Invalid request data",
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
      attachments,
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
    if (
      template &&
      Object.prototype.hasOwnProperty.call(emailTemplates, template)
    ) {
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

    if (
      typeof finalSubject !== "string" ||
      finalSubject.length > 200 ||
      /[\r\n]/.test(finalSubject)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid email subject",
      });
    }

    const transporter = await createTransporter(senderEmail);
    const dbConfig = await loadSMTPConfigForSender(senderEmail);
    const fromName =
      dbConfig?.smtp_from_name || process.env.SMTP_FROM_NAME || "HR System";
    const fromEmail = dbConfig?.smtp_from_email || process.env.SMTP_FROM_EMAIL;
    if (!fromEmail) throw new Error("SMTP sender address is not configured");

    await transporter.verify();
    const mailOptions = {
      from: `${fromName} <${fromEmail}>`,
      to,
      subject: finalSubject,
      html: finalHtml,
      text: finalText || finalHtml?.replace(/<[^>]*>/g, ""),
      attachments: attachments?.map((attachment) => ({
        filename: attachment.filename,
        content: Buffer.from(attachment.content, "base64"),
        contentType: attachment.contentType,
      })),
    };
    console.log("Sending email", {
      hasHtml: !!mailOptions.html,
      hasText: !!mailOptions.text,
      htmlLength: mailOptions.html ? mailOptions.html.length : 0,
      textLength: mailOptions.text ? mailOptions.text.length : 0,
    });

    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent successfully", { messageId: info.messageId });
    return res.json({
      success: true,
      message: "Email sent successfully",
      data: {
        messageId: info.messageId,
        to,
        subject: finalSubject,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Email sending failed", {
      name: error instanceof Error ? error.name : "UnknownError",
      code: error?.code,
    });

    const errorMessage =
      error?.code === "EAUTH"
        ? "SMTP authentication failed"
        : error?.code === "ECONNECTION"
          ? "Cannot connect to SMTP server"
          : "Email delivery failed";

    return res.status(500).json({
      success: false,
      message: `Failed to send email: ${errorMessage}`,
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
app.post("/test-email", emailRateLimit, requireHrUser, async (req, res) => {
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

    console.log("Test email sent", { messageId: info.messageId });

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
});

export default app;
