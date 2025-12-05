import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

/**
 * Supabase Edge Function: Process Scheduled Emails
 *
 * This function:
 * 1. Queries notification_queue for due scheduled emails (via get_due_scheduled_emails RPC)
 * 2. Sends each email via SMTP
 * 3. Updates status via update_email_send_status RPC
 *
 * Triggered by:
 * - External cron service (cron-job.org, GitHub Actions, etc.) every 5 minutes
 * - Manual HTTP request
 *
 * Endpoint: POST https://[project-ref].supabase.co/functions/v1/process-scheduled-emails
 */

interface EmailMetadata {
  to_email: string;
  candidate_name?: string;
  template_id?: string;
  attachments?: any[];
  [key: string]: any;
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    });
  }

  const startTime = Date.now();
  let processedCount = 0;
  let failedCount = 0;

  try {
    console.log("[process-scheduled-emails] Starting...");

    // Get Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase environment variables");
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get SMTP configuration from environment
    const smtpHost = Deno.env.get("SMTP_HOST");
    const smtpPort = parseInt(Deno.env.get("SMTP_PORT") || "587");
    const smtpUser = Deno.env.get("SMTP_USER");
    const smtpPassword = Deno.env.get("SMTP_PASSWORD");
    const smtpFromEmail = Deno.env.get("SMTP_FROM_EMAIL");
    const smtpFromName = Deno.env.get("SMTP_FROM_NAME") || "HR Management";

    if (!smtpHost || !smtpUser || !smtpPassword || !smtpFromEmail) {
      throw new Error("Missing SMTP configuration");
    }

    // Initialize SMTP client
    const smtpClient = new SMTPClient({
      connection: {
        hostname: smtpHost,
        port: smtpPort,
        tls: true,
        auth: {
          username: smtpUser,
          password: smtpPassword,
        },
      },
    });

    // Get due scheduled emails (batch of 10)
    const { data: dueEmails, error: fetchError } = await supabase.rpc(
      "get_due_scheduled_emails",
      { p_batch_size: 10 }
    );

    if (fetchError) {
      console.error("[process-scheduled-emails] Error fetching emails:", fetchError);
      throw fetchError;
    }

    if (!dueEmails || dueEmails.length === 0) {
      console.log("[process-scheduled-emails] No due emails to process");
      return new Response(
        JSON.stringify({
          success: true,
          message: "No due emails to process",
          processed_count: 0,
          failed_count: 0,
          duration_ms: Date.now() - startTime,
          timestamp: new Date().toISOString(),
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    console.log(`[process-scheduled-emails] Found ${dueEmails.length} emails to send`);

    // Process each email
    for (const email of dueEmails) {
      try {
        const metadata: EmailMetadata = email.metadata || {};
        const toEmail = metadata.to_email;

        if (!toEmail) {
          throw new Error("Missing to_email in metadata");
        }

        console.log(`[process-scheduled-emails] Sending email ${email.id} to ${toEmail}`);

        // Send email via SMTP
        await smtpClient.send({
          from: `${smtpFromName} <${smtpFromEmail}>`,
          to: toEmail,
          subject: email.subject,
          content: email.message,
          html: email.message,
        });

        // Mark as sent
        await supabase.rpc("update_email_send_status", {
          p_email_id: email.id,
          p_success: true,
          p_error_message: null,
        });

        processedCount++;
        console.log(`[process-scheduled-emails] Successfully sent email ${email.id}`);

      } catch (emailError) {
        console.error(`[process-scheduled-emails] Failed to send email ${email.id}:`, emailError);

        // Mark as failed/retry
        await supabase.rpc("update_email_send_status", {
          p_email_id: email.id,
          p_success: false,
          p_error_message: emailError instanceof Error ? emailError.message : "Unknown error",
        });

        failedCount++;
      }
    }

    await smtpClient.close();

    const duration = Date.now() - startTime;
    console.log(`[process-scheduled-emails] Completed: ${processedCount} sent, ${failedCount} failed in ${duration}ms`);

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        processed_count: processedCount,
        failed_count: failedCount,
        total_emails: dueEmails.length,
        duration_ms: duration,
        timestamp: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );

  } catch (error) {
    console.error("[process-scheduled-emails] Unexpected error:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
        processed_count: processedCount,
        failed_count: failedCount,
        timestamp: new Date().toISOString(),
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
});
