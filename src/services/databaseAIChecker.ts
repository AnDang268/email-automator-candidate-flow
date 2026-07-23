/**
 * Database AI Config Checker
 * Kiểm tra config thực tế trong database
 */

import { supabase } from "@/integrations/supabase/client";

export class DatabaseAIChecker {
  static async checkRealDatabaseConfigs() {
    console.log("🔍 Checking REAL database AI configs...");

    try {
      // 1. Check app_config table for AI configs
      const { data: appConfigs, error: configError } = await supabase
        .from("app_config")
        .select("*")
        .ilike("key", "ai.%")
        .order("key");

      console.log("📊 app_config AI settings:", { appConfigs, configError });

      // 2. Check active provider specifically
      const { data: activeProvider } = await supabase
        .from("app_config")
        .select("*")
        .eq("key", "ai.active_provider");

      // 3. Check gemini model specifically
      const { data: geminiModel } = await supabase
        .from("app_config")
        .select("*")
        .eq("key", "ai.gemini.model");

      // 4. Check ai_providers_list
      const { data: providersList } = await supabase
        .from("app_config")
        .select("*")
        .eq("key", "ai_providers_list");

      return {
        allAIConfigs: appConfigs || [],
        activeProvider: activeProvider?.[0]?.value || null,
        geminiModel: geminiModel?.[0]?.value || null,
        providersList: providersList?.[0]?.value
          ? JSON.parse(providersList[0].value)
          : null,
        recommendation: null,
      };
    } catch (error) {
      console.error("❌ Database check failed:", error);
      return { error: error.message };
    }
  }

  static async makeRecommendation() {
    const result = await this.checkRealDatabaseConfigs();

    if (result.error) return result;

    // Analyze what's actually in database
    const analysis = {
      databaseActiveProvider: result.activeProvider,
      databaseGeminiModel: result.geminiModel,
      providersInList:
        result.providersList?.map((p) => ({ id: p.id, model: p.model })) || [],

      // Count versions
      has15: result.allAIConfigs.some(
        (c) => c.value && c.value.includes("1.5"),
      ),
      has25: result.allAIConfigs.some(
        (c) => c.value && c.value.includes("2.5"),
      ),
    };

    // Make recommendation
    let recommendation = "";
    if (analysis.databaseActiveProvider) {
      if (analysis.databaseActiveProvider.includes("2.5")) {
        recommendation =
          "DATABASE PREFERS: Gemini 2.5 Flash - Use this for consistency";
      } else if (analysis.databaseActiveProvider.includes("1.5")) {
        recommendation =
          "DATABASE PREFERS: Gemini 1.5 Flash - Use this for consistency";
      }
    } else {
      recommendation =
        "NO CLEAR PREFERENCE - Choose Gemini 2.5 Flash (newer model)";
    }

    return {
      ...result,
      analysis,
      recommendation,
    };
  }
}

// Auto-run
DatabaseAIChecker.makeRecommendation().then((result) => {
  console.log("🎯 FINAL RECOMMENDATION:", result);
});
