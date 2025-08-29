export interface AIConfig {
  enabled: boolean;
  apiKey: string;
  endpoint: string;
  model: string;
  temperature: number;
  maxTokens: number;
  timeout: number;
}

export interface AIConfigValidation {
  isValid: boolean;
  errors: string[];
}

/**
 * AI Configuration Service
 * Manages AI settings that users can configure
 *
 * SECURITY NOTE: This service handles sensitive API keys.
 * Always use getMaskedConfig() for logging to prevent key exposure.
 */
export class AIConfigService {
  private static readonly STORAGE_KEY = "ai_config";

  private static readonly DEFAULT_CONFIG: AIConfig = {
    enabled: false,
    apiKey: "",
    endpoint:
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent",
    model: "gemini-1.5-flash-latest",
    temperature: 0.1,
    maxTokens: 8192,
    timeout: 30000,
  };

  /**
   * Mask sensitive data for logging (security)
   * CRITICAL: Always use this for any console output
   */
  private static maskSensitiveData(config: AIConfig): Partial<AIConfig> {
    const masked = { ...config };

    // Mask API key - only show first 3 and last 3 characters
    if (masked.apiKey && masked.apiKey.length > 6) {
      const first = masked.apiKey.substring(0, 3);
      const last = masked.apiKey.substring(masked.apiKey.length - 3);
      const middle = "*".repeat(Math.max(0, masked.apiKey.length - 6));
      masked.apiKey = `${first}${middle}${last}`;
    } else if (masked.apiKey) {
      masked.apiKey = "*".repeat(masked.apiKey.length);
    }

    return masked;
  }

  /**
   * Secure console logging (production safe)
   */
  private static secureLog(message: string, data?: unknown): void {
    // In production, minimize logging of sensitive operations
    if (process.env.NODE_ENV === "production") {
      // Only log errors and critical info in production
      if (message.includes("❌") || message.includes("CRITICAL")) {
        console.log(message, data);
      }
    } else {
      // Full logging in development
      console.log(message, data);
    }
  }

  /**
   * Get current AI configuration
   */
  static getConfig(): AIConfig {
    try {
      // Check if localStorage is available
      if (typeof localStorage === 'undefined') {
        this.secureLog("⚠️ localStorage not available, using default config");
        return { ...this.DEFAULT_CONFIG };
      }

      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        try {
          const config = JSON.parse(stored);
          // Validate the parsed config has required properties
          if (typeof config === 'object' && config !== null) {
            return { ...this.DEFAULT_CONFIG, ...config };
          } else {
            this.secureLog("⚠️ Invalid config format in storage, using default");
            return { ...this.DEFAULT_CONFIG };
          }
        } catch (parseError) {
          this.secureLog("❌ Failed to parse stored config:", parseError);
          // Clear corrupted data
          localStorage.removeItem(this.STORAGE_KEY);
          return { ...this.DEFAULT_CONFIG };
        }
      }
    } catch (error) {
      this.secureLog("❌ Failed to access localStorage:", error);
    }
    return { ...this.DEFAULT_CONFIG };
  }

  /**
   * Get masked configuration for logging (security safe)
   * USE THIS for all console output instead of getConfig()
   */
  static getMaskedConfig(): Partial<AIConfig> {
    const config = this.getConfig();
    return this.maskSensitiveData(config);
  }

  /**
   * Save AI configuration (with security logging)
   */
  static saveConfig(config: AIConfig): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(config));
      this.secureLog(
        "✅ AI config saved successfully (masked):",
        this.maskSensitiveData(config),
      );
    } catch (error) {
      this.secureLog("❌ CRITICAL: Failed to save AI config:", error);
      throw error;
    }
  }

  /**
   * Validate AI configuration
   */
  static validateConfig(config: AIConfig): AIConfigValidation {
    const errors: string[] = [];

    if (config.enabled) {
      if (!config.apiKey || config.apiKey.trim().length === 0) {
        errors.push("API Key is required when AI is enabled");
      }

      if (!config.endpoint || !config.endpoint.startsWith("https://")) {
        errors.push("Valid HTTPS endpoint is required");
      }

      if (!config.model || config.model.trim().length === 0) {
        errors.push("AI model name is required");
      }

      if (config.temperature < 0 || config.temperature > 2) {
        errors.push("Temperature must be between 0 and 2");
      }

      if (config.maxTokens < 100 || config.maxTokens > 10000) {
        errors.push("Max tokens must be between 100 and 10000");
      }

      if (config.timeout < 5000 || config.timeout > 60000) {
        errors.push("Timeout must be between 5 and 60 seconds");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }


  /**
   * Reset configuration to defaults
   */
  static resetConfig(): AIConfig {
    const defaultConfig = { ...this.DEFAULT_CONFIG };
    this.saveConfig(defaultConfig);
    return defaultConfig;
  }

  /**
   * Check if AI is available and configured
   */
  static isAIAvailable(): boolean {
    try {
      const config = this.getConfig();
      const validation = this.validateConfig(config);
      this.secureLog("🧠 AI availability check:", {
        enabled: config.enabled,
        isValid: validation.isValid,
        errors: validation.errors
      });
      return config.enabled && validation.isValid;
    } catch (error) {
      this.secureLog("❌ Error checking AI availability:", error);
      return false;
    }
  }
}
