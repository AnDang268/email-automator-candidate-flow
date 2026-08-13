import { createClient } from "@supabase/supabase-js";

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://gfsokdunlgahmjdarwaf.supabase.co";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

export default async function handler(req, res) {
  // CORS Headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  try {
    const { code, refresh_token, redirect_uri } = req.body;

    if (!code && !refresh_token) {
      return res.status(400).json({ success: false, error: "Either code or refresh_token is required" });
    }

    console.log("🔑 Fetching Google Calendar credentials from app_config...");
    // Fetch Google Calendar configuration from app_config table
    const { data: configs, error: dbError } = await supabase
      .from("app_config")
      .select("key, value, encrypted_value, is_encrypted")
      .in("key", ["google_calendar.client_id", "google_calendar.client_secret"]);

    if (dbError) {
      throw new Error(`Failed to load Google Calendar config: ${dbError.message}`);
    }

    let clientId = "";
    let clientSecret = "";

    configs.forEach((config) => {
      const val = config.is_encrypted && config.encrypted_value ? config.encrypted_value : config.value;
      if (config.key === "google_calendar.client_id") {
        clientId = val;
      } else if (config.key === "google_calendar.client_secret") {
        clientSecret = val;
      }
    });

    if (!clientId || !clientSecret) {
      throw new Error("Google Calendar client ID or client secret is not configured in database.");
    }

    // Determine payload based on whether we are exchanging code or refreshing token
    const requestBody = code
      ? {
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri,
          grant_type: "authorization_code",
        }
      : {
          refresh_token,
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: "refresh_token",
        };

    console.log(`📡 Exchanging Google OAuth token (grant_type: ${requestBody.grant_type})...`);

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok) {
      console.error("❌ Google OAuth token exchange failed:", tokenData);
      return res.status(tokenResponse.status).json({
        success: false,
        error: tokenData.error || "Failed to exchange Google token",
        error_description: tokenData.error_description || tokenData.error || "Failed to exchange Google token",
      });
    }

    console.log("✅ Google OAuth token exchange successful");
    return res.status(200).json({
      success: true,
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      expires_in: tokenData.expires_in,
    });
  } catch (error) {
    console.error("❌ Google OAuth server error:", error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
}
