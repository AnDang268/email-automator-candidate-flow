/**
 * Universal AI Provider Interface
 * Abstraction layer để switch providers dễ dàng không ảnh hưởng code
 */

// Base interface cho tất cả AI providers
export interface AIProvider {
  name: string;
  type: "gemini" | "openai" | "claude" | "custom";
  endpoint: string;
  apiKey: string;
  model: string;
  config: {
    temperature: number;
    maxTokens: number;
    timeout: number;
  };
}

// Standardized request/response format
export interface AIRequest {
  prompt: string;
  context?: string;
  format?: "json" | "text";
  options?: Record<string, any>;
}

export interface AIResponse {
  success: boolean;
  data?: {
    text: string;
    usage?: {
      promptTokens: number;
      completionTokens: number;
      totalTokens: number;
    };
    metadata?: Record<string, any>;
  };
  error?: string;
  provider: string;
  model: string;
}

// Abstract base class cho tất cả providers
export abstract class BaseAIProvider {
  protected config: AIProvider;

  constructor(config: AIProvider) {
    this.config = config;
  }

  // Abstract methods mà mọi provider phải implement
  abstract generateContent(request: AIRequest): Promise<AIResponse>;
  abstract validateConfig(): Promise<boolean>;
  abstract getModelInfo(): { name: string; capabilities: string[] };

  // Common utilities
  protected formatError(error: any): string {
    return error instanceof Error ? error.message : String(error);
  }

  protected validateRequest(request: AIRequest): void {
    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new Error("Prompt is required");
    }
  }
}

// Gemini Provider Implementation
export class GeminiProvider extends BaseAIProvider {
  async generateContent(request: AIRequest): Promise<AIResponse> {
    this.validateRequest(request);

    try {
      const payload = {
        contents: [
          {
            parts: [{ text: request.prompt }],
          },
        ],
        generationConfig: {
          temperature: this.config.config.temperature,
          maxOutputTokens: this.config.config.maxTokens,
          responseMimeType:
            request.format === "json" ? "application/json" : "text/plain",
        },
      };

      const response = await fetch(
        `${this.config.endpoint}?key=${this.config.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(this.config.config.timeout),
        },
      );

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.statusText}`);
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

      return {
        success: true,
        data: {
          text,
          usage: data.usageMetadata,
          metadata: { model: this.config.model },
        },
        provider: "gemini",
        model: this.config.model,
      };
    } catch (error) {
      return {
        success: false,
        error: this.formatError(error),
        provider: "gemini",
        model: this.config.model,
      };
    }
  }

  async validateConfig(): Promise<boolean> {
    try {
      const testRequest: AIRequest = { prompt: "Test connection" };
      const result = await this.generateContent(testRequest);
      return result.success;
    } catch {
      return false;
    }
  }

  getModelInfo() {
    return {
      name: this.config.model,
      capabilities: ["text_generation", "json_mode", "function_calling"],
    };
  }
}

// OpenAI Provider Implementation
export class OpenAIProvider extends BaseAIProvider {
  async generateContent(request: AIRequest): Promise<AIResponse> {
    this.validateRequest(request);

    try {
      const payload = {
        model: this.config.model,
        messages: [{ role: "user", content: request.prompt }],
        temperature: this.config.config.temperature,
        max_tokens: this.config.config.maxTokens,
        ...(request.format === "json" && {
          response_format: { type: "json_object" },
        }),
      };

      const response = await fetch(this.config.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(this.config.config.timeout),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.statusText}`);
      }

      const data = await response.json();
      const text = data.choices?.[0]?.message?.content || "";

      return {
        success: true,
        data: {
          text,
          usage: data.usage,
          metadata: { model: data.model },
        },
        provider: "openai",
        model: this.config.model,
      };
    } catch (error) {
      return {
        success: false,
        error: this.formatError(error),
        provider: "openai",
        model: this.config.model,
      };
    }
  }

  async validateConfig(): Promise<boolean> {
    try {
      const testRequest: AIRequest = { prompt: "Test connection" };
      const result = await this.generateContent(testRequest);
      return result.success;
    } catch {
      return false;
    }
  }

  getModelInfo() {
    return {
      name: this.config.model,
      capabilities: [
        "text_generation",
        "json_mode",
        "function_calling",
        "vision",
      ],
    };
  }
}

// Claude Provider Implementation
export class ClaudeProvider extends BaseAIProvider {
  async generateContent(request: AIRequest): Promise<AIResponse> {
    this.validateRequest(request);

    try {
      const payload = {
        model: this.config.model,
        max_tokens: this.config.config.maxTokens,
        temperature: this.config.config.temperature,
        messages: [{ role: "user", content: request.prompt }],
      };

      const response = await fetch(this.config.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.config.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(this.config.config.timeout),
      });

      if (!response.ok) {
        throw new Error(`Claude API error: ${response.statusText}`);
      }

      const data = await response.json();
      const text = data.content?.[0]?.text || "";

      return {
        success: true,
        data: {
          text,
          usage: data.usage,
          metadata: { model: data.model },
        },
        provider: "claude",
        model: this.config.model,
      };
    } catch (error) {
      return {
        success: false,
        error: this.formatError(error),
        provider: "claude",
        model: this.config.model,
      };
    }
  }

  async validateConfig(): Promise<boolean> {
    try {
      const testRequest: AIRequest = { prompt: "Test connection" };
      const result = await this.generateContent(testRequest);
      return result.success;
    } catch {
      return false;
    }
  }

  getModelInfo() {
    return {
      name: this.config.model,
      capabilities: ["text_generation", "large_context", "reasoning"],
    };
  }
}
