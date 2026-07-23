// Vercel Serverless Function for AI Providers List
// Production endpoint for /api/ai/providers

import { createClient } from "@supabase/supabase-js";

export default async function handler(req, res) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed",
    });
  }

  try {
    // Initialize Supabase client
    const supabase = createClient(
      process.env.VITE_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
    );

    // Get all provider configs from app_config
    const { data: configs } = await supabase
      .from("app_config")
      .select("key, value")
      .like("key", "ai.providers.%");

    // Group configs by provider
    const providerConfigs = {};
    configs?.forEach((config) => {
      const parts = config.key.split(".");
      const provider = parts[2]; // ai.providers.{provider}.{setting}
      const setting = parts[3];

      if (!providerConfigs[provider]) {
        providerConfigs[provider] = {};
      }
      providerConfigs[provider][setting] = config.value;
    });

    // Build providers array
    const providers = Object.entries(providerConfigs).map(([name, config]) => {
      const hasApiKey = config.api_key && config.api_key.length > 0;
      const isEnabled = config.enabled === "true";

      return {
        name,
        available: hasApiKey && isEnabled,
        configured: hasApiKey,
        enabled: isEnabled,
        model: config.model || "default",
        models: getAvailableModels(name),
      };
    });

    // Get active provider
    const { data: activeConfig } = await supabase
      .from("app_config")
      .select("value")
      .eq("key", "ai.active_provider")
      .single();

    const activeProvider = activeConfig?.value || "gemini";

    return res.status(200).json({
      success: true,
      data: providers.map((p) => ({
        ...p,
        isActive: p.name === activeProvider,
      })),
    });
  } catch (error) {
    console.error("❌ Providers endpoint error:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Internal server error",
    });
  }
}

function getAvailableModels(provider) {
  const modelMap = {
    gemini: ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-1.5-flash-8b"],
    openai: ["gpt-3.5-turbo", "gpt-4", "gpt-4-turbo", "gpt-4o"],
    claude: [
      "claude-3-sonnet-20240229",
      "claude-3-opus-20240229",
      "claude-3-haiku-20240307",
    ],
  };

  return modelMap[provider] || [];
}
