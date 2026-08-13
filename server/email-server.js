/**
 * 📧 Real Email Backend Server
 *
 * Node.js server sử dụng nodemailer để gửi email thật
 * Chạy độc lập trên port 3001
 */

import express from "express";
import nodemailer from "nodemailer";
import cors from "cors";

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: "50mb" })); // Increase limit for large PDF files
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Gmail SMTP config - use consistent credentials from .env
let GMAIL_USER = process.env.GMAIL_EMAIL || "nhansu@kienthanhtin.com";
let GMAIL_APP_PASSWORD =
  process.env.GMAIL_APP_PASSWORD || "dywf pumi yofk tpbv";

// Tạo nodemailer transporter cho Google Workspace
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: GMAIL_USER,
    pass: GMAIL_APP_PASSWORD,
  },
  tls: {
    rejectUnauthorized: false, // Allow self-signed certificates for testing
  },
});

// Test connection at startup
transporter.verify((error, success) => {
  if (error) {
    console.error("❌ SMTP Connection failed:", error);
  } else {
    console.log("✅ SMTP Server ready:", success);
  }
});

// Email sending endpoint
app.post("/send-email", async (req, res) => {
  try {
    const {
      to,
      subject = "Email từ HR System",
      htmlContent,
      textContent,
      template,
      templateData,
      aiGenerate,
      aiPrompt,
      attachments,
    } = req.body;

    console.log("📧 Sending real email:", {
      to,
      subject,
      hasHtml: !!htmlContent,
      hasText: !!textContent,
      template,
      aiGenerate,
      hasAttachments: !!(attachments && attachments.length),
    });

    // Tạo email options
    const mailOptions = {
      from: `HR System <${GMAIL_USER}>`,
      to: to,
      subject: subject,
      text: textContent,
      html: htmlContent,
      attachments: attachments || undefined,
    };

    // Gửi email thật
    const info = await transporter.sendMail(mailOptions);

    console.log("✅ Email sent successfully:", {
      messageId: info.messageId,
      to: to,
      response: info.response,
    });

    res.json({
      success: true,
      message: `Email đã được gửi thành công tới ${to}`,
      data: {
        messageId: info.messageId,
        to: to,
        subject: subject,
        timestamp: new Date().toISOString(),
        response: info.response,
      },
    });
  } catch (error) {
    console.error("❌ Email sending error:", error);

    res.status(500).json({
      success: false,
      message: error.message || "Failed to send email",
      error: process.env.NODE_ENV === "development" ? error : undefined,
    });
  }
});

// 🔍 CompDF OCR Proxy endpoint (fix CORS issue)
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

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "running",
    timestamp: new Date().toISOString(),
    smtp: {
      user: GMAIL_USER
        ? `${GMAIL_USER.substring(0, 3)}***@***`
        : "not_configured",
      service: "gmail",
    },
    ocr: {
      compdf: "proxy_enabled",
    },
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Email Backend Server running on http://localhost:${PORT}`);
  console.log(`📧 Using Gmail SMTP: ${GMAIL_USER?.substring(0, 3)}***@***`);
  console.log(`🔍 Health check: http://localhost:${PORT}/health`);
});
