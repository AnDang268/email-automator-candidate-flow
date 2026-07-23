import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.52.0";

// Type definitions
interface WebhookRecord {
  id: string;
  payload?: Record<string, unknown>;
  data?: Record<string, unknown>;
  processed?: boolean;
  processed_at?: string;
  attempts?: number;
  max_attempts?: number;
  error_message?: string;
  created_at?: string;
}

// Unicode sanitization utility for webhook payloads
function sanitizeForJSON(text: string): string {
  if (!text || typeof text !== "string") {
    return "";
  }

  try {
    // Normalize Unicode and fix common issues
    let sanitized = text.normalize("NFC");

    // Remove problematic Unicode escape sequences
    sanitized = sanitized
      .replace(/\\u([0-9a-fA-F]{1,3})(?![0-9a-fA-F])/g, (match, hex) => {
        const paddedHex = hex.padStart(4, "0");
        try {
          return String.fromCharCode(parseInt(paddedHex, 16));
        } catch {
          return "";
        }
      })
      .replace(/\\u[^0-9a-fA-F]/g, "")
      .replace(/\\([0-7]{1,3})/g, (match, octal) => {
        try {
          const charCode = parseInt(octal, 8);
          if (charCode <= 127) {
            return String.fromCharCode(charCode);
          }
          return match;
        } catch {
          return "";
        }
      })
      .replace(/\\x[0-9a-fA-F]{0,2}/g, "")
      .replace(/\\[^nrtbfav"'\\]/g, "")
      // eslint-disable-next-line no-control-regex
      .replace(
        new RegExp(
          "[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]",
          "g",
        ),
        "",
      )
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ ]{2,}/g, " ")
      .trim();

    // Verify JSON safety
    JSON.stringify({ test: sanitized });
    return sanitized;
  } catch {
    return text.replace(/[^\u0020-\u007E\u00C0-\u1EF9]/g, "").trim();
  }
}

function sanitizeWebhookPayload(payload: unknown): unknown {
  if (!payload || typeof payload !== "object") {
    return payload;
  }

  try {
    return JSON.parse(
      JSON.stringify(payload, (key, value) => {
        if (typeof value === "string") {
          return sanitizeForJSON(value);
        }
        return value;
      }),
    );
  } catch (error) {
    console.error("Webhook payload sanitization failed:", error);
    return payload;
  }
}

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.52.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// n8n webhook configuration - use environment variables
const N8N_WEBHOOK_URL = Deno.env.get("N8N_WEBHOOK_URL");
const N8N_WEBHOOK_SECRET = Deno.env.get("N8N_WEBHOOK_SECRET");

// Validate that required environment variables are present
if (!N8N_WEBHOOK_URL || !N8N_WEBHOOK_SECRET) {
  console.error("Missing required N8N environment variables");
  throw new Error(
    "Missing required N8N environment variables. Please check your environment configuration.",
  );
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log("🚀 Processing email automation webhooks...");

    // Get unprocessed webhook queue items for email automation
    const { data: webhooks, error: webhookError } = await supabase
      .from("webhook_queue")
      .select("*")
      .eq("processed", false)
      .limit(10);

    if (webhookError) {
      console.error("❌ Error fetching webhooks:", webhookError);
      throw webhookError;
    }

    console.log(`📋 Found ${webhooks?.length || 0} unprocessed webhooks`);

    if (!webhooks || webhooks.length === 0) {
      return new Response(
        JSON.stringify({
          message: "No webhooks to process",
          processed: 0,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      );
    }

    let processedCount = 0;
    let errorCount = 0;

    for (const webhook of webhooks) {
      try {
        console.log(
          `🔄 Processing webhook ${webhook.id}: ${webhook.operation} on ${webhook.table_name}`,
        );

        // Check if this webhook should trigger email processing
        // Enhanced logic to support both N8N and DIRECT email methods
        const shouldProcessEmail =
          (webhook.table_name === "applications" &&
            webhook.operation === "SEND_EMAIL") ||
          (webhook.table_name === "applications" &&
            webhook.operation === "SEND_EMAIL_DIRECT") ||
          (webhook.table_name === "email_automation" &&
            webhook.operation === "SEND_EMAIL") ||
          (webhook.table_name === "email_automation" &&
            webhook.operation === "sendmail") ||
          webhook.operation === "SEND_ACTIVATION_EMAIL" ||
          webhook.operation === "SEND_PASSWORD_RESET" ||
          webhook.operation === "SEND_FORGOT_PASSWORD" ||
          webhook.operation === "sendmail";

        if (shouldProcessEmail) {
          // Route based on operation type
          if (webhook.operation === "SEND_EMAIL_DIRECT") {
            // Send directly via Supabase Edge Function
            await forwardWebhookToDirectEmail(webhook);
          } else {
            // Forward webhook to n8n for email processing
            await forwardWebhookToN8n(webhook);
          }

          // Mark webhook as processed
          const { error: processError } = await supabase
            .from("webhook_queue")
            .update({
              processed: true,
              processed_at: new Date().toISOString(),
            })
            .eq("id", webhook.id);

          if (processError) {
            console.error(
              "❌ Error marking webhook as processed:",
              processError,
            );
            throw processError;
          }

          processedCount++;
          console.log(
            `✅ Webhook ${webhook.id} processed successfully via ${webhook.operation === "SEND_EMAIL_DIRECT" ? "DIRECT" : "N8N"}`,
          );
        } else {
          console.log(
            `⏭️ Skipping webhook with unsupported operation: ${webhook.operation}`,
          );

          // Mark as processed to avoid reprocessing
          await supabase
            .from("webhook_queue")
            .update({
              processed: true,
              processed_at: new Date().toISOString(),
              error_message: `Unsupported operation: ${webhook.operation}`,
            })
            .eq("id", webhook.id);
        }
      } catch (error) {
        console.error(`❌ Error processing webhook ${webhook.id}:`, error);
        errorCount++;

        // Update webhook with error and increment attempts
        const attempts = (webhook.attempts || 0) + 1;
        const maxAttempts = webhook.max_attempts || 3;

        await supabase
          .from("webhook_queue")
          .update({
            attempts: attempts,
            error_message: error.message,
            // Mark as processed if max attempts reached
            processed: attempts >= maxAttempts,
            processed_at:
              attempts >= maxAttempts ? new Date().toISOString() : null,
          })
          .eq("id", webhook.id);

        if (attempts >= maxAttempts) {
          console.error(
            `💀 Webhook ${webhook.id} failed after ${maxAttempts} attempts, marking as processed`,
          );
        }
      }
    }

    console.log(
      `📊 Processing complete: ${processedCount} successful, ${errorCount} errors`,
    );

    return new Response(
      JSON.stringify({
        message: "Email automation processed",
        processed: processedCount,
        errors: errorCount,
        total: webhooks.length,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  } catch (error) {
    console.error("💥 Error in process-email-automation:", error);

    return new Response(
      JSON.stringify({
        error: error.message,
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  }
});

// Forward webhook to direct email service
async function forwardWebhookToDirectEmail(webhook: WebhookRecord) {
  console.log(`📤 Forwarding webhook ${webhook.id} to direct email service...`);

  try {
    // Call the send-candidate-status-email Edge Function
    const response = await fetch(
      `${Deno.env.get("SUPABASE_URL")}/functions/v1/send-candidate-status-email`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
          "User-Agent": "Supabase-Email-Processor/1.0",
        },
        body: JSON.stringify(webhook.payload),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Direct email service responded with ${response.status}: ${errorText}`,
      );
    }

    const result = await response.json();
    console.log(`✅ Direct email response:`, {
      status: response.status,
      success: result.success || "unknown",
      message: result.message || "no message",
      recipient: result.recipient || "unknown",
    });

    // Update application status to mark email as sent if successful
    if (result.success && webhook.payload?.application_id) {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      await supabase
        .from("applications")
        .update({
          email_sent: true,
          auto_processed: true,
          updated_at: new Date().toISOString(),
        })
        .eq("id", webhook.payload.application_id);

      console.log(
        `✅ Application ${webhook.payload.application_id} marked as email sent`,
      );
    }

    return result;
  } catch (error) {
    console.error(
      `❌ Failed to forward webhook to direct email service:`,
      error,
    );
    throw new Error(`Direct email forwarding failed: ${error.message}`);
  }
}

// Forward webhook to n8n for email processing
async function forwardWebhookToN8n(webhook: WebhookRecord) {
  console.log(`📤 Forwarding webhook ${webhook.id} to n8n...`);

  // Prepare payload in the format n8n expects for enhanced webhook queue system
  const n8nPayload = sanitizeWebhookPayload({
    type: "INSERT",
    table: "webhook_queue",
    record: {
      id: webhook.id,
      payload: webhook.payload,
      operation: webhook.operation,
      table_name: webhook.table_name,
      created_at: webhook.created_at,
      processed: false,
      attempts: webhook.attempts || 0,
      max_attempts: webhook.max_attempts || 3,
    },
    schema: "public",
    old_record: null,
    // Enhanced metadata for better email processing
    enhanced_metadata: {
      webhook_type: webhook.payload?.webhook_type || "unknown",
      email_purpose: webhook.payload?.email_purpose || "notification",
      template_code: webhook.payload?.template_code,
      candidate_email: webhook.payload?.candidate_email,
      candidate_name: webhook.payload?.candidate_name,
      status_transition: webhook.payload?.transition,
    },
  });

  console.log(`📋 n8n payload structure:`, {
    webhookId: webhook.id,
    operation: webhook.operation,
    tableName: webhook.table_name,
    hasPayload: !!webhook.payload,
  });

  try {
    const response = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-webhook-secret": N8N_WEBHOOK_SECRET,
        "User-Agent": "Supabase-Edge-Function/1.0",
      },
      body: JSON.stringify(n8nPayload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `n8n webhook responded with ${response.status}: ${errorText}`,
      );
    }

    const result = await response.json();
    console.log(`✅ n8n response:`, {
      status: response.status,
      success: result.success || "unknown",
      message: result.message || "no message",
    });

    return result;
  } catch (error) {
    console.error(`❌ Failed to forward webhook to n8n:`, error);
    throw new Error(`n8n forwarding failed: ${error.message}`);
  }
}
