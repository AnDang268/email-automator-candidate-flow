import nodemailer from "nodemailer";

export default async function handler(req, res) {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res
      .status(405)
      .json({ success: false, message: "Method not allowed" });
  }

  try {
    const {
      to,
      subject = "Email from HR System",
      htmlContent,
      textContent,
      smtpConfig,
    } = req.body;

    if (!to) {
      return res
        .status(400)
        .json({ success: false, message: "Email recipient required" });
    }

    if (
      !smtpConfig ||
      !smtpConfig.host ||
      !smtpConfig.user ||
      !smtpConfig.password
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Complete SMTP configuration required",
        });
    }

    console.log("📧 Creating dynamic transporter with config:", {
      host: smtpConfig.host,
      port: smtpConfig.port,
      user: smtpConfig.user,
      from_name: smtpConfig.from_name,
      from_email: smtpConfig.from_email,
    });

    // Create dynamic transporter using provided config
    const transporter = nodemailer.createTransporter({
      host: smtpConfig.host,
      port: smtpConfig.port || 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: smtpConfig.user,
        pass: smtpConfig.password,
      },
    });

    const info = await transporter.sendMail({
      from: `"${smtpConfig.from_name || "HR System"}" <${smtpConfig.from_email || smtpConfig.user}>`,
      to: to,
      subject: subject,
      text: textContent || "This is an email from HR System",
      html:
        htmlContent ||
        "<h1>Email from HR System</h1><p>This is an email from HR System</p>",
    });

    console.log("✅ Email sent via dynamic config:", info.messageId);

    return res.status(200).json({
      success: true,
      message: `Email sent successfully to ${to}`,
      messageId: info.messageId,
    });
  } catch (error) {
    console.error("❌ Dynamic email error:", error);
    return res.status(500).json({
      success: false,
      message: `Failed to send email: ${error.message}`,
    });
  }
}
