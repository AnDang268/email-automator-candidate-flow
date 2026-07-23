/**
 * 🔧 Config-Driven AI Toggle Handler
 *
 * Validates both AI provider + ai_mapping_config before enabling AI mode
 * Replaces simple toggle with comprehensive validation
 */

import { AIConfigService } from "@/services/aiConfigService";
import { toast } from "@/components/ui/use-toast";

interface AIToggleValidationResult {
  success: boolean;
  canEnableAI: boolean;
  message?: string;
  mappingConfig?: any;
}

export class ConfigDrivenAIToggle {
  /**
   * Validate if AI mode can be enabled with full config checking
   */
  static async validateAIToggle(
    wantToEnable: boolean,
  ): Promise<AIToggleValidationResult> {
    if (!wantToEnable) {
      // User wants to disable AI - always allowed
      return { success: true, canEnableAI: false };
    }

    try {
      // Step 1: Check AI provider availability
      console.log("🔍 Checking AI provider availability...");
      const activeProvider = await AIConfigService.getActiveProvider();

      if (
        !activeProvider ||
        !activeProvider.enabled ||
        !activeProvider.apiKey
      ) {
        // Try auto-migration first
        const { LegacyConfigConsolidation } = await import(
          "@/utils/legacyConfigConsolidation"
        );
        const migrationResult =
          await LegacyConfigConsolidation.autoConsolidateIfNeeded();

        if (!migrationResult) {
          return {
            success: false,
            canEnableAI: false,
            message:
              "Không có AI Provider được cấu hình. Vui lòng thiết lập trong System Admin.",
          };
        }

        // Check again after migration
        const providerAfterMigration =
          await AIConfigService.getActiveProvider();
        if (
          !providerAfterMigration?.enabled ||
          !providerAfterMigration.apiKey
        ) {
          return {
            success: false,
            canEnableAI: false,
            message:
              "AI Provider không khả dụng sau migration. Kiểm tra cấu hình trong System Admin.",
          };
        }
      }

      console.log("✅ AI provider available");

      // Step 2: Check AI mapping configuration
      console.log("🔍 Checking AI mapping configuration...");
      const { aiMappingConfigService } = await import(
        "@/services/aiMappingConfigService"
      );
      const mappingConfigResult =
        await aiMappingConfigService.getActiveConfig();

      if (!mappingConfigResult.success || !mappingConfigResult.data) {
        return {
          success: false,
          canEnableAI: false,
          message:
            "Không tìm thấy AI Mapping Configuration. Vui lòng tạo config trong System Admin.",
        };
      }

      const mappingConfig = mappingConfigResult.data;

      if (!mappingConfig.enabled) {
        return {
          success: false,
          canEnableAI: false,
          message: `AI Mapping Config "${mappingConfig.name}" đang bị tắt. Vui lòng bật trong System Admin.`,
        };
      }

      console.log(`✅ AI mapping config validated: ${mappingConfig.name}`);

      // Step 3: Validate config compatibility
      const currentProvider = await AIConfigService.getActiveProvider(); // Re-fetch to ensure non-null
      if (
        mappingConfig.ai_provider &&
        currentProvider?.provider !== mappingConfig.ai_provider
      ) {
        console.warn(
          `⚠️ Provider mismatch: active=${currentProvider?.provider}, config=${mappingConfig.ai_provider}`,
        );
        return {
          success: true, // Still allow, but warn
          canEnableAI: true,
          message: `Cảnh báo: Provider hiện tại (${currentProvider?.provider}) khác với config (${mappingConfig.ai_provider})`,
          mappingConfig,
        };
      }

      // ✅ All checks passed
      return {
        success: true,
        canEnableAI: true,
        message: `Đã xác thực AI config: ${mappingConfig.name}`,
        mappingConfig,
      };
    } catch (error) {
      console.error("❌ AI toggle validation failed:", error);
      return {
        success: false,
        canEnableAI: false,
        message: `Lỗi kiểm tra config: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Handle AI mode toggle with full validation and user feedback
   */
  static async handleToggle(
    checked: boolean,
    currentState: boolean,
    setAiMode: (mode: boolean) => void,
  ): Promise<boolean> {
    console.log(`🔄 AI Mode toggle: ${currentState} → ${checked}`);

    // Update state immediately for UI responsiveness
    setAiMode(checked);

    // Validate the toggle
    const validation = await this.validateAIToggle(checked);

    if (!validation.success || !validation.canEnableAI) {
      // Validation failed - revert state and show error
      setAiMode(false);

      toast({
        title: "Không thể bật AI Mode",
        description:
          validation.message || "Có lỗi xảy ra khi kiểm tra cấu hình AI",
        variant: "destructive",
      });

      return false;
    }

    // Success - show confirmation message if needed
    if (checked && validation.message) {
      toast({
        title: "AI Mode đã được bật",
        description: validation.message,
        variant: "default",
      });
    }

    // Save preference to localStorage
    try {
      localStorage.setItem("ai_mode_preference", checked.toString());
      console.log(`💾 Saved AI mode preference: ${checked}`);
    } catch (error) {
      console.warn("⚠️ Failed to save AI mode preference:", error);
    }

    return true;
  }

  /**
   * Get AI mode preference from localStorage with config validation
   */
  static async getPreferredAIMode(): Promise<boolean> {
    try {
      const saved = localStorage.getItem("ai_mode_preference");
      const userPreference = saved === "true";

      if (!userPreference) {
        return false; // User prefers disabled
      }

      // User prefers enabled - validate if it's actually possible
      const validation = await this.validateAIToggle(true);

      return validation.success && validation.canEnableAI;
    } catch (error) {
      console.warn("⚠️ Failed to get AI mode preference:", error);
      return false; // Default to disabled on error
    }
  }
}

export default ConfigDrivenAIToggle;
