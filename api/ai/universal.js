// Vercel Serverless Function for Universal AI Provider
// Production-ready endpoint for /api/ai/universal

import { createClient } from "@supabase/supabase-js";

// Helper function to map provider names
function mapProviderName(providerName) {
  const name = providerName.toLowerCase();
  if (name.includes("gemini") || name.includes("google")) return "gemini";
  if (name.includes("openai") || name.includes("gpt")) return "openai";
  if (name.includes("claude") || name.includes("anthropic")) return "claude";
  return null;
}

// Dynamic AI Provider loader from ai_providers table
async function getAIProviders(supabase) {
  const providers = {};

  console.log("📋 Loading AI providers from ai_providers table...");

  // Query ai_providers table (NEW dedicated table)
  const { data: aiProviders, error } = await supabase
    .from("ai_providers")
    .select("*")
    .eq("enabled", true)
    .order("priority");

  if (error) {
    console.error("❌ Failed to load AI providers:", error);
    return providers;
  }

  if (!aiProviders || aiProviders.length === 0) {
    console.warn("⚠️ No enabled AI providers found in ai_providers table");
    return providers;
  }

  console.log(`✅ Found ${aiProviders.length} enabled AI providers`);

  // Convert database format to provider functions
  for (const provider of aiProviders) {
    const providerName = mapProviderName(provider.provider_type);

    if (!providerName) {
      console.warn(`⚠️ Unknown provider type: ${provider.provider_type}`);
      continue;
    }

    if (!provider.api_key || provider.api_key.length === 0) {
      console.warn(
        `⚠️ Provider ${provider.name} (${providerName}) has no API key`,
      );
      continue;
    }

    // Create provider function
    const providerFunc = await createProviderFunction(providerName, {
      apiKey: provider.api_key,
      model: provider.model || "default",
      endpoint: provider.endpoint,
      temperature: provider.temperature || 0.7,
      maxTokens: provider.max_tokens || 4096,
    });

    if (providerFunc) {
      providers[providerName] = providerFunc;
      console.log(`✅ Loaded provider: ${provider.name} (${providerName})`);
    }
  }

  if (Object.keys(providers).length === 0) {
    console.warn(
      "⚠️ No AI providers could be loaded. Configure in System Admin → AI/ML tab.",
    );
  } else {
    console.log(`✅ Total providers loaded: ${Object.keys(providers).length}`);
  }

  return providers;
}

// Dynamic provider function creator
// All config from database, no hardcoded values per project rules
async function createProviderFunction(providerName, config) {
  switch (providerName) {
    case "gemini":
      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      return async (content, options = {}) => {
        if (!config.apiKey) {
          throw new Error("Gemini API key not configured in database");
        }
        const genAI = new GoogleGenerativeAI(config.apiKey);
        const model = genAI.getGenerativeModel({ model: config.model });

        const result = await model.generateContent(content);
        const response = await result.response;
        return {
          text: response.text(),
          provider: "gemini",
          model: config.model,
          usage: { tokens: response.text().length },
        };
      };

    case "openai":
      const { OpenAI } = await import("openai");
      return async (content, options = {}) => {
        if (!config.apiKey) {
          throw new Error("OpenAI API key not configured in database");
        }
        const openai = new OpenAI({ apiKey: config.apiKey });
        const completion = await openai.chat.completions.create({
          model: config.model,
          messages: [{ role: "user", content }],
          max_tokens: options.maxTokens || 1000,
        });

        return {
          text: completion.choices[0].message.content,
          provider: "openai",
          model: config.model,
          usage: completion.usage,
        };
      };

    case "claude":
      const { Anthropic } = await import("@anthropic-ai/sdk");
      return async (content, options = {}) => {
        if (!config.apiKey) {
          throw new Error("Claude API key not configured in database");
        }
        const anthropic = new Anthropic({ apiKey: config.apiKey });
        const message = await anthropic.messages.create({
          model: config.model,
          max_tokens: options.maxTokens || 1000,
          messages: [{ role: "user", content }],
        });

        return {
          text: message.content[0].text,
          provider: "claude",
          model: config.model,
          usage: message.usage,
        };
      };

    default:
      return null;
  }
}

export default async function handler(req, res) {
  // CORS headers for production
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed",
    });
  }

  try {
    const {
      content,
      preferredProvider,
      format = "text",
      fallback = true,
      maxTokens = 1000,
    } = req.body;

    if (!content) {
      return res.status(400).json({
        success: false,
        error: "Content is required",
      });
    }

    // Initialize Supabase client for config
    const supabase = createClient(
      process.env.VITE_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY, // Use service role for server-side
    );

    // Get dynamic AI providers from app_config
    const AI_PROVIDERS = await getAIProviders(supabase);

    if (Object.keys(AI_PROVIDERS).length === 0) {
      return res.status(500).json({
        success: false,
        error: "No AI providers configured or available",
      });
    }

    // Get active provider from ai_providers table
    let activeProvider = preferredProvider;
    if (!activeProvider) {
      const { data: activeProviderData } = await supabase
        .from("ai_providers")
        .select("provider_type")
        .eq("is_active", true)
        .single();

      if (activeProviderData) {
        activeProvider = mapProviderName(activeProviderData.provider_type);
      } else {
        // Fallback to first available provider
        activeProvider = Object.keys(AI_PROVIDERS)[0];
      }
    }

    // Try providers in order: preferred -> active -> all available
    let result;
    let fallbackUsed = false;
    const availableProviders = Object.keys(AI_PROVIDERS);
    const providerOrder = [
      activeProvider,
      ...availableProviders.filter((p) => p !== activeProvider),
    ].filter(Boolean);

    for (const provider of providerOrder) {
      if (!AI_PROVIDERS[provider]) continue;

      try {
        console.log(`🤖 Trying provider: ${provider}`);
        result = await AI_PROVIDERS[provider](content, { maxTokens });

        if (provider !== activeProvider) {
          fallbackUsed = true;
        }
        break;
      } catch (error) {
        console.error(`❌ ${provider} failed:`, error.message);
        if (!fallback) {
          throw error;
        }
        continue;
      }
    }

    if (!result) {
      return res.status(500).json({
        success: false,
        error: "All configured AI providers failed",
      });
    }

    // Format response based on requested format
    if (format === "json") {
      try {
        const jsonMatch = result.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          result.text = JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        // Keep as text if JSON parsing fails
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        ...result,
        fallbackUsed,
        format,
        timestamp: new Date().toISOString(),
        availableProviders: availableProviders,
      },
    });
  } catch (error) {
    console.error("❌ Universal AI endpoint error:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Internal server error",
    });
  }
}
