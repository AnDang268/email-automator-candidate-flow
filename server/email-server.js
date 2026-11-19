/**
 * 📧 Real Email Backend Server
 *
 * Node.js server sử dụng nodemailer để gửi email thật
 * Chạy độc lập trên port 3001
 */

import express from "express";
import nodemailer from "nodemailer";
import cors from "cors";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config();

const app = express();
const PORT = 3001;
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
if (!supabaseUrl || !supabaseKey) {
  throw new Error("Email server requires Supabase URL and anon key environment variables.");
}
const supabase = createClient(supabaseUrl, supabaseKey);

// Middleware
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:8080",
  }),
);
app.use(express.json({ limit: "10mb" }));

const requireHrUser = async (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  try {
    const accessToken = authorization.slice("Bearer ".length).trim();
    const requestSupabase = createClient(supabaseUrl, supabaseKey, {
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

    const allowedRoles = ["admin", "super_admin", "hr_admin", "hr_staff"];
    if (
      !profile ||
      profile.is_active === false ||
      (!allowedRoles.includes(profile.role) &&
        !allowedRoles.includes(profile.role_code))
    ) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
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

const GMAIL_USER = process.env.GMAIL_EMAIL || process.env.GMAIL_USERNAME;
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD;

if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
  throw new Error(
    "Email server requires GMAIL_EMAIL (or GMAIL_USERNAME) and GMAIL_APP_PASSWORD.",
  );
}

// Tạo nodemailer transporter cho Google Workspace
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: GMAIL_USER,
    pass: GMAIL_APP_PASSWORD,
  },
});

// Test connection at startup
transporter.verify((error, success) => {
  if (error) {
    console.error("SMTP connection failed", {
      name: error instanceof Error ? error.name : "UnknownError",
      code: error?.code,
    });
  } else {
    console.log("SMTP server ready", { ready: success });
  }
});

// Email sending endpoint
app.post(["/send-email", "/email"], requireHrUser, async (req, res) => {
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

    if (
      typeof to !== "string" ||
      to.length > 320 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) ||
      typeof subject !== "string" ||
      subject.length > 200 ||
      /[\r\n]/.test(subject) ||
      (!htmlContent && !textContent) ||
      (htmlContent !== undefined &&
        (typeof htmlContent !== "string" || htmlContent.length > 8 * 1024 * 1024)) ||
      (textContent !== undefined &&
        (typeof textContent !== "string" || textContent.length > 8 * 1024 * 1024))
    ) {
      return res.status(400).json({ success: false, message: "Invalid email request" });
    }

    if (
      attachments !== undefined &&
      (!Array.isArray(attachments) ||
        attachments.length > 5 ||
        attachments.some(
          (attachment) =>
            !attachment ||
            typeof attachment.filename !== "string" ||
            attachment.filename.length > 255 ||
            /[\\/\r\n]/.test(attachment.filename) ||
            typeof attachment.content !== "string" ||
            attachment.content.length < 4 ||
            attachment.content.length > 10 * 1024 * 1024 ||
            !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
              attachment.content,
            ) ||
            typeof attachment.contentType !== "string" ||
            attachment.contentType.length > 127 ||
            !/^[\w.+-]+\/[\w.+-]+$/.test(attachment.contentType)
        ))
    ) {
      return res.status(400).json({ success: false, message: "Invalid attachments" });
    }

    // Tạo email options
    const mailOptions = {
      from: `HR System <${GMAIL_USER}>`,
      to: to,
      subject: subject,
      text: textContent,
      html: htmlContent,
      attachments: attachments?.map((attachment) => ({
        filename: attachment.filename,
        content: Buffer.from(attachment.content, "base64"),
        contentType: attachment.contentType,
      })),
    };

    // Gửi email thật
    const info = await transporter.sendMail(mailOptions);

    console.log("Email sent successfully", { messageId: info.messageId });

    return res.json({
      success: true,
      message: "Email sent successfully",
      data: {
        messageId: info.messageId,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Email sending failed", {
      name: error instanceof Error ? error.name : "UnknownError",
      code: error?.code,
    });
    return res.status(500).json({
      success: false,
      message: "Email delivery failed",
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
  console.log(`🔍 Health check: http://localhost:${PORT}/health`);
});
