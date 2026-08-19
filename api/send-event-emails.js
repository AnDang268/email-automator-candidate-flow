import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";

// Initialize Supabase with service role key to bypass RLS
const supabaseUrl =
  process.env.VITE_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Get active email configuration from database
 */
async function getEmailConfig() {
  try {
    const { data, error } = await supabase
      .from("app_config")
      .select("key, value")
      .eq("category", "email")
      .eq("is_active", true);

    if (error) throw error;

    const configObj = {};
    data.forEach((item) => {
      configObj[item.key] = item.value;
    });

    return {
      smtp_host: configObj.smtp_host || "smtp.gmail.com",
      smtp_port: parseInt(configObj.smtp_port) || 587,
      smtp_secure: configObj.smtp_secure === "true",
      smtp_username: configObj.smtp_username,
      smtp_password: configObj.smtp_password,
      smtp_from_email: configObj.smtp_from_email || configObj.smtp_username,
      smtp_from_name: configObj.smtp_from_name || "Kiên Thành Tín",
    };
  } catch (error) {
    console.error("❌ Error fetching default email config:", error);
    return {
      smtp_host: "smtp.gmail.com",
      smtp_port: 587,
      smtp_secure: false,
      smtp_username: "",
      smtp_password: "",
      smtp_from_email: "",
      smtp_from_name: "Kiên Thành Tín",
    };
  }
}

/**
 * Get email configuration for a specific sender from app_config (smtp_accounts)
 */
async function getEmailConfigForSender(senderEmail) {
  if (!senderEmail) {
    return await getEmailConfig();
  }

  try {
    const { data, error } = await supabase
      .from("app_config")
      .select("value")
      .eq("key", "smtp_accounts")
      .maybeSingle();

    if (error) throw error;

    if (data && data.value) {
      const accounts = JSON.parse(data.value);
      if (Array.isArray(accounts)) {
        const matchedAccount = accounts.find(
          (acc) => acc.smtp_from_email === senderEmail || acc.smtp_username === senderEmail
        );
        if (matchedAccount && matchedAccount.is_active) {
          return {
            smtp_host: matchedAccount.smtp_host || "smtp.gmail.com",
            smtp_port: parseInt(matchedAccount.smtp_port) || 587,
            smtp_secure: matchedAccount.smtp_use_ssl || matchedAccount.smtp_secure === "true",
            smtp_username: matchedAccount.smtp_username,
            smtp_password: matchedAccount.smtp_password,
            smtp_from_email: matchedAccount.smtp_from_email || matchedAccount.smtp_username,
            smtp_from_name: matchedAccount.smtp_from_name || "Kiên Thành Tín",
          };
        }
      }
    }
  } catch (error) {
    console.error("💥 Error in getEmailConfigForSender:", error);
  }

  return await getEmailConfig();
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, message: "Method not allowed" });
  }

  const { eventId } = req.body;
  if (!eventId) {
    return res.status(400).json({ success: false, message: "Missing eventId" });
  }

  try {
    console.log(`📨 Dispatching pending notifications for event ID: ${eventId}`);

    // Query pending notifications for this event
    const { data: pending, error } = await supabase
      .from("notification_queue")
      .select("*")
      .eq("entity_type", "calendar_event")
      .eq("entity_id", eventId)
      .eq("status", "PENDING");

    if (error) throw error;

    if (!pending || pending.length === 0) {
      return res.status(200).json({ success: true, message: "No pending emails for this event" });
    }

    const results = [];

    // Loop and send
    for (const email of pending) {
      try {
        const config = await getEmailConfigForSender(email.sender_email);
        
        const smtpConfig = {
          host: config.smtp_host,
          port: config.smtp_port,
          secure: config.smtp_secure,
          auth: {
            user: config.smtp_username,
            pass: config.smtp_password,
          },
        };

        const transporter = nodemailer.createTransport(smtpConfig);

        const mailOptions = {
          from: `"${config.smtp_from_name}" <${config.smtp_from_email}>`,
          to: email.recipient_email,
          subject: email.subject,
          html: email.body_html,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`Email sent successfully to ${email.recipient_email}: ${info.messageId}`);

        // Update status in DB to SENT
        await supabase
          .from("notification_queue")
          .update({
            status: "SENT",
            sent_at: new Date().toISOString(),
            error_message: null
          })
          .eq("id", email.id);

        results.push({ id: email.id, recipient: email.recipient_email, success: true });
      } catch (sendError) {
        console.error(`Failed to send email to ${email.recipient_email}:`, sendError);

        // Update status in DB to FAILED
        await supabase
          .from("notification_queue")
          .update({
            status: "FAILED",
            error_message: sendError.message
          })
          .eq("id", email.id);

        results.push({ id: email.id, recipient: email.recipient_email, success: false, error: sendError.message });
      }
    }

    return res.status(200).json({
      success: true,
      message: `Processed ${pending.length} emails`,
      results
    });
  } catch (err) {
    console.error("Error in dispatch endpoint:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
}
