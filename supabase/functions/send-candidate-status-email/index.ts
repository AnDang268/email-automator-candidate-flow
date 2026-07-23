import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.52.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface EmailPayload {
  application_id: string;
  candidate_id: string;
  candidate_name: string;
  candidate_email: string;
  candidate_phone?: string;
  old_status: string;
  new_status: string;
  position: string;
  department?: string;
  hr_handler?: string;
  interviewer?: string;
  interview_date?: string;
  interview_location?: string;
  salary_offer?: string;
  start_date?: string;
  decision_reason?: string;
  template_code: string;
  email_method: string;
}

interface SMTPConfig {
  id: string;
  smtp_host: string;
  smtp_port: number;
  smtp_username: string;
  smtp_password: string;
  smtp_from_email: string;
  smtp_from_name: string;
  smtp_use_tls: boolean;
  smtp_use_ssl: boolean;
}

interface EmailTemplate {
  id: string;
  name: string;
  code: string;
  subject: string;
  html_content: string;
  text_content: string;
  variables: Array<{
    key: string;
    label: string;
    required: boolean;
    defaultValue?: string;
  }>;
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

    const payload: EmailPayload = await req.json();

    console.log("🚀 Processing candidate status email:", {
      application_id: payload.application_id,
      candidate_email: payload.candidate_email,
      status_change: `${payload.old_status} -> ${payload.new_status}`,
      template_code: payload.template_code,
    });

    // Validate required fields
    if (
      !payload.candidate_email ||
      !payload.template_code ||
      !payload.application_id
    ) {
      return new Response(
        JSON.stringify({
          success: false,
          error:
            "Missing required fields: candidate_email, template_code, application_id",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Get SMTP configuration from standard app_config keys
    const { data: smtpConfigs, error: configError } = await supabase
      .from("app_config")
      .select("key, value")
      .in("key", [
        "smtp_host",
        "smtp_port",
        "smtp_secure",
        "smtp_username",
        "smtp_password",
        "smtp_from_email",
        "smtp_from_name",
      ]);

    if (configError || !smtpConfigs || smtpConfigs.length === 0) {
      console.error("❌ No SMTP configuration found:", configError);
      return new Response(
        JSON.stringify({
          success: false,
          error: "No SMTP configuration found in app_config",
        }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Convert configs array to object
    const configObj: Record<string, string> = {};
    smtpConfigs.forEach((config) => {
      configObj[config.key] = config.value;
    });

    // Validate required configs
    const requiredKeys = [
      "smtp_host",
      "smtp_port",
      "smtp_username",
      "smtp_password",
      "smtp_from_email",
    ];
    const missingKeys = requiredKeys.filter((key) => !configObj[key]);

    if (missingKeys.length > 0) {
      console.error("❌ Missing SMTP configs:", missingKeys);
      return new Response(
        JSON.stringify({
          success: false,
          error: `Missing SMTP configuration: ${missingKeys.join(", ")}`,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Build email configuration from standard keys
    const emailConfig: SMTPConfig = {
      id: "standard-smtp",
      smtp_host: configObj.smtp_host,
      smtp_port: parseInt(configObj.smtp_port) || 587,
      smtp_username: configObj.smtp_username,
      smtp_password: configObj.smtp_password,
      smtp_from_email: configObj.smtp_from_email,
      smtp_from_name: configObj.smtp_from_name || "HR System",
      smtp_use_tls: configObj.smtp_secure !== "true", // TLS when not SSL
      smtp_use_ssl: configObj.smtp_secure === "true",
    };

    console.log("✅ SMTP config loaded from standard keys");

    // Get email template
    const { data: template, error: templateError } = await supabase
      .from("email_templates")
      .select("*")
      .eq("code", payload.template_code)
      .eq("isActive", true)
      .single();

    if (templateError || !template) {
      console.error(
        "❌ Email template not found:",
        payload.template_code,
        templateError,
      );
      return new Response(
        JSON.stringify({
          success: false,
          error: `Email template not found: ${payload.template_code}`,
        }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Build template variables based on payload
    const templateVariables: Record<string, string> = {
      candidateName: payload.candidate_name || "",
      candidateTitle: "Anh/Chị",
      position: payload.position || "",
      interviewDate: payload.interview_date || "",
      interviewTime: payload.interview_date
        ? new Date(payload.interview_date).toLocaleTimeString("vi-VN")
        : "",
      interviewLocation: payload.interview_location || "",
      interviewer: payload.interviewer || "",
      contactPerson: payload.hr_handler || "Bộ phận Nhân sự",
      contactPhone: payload.candidate_phone || "",
      companyName: "",
      companyEmail: emailConfig.smtp_from_email || "",
      companyWebsite: "",
      startDate: payload.start_date || "",
      salary: payload.salary_offer || "",
      workLocation: payload.interview_location || "",
      department: payload.department || "",
    };

    // Process template content with variables
    const processedContent = processTemplateContent(
      template,
      templateVariables,
    );

    // Send email using SMTP
    const emailResult = await sendSMTPEmail(emailConfig, {
      to: payload.candidate_email,
      subject: processedContent.subject,
      body: processedContent.htmlContent,
      isHtml: true,
    });

    if (emailResult.success) {
      // Log successful email
      await supabase.from("email_logs").insert({
        recipient_email: payload.candidate_email,
        subject: processedContent.subject,
        email_body: processedContent.htmlContent,
        status: "SENT",
        sent_at: new Date().toISOString(),
        template_used: payload.template_code,
        template_variables_complete: true,
        application_id: payload.application_id,
        candidate_id: payload.candidate_id,
        email_method: "DIRECT",
        config_id: emailConfig.id,
      });

      console.log("✅ Email sent successfully:", {
        recipient: payload.candidate_email,
        template: payload.template_code,
        messageId: emailResult.messageId,
      });

      return new Response(
        JSON.stringify({
          success: true,
          message: "Email sent successfully",
          messageId: emailResult.messageId,
          template_used: payload.template_code,
          recipient: payload.candidate_email,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    } else {
      // Log failed email
      await supabase.from("email_logs").insert({
        recipient_email: payload.candidate_email,
        subject: processedContent.subject,
        email_body: processedContent.htmlContent,
        status: "FAILED",
        error_message: emailResult.error,
        sent_at: new Date().toISOString(),
        template_used: payload.template_code,
        template_variables_complete: true,
        application_id: payload.application_id,
        candidate_id: payload.candidate_id,
        email_method: "DIRECT",
        config_id: emailConfig.id,
      });

      console.error("❌ Email sending failed:", emailResult.error);

      return new Response(
        JSON.stringify({
          success: false,
          error: emailResult.error,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }
  } catch (error) {
    console.error("💥 Error in send-candidate-status-email function:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Internal server error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});

/**
 * Process template content with variables
 */
function processTemplateContent(
  template: EmailTemplate,
  variables: Record<string, string>,
) {
  let subject = template.subject || "";
  let htmlContent = template.html_content || template.text_content || "";
  let textContent = template.text_content || "";

  console.log("📧 Processing template:", {
    templateId: template.id,
    templateName: template.name,
    hasHtmlContent: !!template.html_content,
    hasTextContent: !!template.text_content,
    htmlContentLength: htmlContent.length,
    textContentLength: textContent.length,
  });

  // Ensure we have content
  if (!htmlContent && !textContent) {
    console.error("❌ Template has no content:", template);
    throw new Error("Template has no content");
  }

  // Replace variables in all content with proper escaping
  for (const [key, value] of Object.entries(variables)) {
    const placeholder = `{{${key}}}`;
    // Escape special regex characters
    const escapedPlaceholder = placeholder.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&",
    );
    const regex = new RegExp(escapedPlaceholder, "g");

    subject = subject.replace(regex, value || "");
    htmlContent = htmlContent.replace(regex, value || "");
    textContent = textContent.replace(regex, value || "");
  }

  console.log("📧 Processed template content:", {
    subjectLength: subject.length,
    htmlContentLength: htmlContent.length,
    textContentLength: textContent.length,
    contentPreview:
      htmlContent.substring(0, 200) + (htmlContent.length > 200 ? "..." : ""),
  });

  return {
    subject,
    htmlContent,
    textContent,
  };
}

/**
 * Send email using SMTP configuration
 */
async function sendSMTPEmail(
  config: SMTPConfig,
  email: { to: string; subject: string; body: string; isHtml: boolean },
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    console.log("📧 Sending email via SMTP:", {
      host: config.smtp_host,
      port: config.smtp_port,
      from: `${config.smtp_from_name} <${config.smtp_from_email}>`,
      to: email.to,
      subject: email.subject,
      bodyLength: email.body.length,
      isHtml: email.isHtml,
    });

    // Call the existing send-direct-email function
    const response = await fetch(
      `${Deno.env.get("SUPABASE_URL")}/functions/v1/send-direct-email`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
        },
        body: JSON.stringify({
          to: email.to,
          subject: email.subject,
          body: email.body,
          isHtml: email.isHtml,
          configId: config.id,
        }),
      },
    );

    if (response.ok) {
      const result = await response.json();
      return {
        success: result.success || false,
        messageId: result.messageId,
        error: result.success ? undefined : result.error,
      };
    } else {
      const error = await response.text();
      return {
        success: false,
        error: `Direct email API error: ${error}`,
      };
    }
  } catch (error) {
    console.error("💥 SMTP sending error:", error);
    return {
      success: false,
      error: `SMTP error: ${error.message}`,
    };
  }
}
