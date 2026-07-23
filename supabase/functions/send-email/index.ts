import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

interface EmailRequest {
  to: string;
  subject: string;
  htmlContent?: string;
  textContent?: string;
  from?: {
    name?: string;
    email?: string;
  };
}

interface EmailResponse {
  success: boolean;
  message: string;
  messageId?: string;
}

serve(async (req) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST",
        "Access-Control-Allow-Headers":
          "authorization, x-client-info, apikey, content-type",
      },
    });
  }

  try {
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Method not allowed",
        }),
        {
          status: 405,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    const { to, subject, htmlContent, textContent, from }: EmailRequest =
      await req.json();

    if (!to || !subject) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Missing required fields: to, subject",
        }),
        {
          status: 400,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    // Get environment variables
    const SMTP_HOST = Deno.env.get("SMTP_HOST") || "smtp.gmail.com";
    const SMTP_PORT = parseInt(Deno.env.get("SMTP_PORT") || "587");
    const SMTP_USERNAME = Deno.env.get("SMTP_USERNAME");
    const SMTP_PASSWORD = Deno.env.get("SMTP_PASSWORD");
    const DEFAULT_FROM_EMAIL =
      Deno.env.get("DEFAULT_FROM_EMAIL") || "hr@kienthanhtin.com";
    const DEFAULT_FROM_NAME =
      Deno.env.get("DEFAULT_FROM_NAME") || "Kiên Thành Tín Portal";

    if (!SMTP_USERNAME || !SMTP_PASSWORD) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "SMTP credentials not configured",
        }),
        {
          status: 500,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    // Create SMTP client
    const client = new SMTPClient({
      connection: {
        hostname: SMTP_HOST,
        port: SMTP_PORT,
        tls: true,
        auth: {
          username: SMTP_USERNAME,
          password: SMTP_PASSWORD,
        },
      },
    });

    // Prepare email content
    const emailContent = htmlContent || textContent || subject;

    // Send email
    await client.send({
      from: `${from?.name || DEFAULT_FROM_NAME} <${from?.email || DEFAULT_FROM_EMAIL}>`,
      to: to,
      subject: subject,
      content: textContent || subject,
      html: htmlContent,
    });

    await client.close();

    const response: EmailResponse = {
      success: true,
      message: `Email sent successfully to ${to}`,
      messageId: `email-${Date.now()}`,
    };

    return new Response(JSON.stringify(response), {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error) {
    console.error("Email sending error:", error);

    const response: EmailResponse = {
      success: false,
      message: `Failed to send email: ${error instanceof Error ? error.message : "Unknown error"}`,
    };

    return new Response(JSON.stringify(response), {
      status: 500,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }
});
