import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";

// Initialize Supabase with service role key to bypass RLS
const supabaseUrl =
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error("Email dispatch requires Supabase URL and service role key.");
}
const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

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
    console.error("Email configuration lookup failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    throw new Error("Email configuration is unavailable");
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
    console.error("Sender email configuration lookup failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
  }

  return await getEmailConfig();
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, message: "Method not allowed" });
  }

  try {
    const { eventId, calendarToken } = req.body || {};
    if (
      typeof eventId !== "string" ||
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(eventId)
    ) {
      return res.status(400).json({ success: false, message: "Invalid eventId" });
    }
    if (
      typeof calendarToken !== "string" ||
      !/^[A-Za-z0-9._~-]+$/.test(calendarToken)
    ) {
      return res.status(400).json({ success: false, message: "Invalid calendar token" });
    }

    const { data: link, error: linkError } = await supabase
      .from("public_calendar_links")
      .select("user_id")
      .eq("token", calendarToken)
      .eq("is_active", true)
      .maybeSingle();
    if (linkError) throw linkError;
    if (!link) return res.status(403).json({ success: false, message: "Forbidden" });

    const { data: event, error: eventError } = await supabase
      .from("calendar_events")
      .select("created_at")
      .eq("id", eventId)
      .eq("created_by", link.user_id)
      .maybeSingle();
    if (eventError) throw eventError;
    const createdAt = event?.created_at ? Date.parse(event.created_at) : NaN;
    if (
      !Number.isFinite(createdAt) ||
      createdAt > Date.now() + 30_000 ||
      Date.now() - createdAt > 5 * 60 * 1000
    ) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    console.log("Dispatching pending event notifications");

    // Query pending notifications for this event
    const { data: pending, error } = await supabase
      .from("notification_queue")
      .select("*")
      .eq("entity_type", "calendar_event")
      .eq("entity_id", eventId)
      .eq("status", "PENDING")
      .limit(25);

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
        console.log("Event notification sent", { messageId: info.messageId });

        // Update status in DB to SENT
        const { error: updateError } = await supabase
          .from("notification_queue")
          .update({
            status: "SENT",
            sent_at: new Date().toISOString(),
            error_message: null
          })
          .eq("id", email.id);
        if (updateError) throw updateError;

        results.push({ id: email.id, success: true });
      } catch (sendError) {
        console.error("Event notification delivery failed", {
          name: sendError instanceof Error ? sendError.name : "UnknownError",
          code: sendError?.code,
        });

        // Update status in DB to FAILED
        const { error: updateError } = await supabase
          .from("notification_queue")
          .update({
            status: "FAILED",
            error_message: "Email delivery failed"
          })
          .eq("id", email.id);
        if (updateError) {
          console.error("Failed to update event notification status", {
            name: updateError.name,
          });
        }

        results.push({ id: email.id, success: false });
      }
    }

    return res.status(200).json({
      success: true,
      message: `Processed ${pending.length} emails`,
      results
    });
  } catch (err) {
    console.error("Event notification dispatch failed", {
      name: err instanceof Error ? err.name : "UnknownError",
      code: err?.code,
    });
    return res.status(500).json({ success: false, message: "Dispatch failed" });
  }
}
