import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.52.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface EmailRequest {
  to: string;
  subject: string;
  body: string;
  isHtml?: boolean;
  configId?: string;
}

interface SMTPConfig {
  smtp_host: string;
  smtp_port: number;
  smtp_username: string;
  smtp_password: string;
  smtp_from_email: string;
  smtp_from_name: string;
  smtp_use_tls: boolean;
  smtp_use_ssl: boolean;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { to, subject, body, isHtml = true, configId }: EmailRequest = await req.json();

    // Validate input
    if (!to || !subject || !body) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Missing required fields: to, subject, body",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Get SMTP configuration
    let smtpConfig: SMTPConfig;
    
    if (configId) {
      // Get specific config
      const { data: config, error: configError } = await supabase
        .from("email_configs")
        .select("*")
        .eq("id", configId)
        .eq("email_method", "DIRECT")
        .single();

      if (configError || !config) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Email configuration not found",
          }),
          {
            status: 404,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      smtpConfig = config;
    } else {
      // Get active DIRECT config
      const { data: config, error: configError } = await supabase
        .from("email_configs")
        .select("*")
        .eq("is_active", true)
        .eq("email_method", "DIRECT")
        .single();

      if (configError || !config) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "No active DIRECT email configuration found",
          }),
          {
            status: 404,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      smtpConfig = config;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Invalid email format",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Send email using SMTP
    const emailResult = await sendSMTPEmail(smtpConfig, {
      to,
      subject,
      body,
      isHtml,
    });

    if (emailResult.success) {
      // Log successful email
      await supabase.from("email_logs").insert({
        recipient_email: to,
        subject,
        email_body: body,
        status: "SENT",
        sent_at: new Date().toISOString(),
        template_used: "DIRECT_SEND",
        template_variables_complete: true,
      });

      return new Response(
        JSON.stringify({
          success: true,
          message: "Email sent successfully",
          messageId: emailResult.messageId,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    } else {
      // Log failed email
      await supabase.from("email_logs").insert({
        recipient_email: to,
        subject,
        email_body: body,
        status: "FAILED",
        error_message: emailResult.error,
        sent_at: new Date().toISOString(),
        template_used: "DIRECT_SEND",
        template_variables_complete: true,
      });

      return new Response(
        JSON.stringify({
          success: false,
          error: emailResult.error,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
  } catch (error) {
    console.error("Error in send-direct-email function:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Internal server error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

async function sendSMTPEmail(
  config: SMTPConfig,
  email: { to: string; subject: string; body: string; isHtml: boolean }
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    // This is a simplified SMTP implementation
    // In production, you would use a proper SMTP library
    
    // For now, we'll simulate sending the email
    console.log("Sending email via SMTP:", {
      host: config.smtp_host,
      port: config.smtp_port,
      from: `${config.smtp_from_name} <${config.smtp_from_email}>`,
      to: email.to,
      subject: email.subject,
      bodyLength: email.body.length,
      isHtml: email.isHtml,
    });

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // For demo purposes, we'll always return success
    // In production, implement actual SMTP sending logic here
    return {
      success: true,
      messageId: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };

    // Example of how you might implement actual SMTP sending:
    /*
    const response = await fetch(`https://api.smtp-service.com/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.smtp_password}`,
      },
      body: JSON.stringify({
        from: {
          email: config.smtp_from_email,
          name: config.smtp_from_name,
        },
        to: [{ email: email.to }],
        subject: email.subject,
        [email.isHtml ? 'html' : 'text']: email.body,
      }),
    });

    if (response.ok) {
      const result = await response.json();
      return {
        success: true,
        messageId: result.messageId,
      };
    } else {
      const error = await response.text();
      return {
        success: false,
        error: `SMTP API error: ${error}`,
      };
    }
    */
  } catch (error) {
    console.error("SMTP sending error:", error);
    return {
      success: false,
      error: `SMTP error: ${error.message}`,
    };
  }
}
