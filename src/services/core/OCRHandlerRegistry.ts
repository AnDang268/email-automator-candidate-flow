/**
 * 🔄 OCR Handler Registry
 *
 * Dynamic provider handling system - NO MORE SWITCH CASE!
 * Providers register themselves and execute dynamically from database config
 */

export interface OCRHandler {
  providerId: string;
  displayName: string;
  execute: (
    file: File,
    config: any,
  ) => Promise<{ text: string; confidence: number; method: string }>;
  validateConfig: (config: any) => { valid: boolean; error?: string };
  requiredFields: string[];
}

export class OCRHandlerRegistry {
  private static handlers = new Map<string, OCRHandler>();

  /**
   * Register OCR provider handler
   */
  static register(handler: OCRHandler): void {
    console.log(
      `📝 Registering OCR handler: ${handler.providerId} (${handler.displayName})`,
    );
    this.handlers.set(handler.providerId, handler);
  }

  /**
   * Execute provider dynamically from database config
   */
  static async execute(
    providerId: string,
    file: File,
    config: any,
  ): Promise<{ text: string; confidence: number; method: string }> {
    const handler = this.handlers.get(providerId);

    if (!handler) {
      throw new Error(
        `Unknown OCR provider: ${providerId}. Available: ${Array.from(this.handlers.keys()).join(", ")}`,
      );
    }

    // Validate config before execution
    const validation = handler.validateConfig(config);
    if (!validation.valid) {
      throw new Error(`Invalid config for ${providerId}: ${validation.error}`);
    }

    console.log(`🔍 Executing OCR provider: ${handler.displayName}`);
    return await handler.execute(file, config);
  }

  /**
   * Get all registered providers
   */
  static getRegisteredProviders(): string[] {
    return Array.from(this.handlers.keys());
  }

  /**
   * Get provider info
   */
  static getProviderInfo(providerId: string): OCRHandler | undefined {
    return this.handlers.get(providerId);
  }

  /**
   * Check if provider is registered
   */
  static isRegistered(providerId: string): boolean {
    return this.handlers.has(providerId);
  }
}
