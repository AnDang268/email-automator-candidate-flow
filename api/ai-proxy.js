/**
 * AI Proxy API - Server-side proxy to handle AI provider requests
 * Fixes CORS issues by routing AI API calls through our backend
 */

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3002;

// Supabase setup
const supabaseUrl =
  process.env.VITE_SUPABASE_URL || "https://gfsokdunlgahmjdarwaf.supabase.co";
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Middleware
app.use(
  cors({
    origin: ["http://localhost:8080", "https://hrflow.kienthanthin.com"],
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));

/**
 * Get configured AI providers from app_config table (JSON format)
 */
async function getConfiguredProviders() {
  try {
    // Get AI providers list from app_config (JSON format)
    const { data: configData } = await supabase
      .from("app_config")
      .select("value")
      .eq("key", "ai_providers_list")
      .single();

    if (!configData?.value) {
      console.log("⚠️ No ai_providers_list found in app_config");
      return {};
    }

    // Parse JSON providers list
    let providersList;
    try {
      providersList = JSON.parse(configData.value);
    } catch (error) {
      console.error("❌ Failed to parse ai_providers_list JSON:", error);
      return {};
    }

    if (!Array.isArray(providersList)) {
      console.error("❌ ai_providers_list is not an array");
      return {};
    }

    // Filter enabled providers and build providers object
    const enabledProviders = {};

    for (const provider of providersList) {
      if (provider.enabled && provider.apiKey && provider.apiKey.length > 0) {
        enabledProviders[provider.provider] = {
          id: provider.id,
          name: provider.name,
          model: provider.model,
          api_key: provider.apiKey,
          endpoint: provider.endpoint,
          maxTokens: provider.maxTokens || 1000,
          temperature: provider.temperature || 0.7,
          description: provider.description,
        };
      }
    }

    console.log(
      `🔧 Loaded ${Object.keys(enabledProviders).length} enabled AI providers from JSON config`,
    );
    return enabledProviders;
  } catch (error) {
    console.error("❌ Failed to get configured providers:", error);
    return {};
  }
}

/**
 * POST /api/ai/universal
 * Universal AI endpoint - switch providers dynamically without code changes
 */
app.post("/api/ai/universal", async (req, res) => {
  try {
    const {
      content,
      provider,
      model,
      format = "json",
      fallback = true,
    } = req.body;

    if (!content) {
      return res.status(400).json({
        success: false,
        error: "Content is required",
      });
    }

    console.log(`🤖 Universal AI request - Preferred: ${provider || "auto"}`);

    // Get dynamic AI providers from app_config (JSON format)
    const availableProviders = await getConfiguredProviders();

    if (Object.keys(availableProviders).length === 0) {
      return res.status(500).json({
        success: false,
        error: "No AI providers configured in ai_providers_list",
      });
    }

    // Determine provider to use
    let targetProvider = provider;
    if (!targetProvider || !availableProviders[targetProvider]) {
      targetProvider = getHighestPriorityProvider(availableProviders);
      console.log(`🔄 Using default provider: ${targetProvider}`);
    }

    // Prepare fallback chain if enabled
    const fallbackChain = fallback
      ? Object.keys(availableProviders).sort(
          (a, b) =>
            (availableProviders[b].priority || 0) -
            (availableProviders[a].priority || 0),
        )
      : [targetProvider];

    let lastError = "";

    // Try providers in fallback chain
    for (const currentProvider of fallbackChain) {
      try {
        console.log(`🤖 Trying provider: ${currentProvider}`);

        const result = await processAIRequest(currentProvider, {
          content,
          model: model || availableProviders[currentProvider].defaultModel,
          format,
          config: availableProviders[currentProvider],
        });

        console.log(`✅ Success with provider: ${currentProvider}`);

        return res.json({
          success: true,
          data: result,
          provider: currentProvider,
          model: result.model || model,
          fallbackUsed: currentProvider !== targetProvider,
        });
      } catch (error) {
        lastError = error.message;
        console.warn(`⚠️ Provider ${currentProvider} failed: ${lastError}`);

        if (!fallback) {
          break; // Don't try fallback if disabled
        }
      }
    }

    // All providers failed
    return res.status(500).json({
      success: false,
      error: `All providers failed. Last error: ${lastError}`,
      availableProviders: Object.keys(availableProviders),
      triedProviders: fallbackChain,
    });
  } catch (error) {
    console.error("Universal AI Error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

/**
 * GET /api/ai/providers
 * Get available providers and their status
 */
app.get("/api/ai/providers", async (req, res) => {
  try {
    const availableProviders = await getAvailableProviders();

    res.json({
      success: true,
      data: {
        available: Object.keys(availableProviders),
        configs: availableProviders,
        defaultProvider: getHighestPriorityProvider(availableProviders),
        fallbackChain: Object.keys(availableProviders).sort(
          (a, b) =>
            (availableProviders[b].priority || 0) -
            (availableProviders[a].priority || 0),
        ),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * Universal AI request processor
 */
async function processAIRequest(provider, { content, model, format, config }) {
  switch (provider) {
    case "gemini":
      return await callGeminiAPI(content, model, format, config);
    case "openai":
      return await callOpenAIAPI(content, model, format, config);
    case "claude":
      return await callClaudeAPI(content, model, format, config);
    default:
      throw new Error(`Unknown provider: ${provider}`);
  }
}

/**
 * Get available providers from Supabase config
 */
async function getAvailableProviders() {
  const providers = {};

  try {
    // Check Gemini
    const { data: geminiKey } = await supabase
      .from("app_config")
      .select("value, encrypted_value, is_encrypted")
      .eq("key", "ai.gemini.api_key")
      .single();

    const { data: geminiEnabled } = await supabase
      .from("app_config")
      .select("value")
      .eq("key", "ai.gemini.enabled")
      .single();

    if (geminiKey?.value && geminiEnabled?.value === "true") {
      providers.gemini = {
        name: "Google Gemini",
        apiKey: geminiKey.is_encrypted
          ? geminiKey.encrypted_value
          : geminiKey.value,
        defaultModel: "gemini-1.5-flash-latest",
        priority: 90,
        endpoint: "https://generativelanguage.googleapis.com/v1beta/models",
      };
    }

    // Check OpenAI
    const { data: openaiKey } = await supabase
      .from("app_config")
      .select("value, encrypted_value, is_encrypted")
      .eq("key", "ai.openai.api_key")
      .single();

    const { data: openaiEnabled } = await supabase
      .from("app_config")
      .select("value")
      .eq("key", "ai.openai.enabled")
      .single();

    if (openaiKey?.value && openaiEnabled?.value === "true") {
      providers.openai = {
        name: "OpenAI GPT",
        apiKey: openaiKey.is_encrypted
          ? openaiKey.encrypted_value
          : openaiKey.value,
        defaultModel: "gpt-4",
        priority: 80,
        endpoint: "https://api.openai.com/v1/chat/completions",
      };
    }

    // Check Claude
    const { data: claudeKey } = await supabase
      .from("app_config")
      .select("value, encrypted_value, is_encrypted")
      .eq("key", "ai.claude.api_key")
      .single();

    const { data: claudeEnabled } = await supabase
      .from("app_config")
      .select("value")
      .eq("key", "ai.claude.enabled")
      .single();

    if (claudeKey?.value && claudeEnabled?.value === "true") {
      providers.claude = {
        name: "Anthropic Claude",
        apiKey: claudeKey.is_encrypted
          ? claudeKey.encrypted_value
          : claudeKey.value,
        defaultModel: "claude-3-sonnet-20240229",
        priority: 70,
        endpoint: "https://api.anthropic.com/v1/messages",
      };
    }
  } catch (error) {
    console.error("Failed to load provider configs:", error);
  }

  return providers;
}

/**
 * Get highest priority provider
 */
function getHighestPriorityProvider(providers) {
  return (
    Object.keys(providers).sort(
      (a, b) => (providers[b].priority || 0) - (providers[a].priority || 0),
    )[0] || null
  );
}

/**
 * Standardized Gemini API caller
 */
async function callGeminiAPI(content, model, format, config) {
  const url = `${config.endpoint}/${model}:generateContent?key=${config.apiKey}`;

  const payload = {
    contents: [{ parts: [{ text: content }] }],
    generationConfig: {
      temperature: 0.7,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 8192,
      responseMimeType: format === "json" ? "application/json" : "text/plain",
    },
    safetySettings: [
      {
        category: "HARM_CATEGORY_HARASSMENT",
        threshold: "BLOCK_MEDIUM_AND_ABOVE",
      },
      {
        category: "HARM_CATEGORY_HATE_SPEECH",
        threshold: "BLOCK_MEDIUM_AND_ABOVE",
      },
      {
        category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
        threshold: "BLOCK_MEDIUM_AND_ABOVE",
      },
      {
        category: "HARM_CATEGORY_DANGEROUS_CONTENT",
        threshold: "BLOCK_MEDIUM_AND_ABOVE",
      },
    ],
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Gemini API error: ${response.statusText} - ${errorText.substring(0, 200)}`,
    );
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error("No response from Gemini API");
  }

  return {
    text,
    usage: data.usageMetadata,
    model: model,
  };
}

/**
 * Standardized OpenAI API caller
 */
async function callOpenAIAPI(content, model, format, config) {
  const payload = {
    model: model,
    messages: [{ role: "user", content: content }],
    temperature: 0.7,
    max_tokens: 4096,
    ...(format === "json" && { response_format: { type: "json_object" } }),
  };

  const response = await fetch(config.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `OpenAI API error: ${response.statusText} - ${errorText.substring(0, 200)}`,
    );
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;

  if (!text) {
    throw new Error("No response from OpenAI API");
  }

  return {
    text,
    usage: data.usage,
    model: data.model,
  };
}

/**
 * Standardized Claude API caller
 */
async function callClaudeAPI(content, model, format, config) {
  const payload = {
    model: model,
    max_tokens: 4096,
    temperature: 0.7,
    messages: [{ role: "user", content: content }],
  };

  const response = await fetch(config.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Claude API error: ${response.statusText} - ${errorText.substring(0, 200)}`,
    );
  }

  const data = await response.json();
  const text = data.content?.[0]?.text;

  if (!text) {
    throw new Error("No response from Claude API");
  }

  return {
    text,
    usage: data.usage,
    model: data.model,
  };
}

/**
 * POST /api/ai/gemini
 * Proxy requests to Gemini API
 */
app.post("/api/ai/gemini", async (req, res) => {
  try {
    const { content, model = "gemini-1.5-flash-latest" } = req.body;

    if (!content) {
      return res.status(400).json({
        success: false,
        error: "Content is required",
      });
    }

    // Get Gemini API key from Supabase config
    const { data: apiKeyConfig, error: keyError } = await supabase
      .from("app_config")
      .select("value, encrypted_value, is_encrypted")
      .eq("key", "ai.gemini.api_key")
      .single();

    if (keyError || !apiKeyConfig) {
      console.error("Failed to get Gemini API key:", keyError);
      return res.status(500).json({
        success: false,
        error: "AI service not configured",
      });
    }

    const apiKey = apiKeyConfig.is_encrypted
      ? apiKeyConfig.encrypted_value
      : apiKeyConfig.value;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        error: "Gemini API key not found",
      });
    }

    // Prepare Gemini API request
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const geminiPayload = {
      contents: [
        {
          parts: [
            {
              text: content,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 8192,
        responseMimeType: "application/json",
      },
      safetySettings: [
        {
          category: "HARM_CATEGORY_HARASSMENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE",
        },
        {
          category: "HARM_CATEGORY_HATE_SPEECH",
          threshold: "BLOCK_MEDIUM_AND_ABOVE",
        },
        {
          category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE",
        },
        {
          category: "HARM_CATEGORY_DANGEROUS_CONTENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE",
        },
      ],
    };

    console.log("🤖 Proxying request to Gemini API...");

    // Make request to Gemini
    const response = await fetch(geminiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(geminiPayload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Gemini API Error:", {
        status: response.status,
        statusText: response.statusText,
        body: errorText.substring(0, 500),
      });

      return res.status(response.status).json({
        success: false,
        error: `Gemini API error: ${response.statusText}`,
        details: errorText.substring(0, 200),
      });
    }

    const data = await response.json();

    // Extract response text
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!responseText) {
      return res.status(500).json({
        success: false,
        error: "No response from Gemini API",
      });
    }

    console.log("✅ Gemini response received successfully");

    res.json({
      success: true,
      data: {
        text: responseText,
        usage: data.usageMetadata,
        model: model,
      },
    });
  } catch (error) {
    console.error("AI Proxy Error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

/**
 * POST /api/ai/openai
 * Proxy requests to OpenAI API
 */
app.post("/api/ai/openai", async (req, res) => {
  try {
    const { content, model = "gpt-4" } = req.body;

    if (!content) {
      return res.status(400).json({
        success: false,
        error: "Content is required",
      });
    }

    // Get OpenAI API key from Supabase config
    const { data: apiKeyConfig, error: keyError } = await supabase
      .from("app_config")
      .select("value, encrypted_value, is_encrypted")
      .eq("key", "ai.openai.api_key")
      .single();

    if (keyError || !apiKeyConfig) {
      return res.status(500).json({
        success: false,
        error: "OpenAI service not configured",
      });
    }

    const apiKey = apiKeyConfig.is_encrypted
      ? apiKeyConfig.encrypted_value
      : apiKeyConfig.value;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        error: "OpenAI API key not found",
      });
    }

    // Make request to OpenAI
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model,
        messages: [
          {
            role: "user",
            content: content,
          },
        ],
        temperature: 0.7,
        max_tokens: 4096,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API Error:", errorText);

      return res.status(response.status).json({
        success: false,
        error: `OpenAI API error: ${response.statusText}`,
      });
    }

    const data = await response.json();

    res.json({
      success: true,
      data: {
        text: data.choices[0]?.message?.content,
        usage: data.usage,
        model: model,
      },
    });
  } catch (error) {
    console.error("OpenAI Proxy Error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

/**
 * GET /api/ai/status
 * Check AI service status
 */
app.get("/api/ai/status", async (req, res) => {
  try {
    // Check which AI providers are configured
    const { data: configs, error } = await supabase
      .from("app_config")
      .select("key, value, is_encrypted")
      .in("key", [
        "ai.gemini.api_key",
        "ai.openai.api_key",
        "ai.claude.api_key",
        "ai.active_provider",
      ]);

    if (error) {
      throw error;
    }

    const status = {
      gemini: false,
      openai: false,
      claude: false,
      activeProvider: "none",
    };

    configs.forEach((config) => {
      if (config.key === "ai.gemini.api_key" && config.value) {
        status.gemini = true;
      } else if (config.key === "ai.openai.api_key" && config.value) {
        status.openai = true;
      } else if (config.key === "ai.claude.api_key" && config.value) {
        status.claude = true;
      } else if (config.key === "ai.active_provider") {
        status.activeProvider = config.value || "none";
      }
    });

    res.json({
      success: true,
      data: status,
    });
  } catch (error) {
    console.error("Status check error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to check AI status",
    });
  }
});

/**
 * POST /api/google-calendar-token
 * Secure server-side proxy for Google Calendar OAuth to bypass CORS and CSP in browser.
 */
app.post("/api/google-calendar-token", async (req, res) => {
  try {
    const { code, refresh_token, redirect_uri } = req.body;

    if (!code && !refresh_token) {
      return res.status(400).json({ success: false, error: "Either code or refresh_token is required" });
    }

    console.log("🔑 [AI Proxy] Fetching Google Calendar credentials from app_config...");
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

    console.log(`📡 [AI Proxy] Exchanging Google OAuth token (grant_type: ${requestBody.grant_type})...`);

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
    return res.json({
      success: true,
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      expires_in: tokenData.expires_in,
    });
  } catch (error) {
    console.error("❌ Google OAuth server error:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "ai-proxy",
    timestamp: new Date().toISOString(),
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🤖 AI Proxy Server running on port ${PORT}`);
  console.log(`📡 Health check: http://localhost:${PORT}/health`);
  console.log(
    `🔄 CORS enabled for: http://localhost:8080, https://hrflow.kienthanthin.com`,
  );
});

export default app;
