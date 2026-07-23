/**
 * AI Configuration Setup Script (Browser Console)
 *
 * Run this in browser console to set up AI configuration in database
 * Open browser console (F12) and paste this entire code, then press Enter
 */

async function setupAIConfiguration() {
  console.log("🔧 Setting up AI Configuration...\n");

  try {
    // Get supabase client from window (should be available in browser)
    const { supabase } = await import("/src/integrations/supabase/client.ts");

    // 1. Set up basic Gemini configuration
    console.log("1. Setting up Gemini configuration...");

    const geminiConfigs = [
      {
        key: "ai.gemini.enabled",
        value: "true",
        category: "ai",
        data_type: "boolean",
        is_public: false,
        is_encrypted: false,
        description: "Enable Gemini AI provider",
      },
      {
        key: "ai.gemini.api_key",
        value: "YOUR_ACTUAL_GEMINI_API_KEY_HERE", // User needs to replace this
        category: "ai",
        data_type: "string",
        is_public: false,
        is_encrypted: true,
        description: "Gemini API Key - Replace with your actual key",
      },
      {
        key: "ai.gemini.model",
        value: "gemini-1.5-flash-latest",
        category: "ai",
        data_type: "string",
        is_public: false,
        is_encrypted: false,
        description: "Gemini model name",
      },
      {
        key: "ai.gemini.temperature",
        value: "0.7",
        category: "ai",
        data_type: "number",
        is_public: false,
        is_encrypted: false,
        description: "Gemini temperature setting",
      },
      {
        key: "ai.gemini.max_tokens",
        value: "2048",
        category: "ai",
        data_type: "number",
        is_public: false,
        is_encrypted: false,
        description: "Gemini max tokens",
      },
      {
        key: "ai.active_provider",
        value: "gemini",
        category: "ai",
        data_type: "string",
        is_public: false,
        is_encrypted: false,
        description: "Currently active AI provider",
      },
    ];

    for (const config of geminiConfigs) {
      const { error } = await supabase
        .from("app_config")
        .upsert(config, { onConflict: "key" });

      if (error) {
        console.error(`❌ Failed to insert ${config.key}:`, error);
      } else {
        console.log(
          `✅ Set ${config.key}: ${config.key.includes("api_key") ? "[HIDDEN]" : config.value}`,
        );
      }
    }

    // 2. Set up AI extraction prompts
    console.log("\n2. Setting up AI extraction prompts...");

    const prompts = [
      {
        field_name: "fullName",
        field_type: "string",
        prompt_text:
          "Extract the full name of the candidate from this CV. Return only the name without any additional text.",
        validation_rules:
          '{"required": true, "minLength": 2, "maxLength": 100}',
        is_active: true,
        priority: 1,
        created_by: "system",
      },
      {
        field_name: "email",
        field_type: "string",
        prompt_text:
          "Extract the email address from this CV. Return only the email address in a valid format.",
        validation_rules:
          '{"required": false, "pattern": "^[\\\\w\\\\.-]+@[\\\\w\\\\.-]+\\\\.\\\\w+$"}',
        is_active: true,
        priority: 2,
        created_by: "system",
      },
      {
        field_name: "phone",
        field_type: "string",
        prompt_text:
          "Extract the phone number from this CV. Return only digits and common phone formatting.",
        validation_rules:
          '{"required": false, "pattern": "^[\\\\d\\\\s\\\\(\\\\)\\\\+\\\\-]{10,}$"}',
        is_active: true,
        priority: 3,
        created_by: "system",
      },
    ];

    for (const prompt of prompts) {
      const { error } = await supabase
        .from("ai_extraction_prompts")
        .upsert(prompt, { onConflict: "field_name" });

      if (error) {
        console.error(
          `❌ Failed to insert prompt ${prompt.field_name}:`,
          error,
        );
      } else {
        console.log(`✅ Set prompt: ${prompt.field_name}`);
      }
    }

    console.log("\n🎉 AI Configuration setup complete!");
    console.log(
      "\n⚠️ IMPORTANT: Update ai.gemini.api_key with your actual Gemini API key",
    );
    console.log('   Go to: System Admin → AI tab → "Cấu hình AI" button');

    return true;
  } catch (error) {
    console.error("❌ Setup failed:", error);
    return false;
  }
}

// Export to global scope
window.setupAIConfig = setupAIConfiguration;

console.log("🚀 AI Setup script loaded!");
console.log("Run: setupAIConfig() to set up AI configuration");
