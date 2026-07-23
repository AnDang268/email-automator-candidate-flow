/**
 * AI Service Router
 *
 * Automatically routes AI requests to:
 * - Direct AI service (local development)
 * - API proxy (production/Vercel)
 */

import { AIConfigService } from "./aiConfigService";

const IS_PRODUCTION = import.meta.env.PROD;
const USE_PROXY = import.meta.env.VITE_USE_AI_PROXY === "true";

export interface AIRequest {
  content: string;
  format?: "json" | "text";
  maxTokens?: number;
}

export interface AIResponse {
  text: string;
  usage?: any;
  model?: string;
  provider?: string;
}

export class AIServiceRouter {
  /**
   * Make AI request - automatically routes to direct or proxy
   */
  static async makeRequest(request: AIRequest): Promise<AIResponse> {
    // Use proxy in production or when explicitly enabled
    if (IS_PRODUCTION || USE_PROXY) {
      return await this.makeProxyRequest(request);
    } else {
      // Use direct service in development
      return await this.makeDirectRequest(request);
    }
  }

  /**
   * Direct AI service call (no proxy)
   */
  private static async makeDirectRequest(
    request: AIRequest,
  ): Promise<AIResponse> {
    console.log("🎯 Using direct AI service (development mode)");

    // Get AI provider instance
    const provider = await AIConfigService.getProvider();

    if (!provider) {
      throw new Error(
        "No AI provider configured. Please configure in System Admin.",
      );
    }

    // Get active provider info
    const activeProvider = await AIConfigService.getActiveProvider();

    if (!activeProvider) {
      throw new Error("No active AI provider found");
    }

    console.log(
      `✅ Using provider: ${activeProvider.name} (${activeProvider.model})`,
    );

    // Call Google AI directly
    const result = await provider.generateContent(request.content);
    const response = await result.response;
    let text = response.text();

    // Parse JSON if requested
    if (request.format === "json") {
      try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          text = JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        console.warn("Failed to parse JSON response, keeping as text");
      }
    }

    return {
      text: typeof text === "string" ? text : JSON.stringify(text),
      model: activeProvider.model,
      provider: activeProvider.provider,
      usage: { tokens: response.text().length },
    };
  }

  /**
   * Proxy AI service call (via API endpoint)
   */
  private static async makeProxyRequest(
    request: AIRequest,
  ): Promise<AIResponse> {
    console.log("🌐 Using AI proxy (production mode)");

    const response = await fetch("/api/ai/universal", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        content: request.content,
        format: request.format || "text",
        maxTokens: request.maxTokens || 4096,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        errorData.error || `HTTP ${response.status}: ${response.statusText}`,
      );
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || "AI request failed");
    }

    return {
      text: data.data.text,
      usage: data.data.usage,
      model: data.data.model,
      provider: data.data.provider,
    };
  }

  /**
   * Check if direct service is available
   */
  static async isDirectServiceAvailable(): Promise<boolean> {
    try {
      const provider = await AIConfigService.getProvider();
      return provider !== null;
    } catch {
      return false;
    }
  }
}
