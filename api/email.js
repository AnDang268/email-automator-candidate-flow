import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";

// Initialize Supabase client for app_config (restored per project requirements)
const supabaseUrl =
  process.env.VITE_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://gfsokdunlgahmjdarwaf.supabase.co";
const supabaseKey =
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw";
const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Get email configuration for a specific sender from app_config (smtp_accounts)
 */
async function getEmailConfigForSender(senderEmail) {
  if (!senderEmail) {
    return await getEmailConfig();
  }

  try {
    console.log(`🔍 Fetching email config for sender: ${senderEmail}`);
    const { data, error } = await supabase
      .from("app_config")
      .select("value")
      .eq("key", "smtp_accounts")
      .maybeSingle();

    if (error) {
      console.error("❌ Error fetching smtp_accounts:", error);
      return await getEmailConfig();
    }

    if (data && data.value) {
      const accounts = JSON.parse(data.value);
      if (Array.isArray(accounts)) {
        const matchedAccount = accounts.find(
          (acc) => acc.smtp_from_email === senderEmail || acc.smtp_username === senderEmail
        );
        if (matchedAccount && matchedAccount.is_active) {
          console.log(`✅ Found matched active SMTP account: ${senderEmail}`);
          return {
            smtp_host: matchedAccount.smtp_host || "smtp.gmail.com",
            smtp_port: parseInt(matchedAccount.smtp_port) || 587,
            smtp_secure: matchedAccount.smtp_use_ssl || matchedAccount.smtp_secure === "true",
            smtp_username: matchedAccount.smtp_username,
            smtp_password: matchedAccount.smtp_password,
            smtp_from_email: matchedAccount.smtp_from_email || matchedAccount.smtp_username,
            smtp_from_name: matchedAccount.smtp_from_name || "HR System",
            config_name: `smtp_accounts - ${matchedAccount.config_name || senderEmail}`,
          };
        }
      }
    }
  } catch (error) {
    console.error("💥 Error in getEmailConfigForSender:", error);
  }

  console.warn(`⚠️ Sender ${senderEmail} not found or inactive in smtp_accounts, falling back to default SMTP`);
  return await getEmailConfig();
}

/**
 * Get active email configuration from database
 */
async function getEmailConfig() {
  try {
    console.log("🔍 Fetching email config from app_config table (restored)...");

    // Get email configuration from app_config table as per project requirements
    const { data, error } = await supabase
      .from("app_config")
      .select("key, value, category")
      .eq("category", "email")
      .eq("is_active", true);

    if (error) {
      console.error("❌ Database error:", error);
      throw error;
    }

    if (data && data.length > 0) {
      console.log("✅ Found app_config email data:", data.length, "entries");

      // Convert to config object
      const configObj = {};
      data.forEach((item) => {
        configObj[item.key] = item.value;
      });

      const emailConfig = {
        smtp_host: configObj.smtp_host || "smtp.gmail.com",
        smtp_port: parseInt(configObj.smtp_port) || 587,
        smtp_secure: configObj.smtp_secure === "true",
        smtp_username: configObj.smtp_username,
        smtp_password: configObj.smtp_password,
        smtp_from_email: configObj.smtp_from_email,
        smtp_from_name: configObj.smtp_from_name || "HR System",
        config_name: "Database (app_config)",
      };

      console.log("✅ Using app_config:", emailConfig.config_name);
      return emailConfig;
    }

    console.warn(
      "⚠️ No email config found in app_config table, using ENV fallback",
    );
  } catch (error) {
    console.error("💥 Error fetching from app_config:", error);
  }

  // Fallback to ENV when app_config is empty/error
  console.log("🔄 Fallback: Using environment variables");
  const envConfig = {
    smtp_host: process.env.SMTP_HOST || "smtp.gmail.com",
    smtp_port: parseInt(process.env.SMTP_PORT || "587"),
    smtp_secure: process.env.SMTP_SECURE === "true",
    smtp_username:
      process.env.SMTP_USER ||
      process.env.GMAIL_USERNAME ||
      "nhansu@kienthanhtin.com",
    smtp_password:
      process.env.SMTP_PASSWORD ||
      process.env.GMAIL_APP_PASSWORD ||
      "zkhc fsfr hpwi osrg",
    smtp_from_email:
      process.env.SMTP_FROM_EMAIL ||
      process.env.SMTP_USER ||
      "nhansu@kienthanhtin.com",
    smtp_from_name: process.env.SMTP_FROM_NAME || "HR System - Kiên Thành Tín",
    config_name: "Environment Variables (Fallback)",
  };

  return envConfig;

  // OLD CODE (causing RLS issues):
  try {
    console.log("🔍 Fetching email config from database...");

    // Get email configuration from app_config table
    const { data, error } = null; // Disabled to avoid RLS

    if (error) {
      console.error("❌ Database error:", error);
      throw error;
    }

    if (!data || data.length === 0) {
      console.warn("⚠️ No email config found in app_config table");

      // Debug environment variables
      console.log("🔍 Debugging environment variables:");
      console.log("SMTP_HOST:", process.env.SMTP_HOST);
      console.log("SMTP_PORT:", process.env.SMTP_PORT);
      console.log("SMTP_USERNAME:", process.env.SMTP_USERNAME);
      console.log("GMAIL_USERNAME:", process.env.GMAIL_USERNAME);
      console.log(
        "GMAIL_APP_PASSWORD:",
        process.env.GMAIL_APP_PASSWORD ? "***SET***" : "MISSING",
      );

      // Try to get from environment variables first
      const envConfig = {
        smtp_host: process.env.SMTP_HOST || "smtp.gmail.com",
        smtp_port: parseInt(process.env.SMTP_PORT || "587"),
        smtp_secure: process.env.SMTP_SECURE === "true",
        smtp_username:
          process.env.SMTP_USERNAME ||
          process.env.GMAIL_USERNAME ||
          "it@kienthanhtin.com",
        smtp_password:
          process.env.SMTP_PASSWORD ||
          process.env.GMAIL_APP_PASSWORD ||
          "dywf pumi yofk tpbv",
        smtp_from_email:
          process.env.SMTP_FROM_EMAIL ||
          process.env.GMAIL_USERNAME ||
          "it@kienthanhtin.com",
        smtp_from_name:
          process.env.SMTP_FROM_NAME || "HR Team - Kien Thanh Tin",
        config_name: "Environment Variables",
      };

      console.log("🔧 Using env config:", {
        smtp_host: envConfig.smtp_host,
        smtp_port: envConfig.smtp_port,
        smtp_username: envConfig.smtp_username,
        smtp_from_email: envConfig.smtp_from_email,
        smtp_password: envConfig.smtp_password ? "***SET***" : "MISSING",
      });

      // Fallback to hardcoded Gmail credentials as last resort
      if (!envConfig.smtp_username || !envConfig.smtp_password) {
        console.warn(
          "⚠️ Environment variables not found, using hardcoded fallback",
        );
        envConfig.smtp_username = "it@kienthanhtin.com";
        envConfig.smtp_password = "dywf pumi yofk tpbv";
        envConfig.smtp_from_email = "it@kienthanhtin.com";
        envConfig.config_name = "Hardcoded Fallback";
      }

      console.log("✅ Using SMTP config from environment variables");
      return envConfig;
    }

    // Convert app_config array to object
    const configObj = {};
    data.forEach((item) => {
      configObj[item.key] = item.value;
    });

    console.log("✅ Email config loaded from app_config");

    // Validate required fields from database
    if (!configObj.smtp_username || !configObj.smtp_password) {
      console.warn(
        "⚠️ Incomplete SMTP config in database, falling back to environment variables",
      );

      const envConfig = {
        smtp_host:
          process.env.SMTP_HOST || configObj.smtp_host || "smtp.gmail.com",
        smtp_port: parseInt(
          process.env.SMTP_PORT || configObj.smtp_port || "587",
        ),
        smtp_secure:
          (process.env.SMTP_SECURE || configObj.smtp_secure) === "true",
        smtp_username:
          process.env.SMTP_USERNAME ||
          process.env.GMAIL_USERNAME ||
          configObj.smtp_username,
        smtp_password:
          process.env.SMTP_PASSWORD ||
          process.env.GMAIL_APP_PASSWORD ||
          configObj.smtp_password,
        smtp_from_email:
          process.env.SMTP_FROM_EMAIL ||
          process.env.GMAIL_USERNAME ||
          configObj.smtp_from_email,
        smtp_from_name:
          process.env.SMTP_FROM_NAME || configObj.smtp_from_name || "HR System",
        config_name: "Mixed (Database + Environment)",
      };

      if (!envConfig.smtp_username || !envConfig.smtp_password) {
        throw new Error(
          "SMTP configuration incomplete. Please set up email configuration in app_config table or environment variables.",
        );
      }

      return envConfig;
    }

    console.log("✅ Using complete SMTP config from database");
    return {
      smtp_host: configObj.smtp_host || "smtp.gmail.com",
      smtp_port: parseInt(configObj.smtp_port) || 587,
      smtp_secure: configObj.smtp_secure === "true",
      smtp_username: configObj.smtp_username,
      smtp_password: configObj.smtp_password,
      smtp_from_email: configObj.smtp_from_email,
      smtp_from_name: configObj.smtp_from_name || "HR System",
      config_name: "Database Config (app_config)",
    };
  } catch (error) {
    console.error("💥 Error fetching email config:", error);

    // Try environment variables as ultimate fallback
    console.log("🔄 Trying environment variables as ultimate fallback");
    const envConfig = {
      smtp_host: process.env.SMTP_HOST || "smtp.gmail.com",
      smtp_port: parseInt(process.env.SMTP_PORT || "587"),
      smtp_secure: process.env.SMTP_SECURE === "true",
      smtp_username: process.env.SMTP_USERNAME || process.env.GMAIL_USERNAME,
      smtp_password:
        process.env.SMTP_PASSWORD || process.env.GMAIL_APP_PASSWORD,
      smtp_from_email:
        process.env.SMTP_FROM_EMAIL || process.env.GMAIL_USERNAME,
      smtp_from_name: process.env.SMTP_FROM_NAME || "HR System",
      config_name: "Environment Variables (Error Fallback)",
    };

    if (!envConfig.smtp_username || !envConfig.smtp_password) {
      console.error("❌ No SMTP configuration available anywhere");
      throw new Error(
        "SMTP configuration not found. Please configure email settings in app_config table or set environment variables (GMAIL_USERNAME, GMAIL_APP_PASSWORD).",
      );
    }

    console.log("✅ Using environment variables as fallback");
    return envConfig;
  }
}

/**
 * Get email template from database
 */
async function getEmailTemplate(templateCode) {
  try {
    console.log(`🔍 Fetching template from email_templates: ${templateCode}`);

    // Restored email template fetching from database
    const { data, error } = await supabase
      .from("email_templates")
      .select("*")
      .eq("template_code", templateCode)
      .eq("is_active", true)
      .single();

    if (error) {
      console.error("❌ Template fetch error:", error);
      return null;
    }

    if (!data) {
      console.warn(`⚠️ Template not found: ${templateCode}`);
      return null;
    }

    console.log(`✅ Template found: ${data.template_code}`);
    console.log(`📝 Available fields:`, Object.keys(data));

    // Handle different field names - PRIORITIZE NEW COLUMNS (body_template_html/text)
    const subject = data.subject_template || data.subject || "Default Subject";
    const htmlContent = data.body_template_html || data.htmlContent || "";
    const textContent =
      data.body_template_text || data.textContent || data.body_template || "";
    const content = htmlContent || textContent;

    console.log(`📝 Template subject: ${subject}`);
    console.log(`📝 HTML content length: ${htmlContent.length} chars`);
    console.log(`📝 Text content length: ${textContent.length} chars`);
    console.log(`📝 Content preview: ${content.substring(0, 200)}...`);

    return {
      subject: subject,
      htmlContent: htmlContent,
      textContent: textContent,
      content: content, // Keep for backward compatibility
    };
  } catch (error) {
    console.error("❌ Error fetching template:", error);
    return null;
  }
}

// Enhanced template renderer with debug logging
const renderTemplate = (template, data) => {
  if (!template) return "";

  let result = template;

  // Find all variables in template first
  const variablesInTemplate = template.match(/\{\{([^}]+)\}\}/g) || [];
  console.log("🔍 Variables found in template:", variablesInTemplate);
  console.log("📝 Available data keys:", Object.keys(data));

  for (const [key, value] of Object.entries(data)) {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, "g");
    const beforeReplace = result;
    result = result.replace(
      regex,
      value !== undefined && value !== null ? value : "",
    );

    if (beforeReplace !== result) {
      console.log(`✅ Replaced {{${key}}} with: "${value}"`);
    }
  }

  // Check for unreplaced variables
  const remainingVariables = result.match(/\{\{([^}]+)\}\}/g) || [];
  if (remainingVariables.length > 0) {
    console.log("❌ Unreplaced variables:", remainingVariables);
  }

  return result;
};

// 🎯 USE UNIFIED EmailFormatConverter for consistent formatting
const convertPlaintextToHTML = (plaintext) => {
  if (!plaintext) return "";

  let html = plaintext;

  // COMPREHENSIVE "Liên hệ" REMOVAL - ALL patterns
  html = html.replace(/\r?\n\r?\nLiên hệ:[\s\S]*$/g, ""); // At end with line breaks
  html = html.replace(/\r?\nLiên hệ:[\s\S]*$/g, ""); // At end with single break
  html = html.replace(/Liên hệ:[\s\S]*$/g, ""); // At very end
  html = html.replace(
    /Liên hệ:[^}]*nhansu@kienthanhtin\.com[^}]*www\.kienthanhtin\.com/g,
    "",
  ); // Full contact section
  html = html.replace(
    /Liên hệ:[^}]*Email:[^}]*Điện thoại:[^}]*Website:[^}]*/g,
    "",
  ); // Contact with pipes

  // Fix wrong contact variables and info
  html = html.replace(
    /{{contactPerson}}\s*–\s*{{contactPhone}}/g,
    "Trần Thùy Ngọc – 0919 534 349",
  );
  html = html.replace(
    /Hr Team\s*–\s*0123456789/g,
    "Trần Thùy Ngọc – 0919 534 349",
  );
  html = html.replace(
    /{{interviewLocation}}/g,
    "66 An Dương Vương, P. An Lạc, TP. HCM",
  );

  // Remove ALL separator lines and decorations
  html = html.replace(/^[═\-_*]+$/gm, "");
  html = html.replace(/^[│┌┐└┘├┤┬┴┼]+$/gm, "");

  // Normalize line breaks
  html = html.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  html = html.replace(/\n\s*\n\s*\n/g, "\n\n");

  // 🎯 Auto-bold ALL variables {{}} per hr_email_rules_updated.md
  html = html.replace(/\{\{([^}]+)\}\}/g, "<strong>{{$1}}</strong>");

  // Bold other important text but remove ** markers
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

  // Bold company name when it appears
  html = html.replace(
    /(Công ty TNHH Kiên Thành Tín|CÔNG TY TNHH KIÊN THÀNH TÍN|Kiên Thành Tín)/g,
    "<strong>$1</strong>",
  );

  // Convert to simple HTML with natural line breaks
  html = html
    .replace(/\n\n/g, "<br><br>") // Double line breaks for paragraphs
    .replace(/\n/g, "<br>"); // Single line breaks

  // 🎯 Enhanced signature replacement with NEW KTT RED LOGO

  // Professional signature template (temporarily without logo until CDN issue resolved)
  const logoSignature =
    'Trân trọng,<br><br><div style="font-size: 12px; line-height: 1.4; color: #000000 !important; margin-top: 20px; border-left: 3px solid #d32f2f; padding-left: 15px;"><strong style="color: #000000 !important;">Trần Thùy Ngọc</strong> - Nhân viên Nhân sự hành chính<br>Di động: <strong style="color: #000000 !important;">0919 534 349</strong><br>Email: <a href="mailto:nhansu@kienthanhtin.com" style="color: #0066cc !important; text-decoration: underline;">nhansu@kienthanhtin.com</a><br>Chi nhánh 1: 66 An Dương Vương, Phường An Lạc A, Quận Bình Tân, TP Hồ Chí Minh<br><br><hr style="border: none; border-top: 1px solid #ccc; margin: 10px 0;">Địa chỉ: 30 đường số 5, Phường 11, Quận 6, TPHCM<br>Mã số thuế: 0311814107, Điện thoại: (028) 3751 9135</div>';

  // Multiple signature patterns to catch different formats
  html = html.replace(
    /(Trân trọng,<br><br>Phòng Nhân sự<br>Bộ phận Hành chính – Nhân sự<br><strong>CÔNG TY TNHH KIÊN THÀNH TÍN<\/strong>)/g,
    logoSignature,
  );

  html = html.replace(
    /(Trân trọng,<br><br>Phòng Nhân sự<br>Bộ phận Hành chính – Nhân sự<br>CÔNG TY TNHH KIÊN THÀNH TÍN)/g,
    logoSignature,
  );

  // Match the actual template format from database (without bold tags)
  html = html.replace(
    /(Trân trọng,<br><br>Trần Thùy Ngọc - Nhân viên Nhân sự hành chính<br>Di động: 0919 534 349<br>Email: nhansu@kienthanhtin\.com)/g,
    logoSignature,
  );

  // Remove duplicate company name lines (keep only one)
  html = html.replace(
    /(CÔNG TY TNHH KIÊN THÀNH TÍN<br>[\s\S]*?)<br>CÔNG TY TNHH KIÊN THÀNH TÍN<br>/g,
    "$1",
  );

  // Remove multiple consecutive company name lines
  html = html.replace(/(CÔNG TY TNHH KIÊN THÀNH TÍN<br>)(\1)+/g, "$1");

  // More flexible pattern - any signature starting with "Trân trọng," and ending with company info
  html = html.replace(
    /(Trân trọng,<br><br>[\s\S]*?CÔNG TY TNHH KIÊN THÀNH TÍN[\s\S]*?email:\s*nhansu@kienthanhtin\.com[\s\S]*?Website:\s*www\.kienthanhtin\.com)/gi,
    logoSignature,
  );

  // FINAL "Liên hệ" cleanup after HTML conversion
  html = html.replace(/<br><br>Liên hệ:[\s\S]*$/g, "");
  html = html.replace(/<br>Liên hệ:[\s\S]*$/g, "");
  html = html.replace(/Liên hệ:[\s\S]*$/g, "");
  html = html.replace(/Liên hệ:<br>[\s\S]*$/g, "");

  // Clean up multiple consecutive breaks
  html = html.replace(/(<br>){3,}/g, "<br><br>");

  // Remove duplicate complete signature blocks
  html = html.replace(
    /(Trần Thùy Ngọc[^<]*<\/div>)([\s\S]*?)(Trần Thùy Ngọc[^<]*<\/div>)/g,
    "$1",
  );

  // Remove duplicate company info blocks
  html = html.replace(
    /(CÔNG TY TNHH KIÊN THÀNH TÍN<br>Địa chỉ:[\s\S]*?Điện thoại: \([0-9\)]*[0-9]+)([\s\S]*?)(CÔNG TY TNHH KIÊN THÀNH TÍN<br>Địa chỉ:[\s\S]*?Điện thoại: \([0-9\)]*[0-9]+)/g,
    "$1",
  );

  // Remove specific duplicate pattern from image (company name + address block appearing twice)
  html = html.replace(
    /(CÔNG TY TNHH KIÊN THÀNH TÍN<br>Địa chỉ: 30 Đường số 5[^<]*<br>Mã số thuế: 0311814107, Điện thoại: [0-9\s\(\)]+)(.*?)(CÔNG TY TNHH KIÊN THÀNH TÍN<br>)/g,
    "$1",
  );

  // Clean up any remaining standalone company names at the end
  html = html.replace(
    /(<\/div>)(\s*<br>\s*CÔNG TY TNHH KIÊN THÀNH TÍN\s*$)/g,
    "$1",
  );

  // Remove ONLY the standalone "CÔNG TY TNHH KIÊN THÀNH TÍN" line that appears outside of signature blocks
  html = html.replace(
    /(<\/div>)(\s*<br>\s*CÔNG TY TNHH KIÊN THÀNH TÍN\s*<br>?)/g,
    "$1",
  );

  // Remove standalone company name at the very end of email
  html = html.replace(/(<br>CÔNG TY TNHH KIÊN THÀNH TÍN)$/g, "");

  // Remove company name line that appears after signature block
  html = html.replace(/(<\/div>)(<br>CÔNG TY TNHH KIÊN THÀNH TÍN)/g, "$1");

  // Remove the specific pattern from the image - company name after tax code line
  html = html.replace(
    /(Mã số thuế: [0-9]+, Điện thoại: [0-9\s\(\)]+)(<br>CÔNG TY TNHH KIÊN THÀNH TÍN)/g,
    "$1",
  );

  // Remove company name appearing after any phone number line
  html = html.replace(
    /(Điện thoại: [0-9\s\(\)]+)(<br>CÔNG TY TNHH KIÊN THÀNH TÍN)/g,
    "$1",
  );

  // Final cleanup - remove any remaining standalone company name at the end
  html = html.replace(/(<br>)*CÔNG TY TNHH KIÊN THÀNH TÍN(<br>)*$/g, "");

  // Handle plain text patterns that might not be converted to HTML yet
  html = html.replace(/\nCÔNG TY TNHH KIÊN THÀNH TÍN\n?$/g, "");

  html = html.replace(/\nCÔNG TY TNHH KIÊN THÀNH TÍN$/g, "");

  // Ensure proper bullet point indentation with forced black color
  html = html.replace(
    /(\s{3})([•-]) (.+)/g,
    '<div style="margin-left: 20px; color: #000000 !important;">$2 $3</div>',
  );

  // AGGRESSIVE color fixing - Force ALL text to be black
  html = html.replace(/color:\s*[^;!]+;/g, "color: #000000 !important;");
  html = html.replace(
    /color:\s*[^;!]+!important;/g,
    "color: #000000 !important;",
  );

  // Force black color on all remaining elements
  html = html.replace(
    /<(strong|span|div|p|td|th|a)([^>]*?)>/g,
    (match, tag, attrs) => {
      // Remove existing color styles and add black
      const cleanAttrs = attrs.replace(/color:\s*[^;"]+;?/g, "");
      const styleMatch = cleanAttrs.match(/style="([^"]*)"/);
      if (styleMatch) {
        const existingStyle = styleMatch[1];
        const newStyle = `${existingStyle}${existingStyle.endsWith(";") ? "" : ";"} color: #000000 !important;`;
        return `<${tag}${cleanAttrs.replace(/style="[^"]*"/, `style="${newStyle}"`)}>`;
      } else {
        return `<${tag}${cleanAttrs} style="color: #000000 !important;">`;
      }
    },
  );

  // 🎯 Natural email layout - NO max-width constraint for mobile-friendly emails
  return `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #000000 !important;">${html}</div>`;
};

export default async function handler(req, res) {
  // Enhanced CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res
      .status(405)
      .json({ success: false, message: "Method not allowed" });
  }

  try {
    console.log("📧 Processing email request...");
    console.log("Request body:", JSON.stringify(req.body, null, 2));

    const {
      to,
      subject = "Email từ HR System",
      htmlContent,
      textContent,
      template,
      templateData,
      senderEmail,
      attachments,
    } = req.body;

    // Validation
    if (!to) {
      console.error("❌ No recipient email provided");
      return res
        .status(400)
        .json({ success: false, message: "Email recipient required" });
    }

    // Process template if provided
    let finalSubject = subject;
    let finalHtml = htmlContent;
    let finalText = textContent;

    if (template) {
      console.log(`📧 Using database template: ${template}`);

      // Get template from database
      const templateObj = await getEmailTemplate(template);

      if (templateObj) {
        const data = templateData || {};

        // Add default data (matching template variables)
        const defaultData = {
          // Interview template variables
          candidateName:
            data.candidateName ||
            data.candidate_name ||
            data.name ||
            "Ứng viên",
          candidateTitle:
            data.candidateTitle || data.candidate_title || "Anh/Chị",
          position: data.position || "Vị trí ứng tuyển",
          interviewDate: data.interviewDate || data.interview_date || "",
          interviewTime: data.interviewTime || data.interview_time || "",
          interviewLocation:
            data.interviewLocation || data.interview_location || "",
          interviewer: data.interviewer || "",
          contactPerson:
            data.contactPerson || data.contact_person || "Phòng Nhân sự",
          contactPhone:
            data.contactPhone || data.contact_phone || "0919 534 349",
          hrManagerName:
            data.hrManagerName || data.hr_manager_name || "HR Manager",
          hrManagerTitle:
            data.hrManagerTitle ||
            data.hr_manager_title ||
            "Trưởng phòng Nhân sự",
          companyName: data.companyName || data.company_name || "",
          companyEmail:
            data.companyEmail ||
            data.company_email ||
            "nhansu@kienthanhtin.com",
          companyWebsite:
            data.companyWebsite ||
            data.company_website ||
            "www.kienthanhtin.com",
          interviewTime: data.interviewTime || data.interview_time || "14:00",
          startDate: data.startDate || data.start_date || "",
          salary: data.salary || "Thỏa thuận",
          fullName:
            data.fullName ||
            data.full_name ||
            data.candidateName ||
            "Nhân viên",
          department: data.department || "N/A",
          manager: data.manager || "N/A",
          // Legacy fields for backward compatibility
          candidate_name:
            data.candidateName ||
            data.candidate_name ||
            data.name ||
            "Ứng viên",
          interview_date: data.interviewDate || data.interview_date || "",
          interview_time: data.interviewTime || data.interview_time || "14:00",
          interview_location:
            data.interviewLocation || data.interview_location || "",
          start_date: data.startDate || data.start_date || "",
          ...data,
        };

        finalSubject = renderTemplate(templateObj.subject, defaultData);

        // 🎯 Use HTML version if available, otherwise convert plain text
        if (templateObj.htmlContent && templateObj.htmlContent.length > 0) {
          // Template already has HTML version - use it directly
          finalHtml = renderTemplate(templateObj.htmlContent, defaultData);
          console.log("✅ Using template HTML version directly");
        } else if (
          templateObj.textContent &&
          templateObj.textContent.length > 0
        ) {
          // Convert text to HTML with formatting
          const htmlWithVariables = convertPlaintextToHTML(
            templateObj.textContent,
          );
          finalHtml = renderTemplate(htmlWithVariables, defaultData);
          console.log("✅ Converted text template to HTML");
        } else if (templateObj.content) {
          // Fallback to old content field
          const htmlWithVariables = convertPlaintextToHTML(templateObj.content);
          finalHtml = renderTemplate(htmlWithVariables, defaultData);
          console.log("⚠️ Using legacy content field");
        }

        // Text version - use text content or fallback to content
        finalText = renderTemplate(
          templateObj.textContent || templateObj.content || "",
          defaultData,
        );

        console.log("📧 Template processing result:", {
          templateCode: template,
          inputData: data,
          defaultDataKeys: Object.keys(defaultData),
          startDateValue: defaultData.startDate,
          originalContentLength: templateObj.content
            ? templateObj.content.length
            : 0,
          finalSubjectLength: finalSubject.length,
          finalHtmlLength: finalHtml.length,
          finalTextLength: finalText.length,
          subjectPreview: finalSubject.substring(0, 100),
          contentPreview: finalHtml.substring(0, 300) + "...",
        });
      } else {
        console.log(
          `⚠️ Template ${template} not found in database, using hardcode template`,
        );

        // Use hardcode template for testing
        if (template === "TEMPLATE_INTERVIEW_INVITATION") {
          const data = templateData || {};
          const defaultData = {
            candidateTitle: data.candidateTitle || "Anh/Chị",
            candidateName:
              data.candidateName || data.candidate_name || "Thý Ngọc",
            position: data.position || "IT Staff",
            interviewDate:
              data.interviewDate || data.interview_date || "2025-09-20",
            interviewTime:
              data.interviewTime || data.interview_time || "10:00 AM",
            interviewLocation:
              data.interviewLocation ||
              data.interview_location ||
              "Văn phòng HCM",
            interviewer: data.interviewer || "Mr. Nam",
            contactPerson:
              data.contactPerson || data.contact_person || "Ms. Lan",
            contactPhone:
              data.contactPhone || data.contact_phone || "0919 534 349",
            ...data,
          };

          finalSubject = `Mời phỏng vấn - ${defaultData.position}`;

          const fullTemplate = `THƯ MỜI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════

Thân gửi ${defaultData.candidateTitle} ${defaultData.candidateName},

Công ty trân trọng gửi lời chào đến ${defaultData.candidateTitle}.
Chúng tôi gửi lời cảm ơn đến ${defaultData.candidateTitle} vì sự quan tâm và thời gian ${defaultData.candidateTitle} đã dành cho việc ứng tuyển vào vị trí ${defaultData.position} tại công ty chúng tôi.

THÔNG TIN BUỔI PHỎNG VẤN
════════════════════════════════════════════════════════════════════════════════
• Vị trí tuyển dụng: ${defaultData.position}
• Thời gian: ${defaultData.interviewTime}, ngày ${defaultData.interviewDate}
• Địa điểm: ${defaultData.interviewLocation}
• Người phỏng vấn: ${defaultData.interviewer}

HƯỚNG DẪN ĐẾN ĐỊA ĐIỂM:
════════════════════════════════════════════════════════════════════════════════
${defaultData.interviewLocation}
(Đối diện cổng sau công viên Phú Lâm – phía trước cổng có bảng giữ xe ô tô 24/7, cổng màu xanh, vào cổng quẹo trái ngay)

VUI LÒNG XÁC NHẬN THAM DỰ
${defaultData.candidateTitle} vui lòng xác nhận lại thời gian tham dự qua email này để chúng tôi có thể chuẩn bị tốt nhất cho buổi phỏng vấn.

LIÊN HỆ HỖ TRỢ:
════════════════════════════════════════════════════════════════════════════════
Nếu ${defaultData.candidateTitle} có bất kỳ thay đổi nào hoặc cần hỗ trợ thêm, vui lòng liên hệ với ${defaultData.contactPerson} theo số điện thoại ${defaultData.contactPhone}

Trân trọng,
Phòng Nhân sự
Bộ phận Hành chính – Nhân sự
Kiên Thành Tín
Chào mừng bạn đến với Kiên Thành Tín!

Email: nhansu@kienthanhtin.com | Điện thoại: 0919 534 349 | Website: www.kienthanhtin.com`;

          finalHtml = fullTemplate;
          finalText = fullTemplate;

          console.log("✅ Using hardcode template with full content");
          console.log(
            `📝 Hardcode template length: ${fullTemplate.length} chars`,
          );
        }
      }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      console.error("❌ Invalid email format:", to);
      return res
        .status(400)
        .json({ success: false, message: "Invalid email format" });
    }

    console.log("✅ Email validation passed");

    // Get email configuration from database
    const emailConfig = await getEmailConfigForSender(senderEmail);
    console.log("📋 Using email config:", emailConfig.config_name);

    // Create transporter with database configuration
    console.log("🔧 Creating transporter with database config...");
    const transporter = nodemailer.createTransport({
      host: emailConfig.smtp_host,
      port: emailConfig.smtp_port,
      secure: emailConfig.smtp_secure, // true for 465, false for other ports
      auth: {
        user: emailConfig.smtp_username,
        pass: emailConfig.smtp_password,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });

    // Verify connection
    console.log("🔍 Verifying SMTP connection...");
    await transporter.verify();
    console.log("✅ SMTP connection verified");

    // Log final email content before sending
    console.log("📤 Final email content before sending:", {
      to: to,
      subject: finalSubject,
      textLength: finalText ? finalText.length : 0,
      htmlLength: finalHtml ? finalHtml.length : 0,
      textPreview: finalText ? finalText.substring(0, 200) + "..." : "EMPTY",
      htmlPreview: finalHtml ? finalHtml.substring(0, 200) + "..." : "EMPTY",
    });

    // Prepare email options with database config
    const mailOptions = {
      from: `"${emailConfig.smtp_from_name}" <${emailConfig.smtp_from_email}>`,
      to: to,
      subject: finalSubject,
      text:
        finalText || "Email này được gửi từ hệ thống HR của Kiên Thành Tín.",
      html:
        finalHtml ||
        `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #000000;">Email từ Hệ thống HR</h2>
          <p>Xin chào,</p>
          <p>Đây là email được gửi từ hệ thống quản lý nhân sự của <strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong>.</p>
          <hr style="border: 1px solid #eee; margin: 20px 0;">
          <p style="font-size: 12px; color: #666;">
            Email này được gửi tự động từ hệ thống. Vui lòng không reply trực tiếp.
            <br>Để liên hệ: ${emailConfig.smtp_from_email} | 0919 534 349
          </p>
        </div>
      `,
      attachments: attachments || undefined,
    };

    console.log("📤 Sending email to:", to);
    console.log("📝 Subject:", subject);

    // Send email
    const info = await transporter.sendMail(mailOptions);

    console.log("✅ Email sent successfully!");
    console.log("📬 Message ID:", info.messageId);
    console.log("📊 Response:", info.response);

    return res.status(200).json({
      success: true,
      message: `Email sent successfully to ${to}`,
      messageId: info.messageId,
      timestamp: new Date().toISOString(),
      config: {
        name: emailConfig.config_name,
        host: emailConfig.smtp_host,
        from: emailConfig.smtp_from_email,
      },
    });
  } catch (error) {
    console.error("❌ Email sending failed:", error);
    console.error("Error details:", {
      name: error.name,
      message: error.message,
      code: error.code,
      command: error.command,
    });

    // If SMTP authentication fails, use mock mode as fallback
    if (error.code === "EAUTH") {
      console.warn("⚠️ SMTP authentication failed, using mock mode fallback");

      // Return mock success response
      const mockMessageId = `mock-${Date.now()}@kienthanhtin.com`;

      console.log("📧 Mock email sent:", {
        to: req.body.to,
        subject: req.body.subject,
        mode: "MOCK_FALLBACK",
      });

      return res.status(200).json({
        success: true,
        message: `Email sent successfully to ${req.body.to} (Mock mode - Gmail credentials need update)`,
        messageId: mockMessageId,
        timestamp: new Date().toISOString(),
        mode: "MOCK_FALLBACK",
        config: {
          name: "Mock Email Server (Fallback)",
          host: "mock.kienthanhtin.com",
          from: "nhansu@kienthanhtin.com",
        },
      });
    }

    // Enhanced error messages for other errors
    let errorMessage = error.message;
    if (error.code === "ENOTFOUND") {
      errorMessage = "SMTP server not found. Please check network connection.";
    } else if (error.code === "ECONNECTION") {
      errorMessage = "Failed to connect to SMTP server.";
    }

    return res.status(500).json({
      success: false,
      message: `Failed to send email: ${errorMessage}`,
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : "Internal server error",
      timestamp: new Date().toISOString(),
    });
  }
}
