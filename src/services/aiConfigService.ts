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
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const config = JSON.parse(stored);
        return { ...this.DEFAULT_CONFIG, ...config };
      }
    } catch (error) {
      this.secureLog("❌ Failed to load AI config from storage:", error);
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
   * Test AI configuration
   */
  static async testConfig(
    config: AIConfig,
  ): Promise<{ success: boolean; message: string }> {
    if (!config.enabled) {
      return { success: false, message: "AI is disabled" };
    }

    const validation = this.validateConfig(config);
    if (!validation.isValid) {
      return { success: false, message: validation.errors.join(", ") };
    }

    try {
      const testPayload = {
        contents: [
          {
            parts: [
              {
                text: 'Test message: Please respond with "AI connection successful"',
              },
            ],
          },
        ],
        generationConfig: {
          temperature: config.temperature,
          maxOutputTokens: 100,
        },
      };

      const response = await fetch(`${config.endpoint}?key=${config.apiKey}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(testPayload),
        signal: AbortSignal.timeout(config.timeout),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (data.candidates && data.candidates[0]) {
        return { success: true, message: "AI connection successful!" };
      } else {
        return { success: false, message: "Invalid AI response format" };
      }
    } catch (error) {
      this.secureLog("❌ AI config test failed:", error);
      if (error instanceof Error && error.name === "TimeoutError") {
        return {
          success: false,
          message: "Connection timeout - check endpoint and network",
        };
      }
      return { success: false, message: `Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}` };
    }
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
    const config = this.getConfig();
    const validation = this.validateConfig(config);
    return config.enabled && validation.isValid;
  }
}
