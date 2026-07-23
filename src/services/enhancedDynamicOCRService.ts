/**
 * 🎯 Enhanced Dynamic OCR Service with Database Configuration
 *
 * Uses new database-driven OCR provider configuration system
 * Supports UI-managed providers and instances with AI integration
 */

import {
  DynamicOCRConfigService,
  type OCRInstanceConfig,
  type OCRProviderConfig,
} from "./dynamicOCRConfigService";
import { OCRHandlerRegistry } from "./core/OCRHandlerRegistry";
import { VietnameseTextNormalizer } from "@/utils/vietnameseTextNormalizer";
import { UniversalAIManager } from "@/services/ai/UniversalAIManager";
// Import handlers to auto-register them
import "./ocr/handlers/OCRProviderHandlers";

export interface EnhancedOCRResult {
  text: string;
  confidence: number;
  method: string;
  providerId: string;
  providerName: string;
  instanceName: string;
  processingTime: number;
  fallbackUsed: boolean;
  aiAnalysisUsed: boolean;
  aiEnhancedData?: Record<string, any>;
  metadata: {
    fileSize: number;
    fileName: string;
    timestamp: string;
    successRate: number;
  };
}

export class EnhancedDynamicOCRService {
  /**
   * Perform OCR using database-configured providers and instances
   * Supports AI-enhanced analysis and fallback chains
   */
  static async performOCR(
    file: File,
    useAI: boolean = true,
  ): Promise<EnhancedOCRResult> {
    const startTime = Date.now();

    console.log(
      "🎯 Starting Enhanced Dynamic OCR processing (database-driven)...",
    );
    console.log(
      `📄 Processing file: ${file.name} (${(file.size / (1024 * 1024)).toFixed(1)}MB)`,
    );

    // Step 1: Get enabled OCR instances from database
    const instances = await DynamicOCRConfigService.getUserInstanceConfigs();

    if (!instances || instances.length === 0) {
      throw new Error(
        "No OCR instances configured. Please add OCR providers in settings.",
      );
    }

    // Sort by priority (ascending - lower numbers = higher priority)
    const sortedInstances = instances.sort(
      (a, b) => (a.priority || 999) - (b.priority || 999),
    );

    console.log(
      `🔍 Found ${sortedInstances.length} configured OCR instances:`,
      sortedInstances.map(
        (i) => `${i.instance_name} (${i.provider_config.display_name})`,
      ),
    );

    let lastError: Error | null = null;
    let fallbackUsed = false;

    // Step 2: Try each instance in priority order
    for (let i = 0; i < sortedInstances.length; i++) {
      const instance = sortedInstances[i];

      if (i > 0) {
        fallbackUsed = true;
        console.log(`⚠️ Trying fallback instance: ${instance.instance_name}`);
      }

      try {
        console.log(
          `🚀 Processing with: ${instance.instance_name} (${instance.provider_config.display_name})`,
        );

        const result = await this.processWithInstance(instance, file, useAI);

        // Update success statistics
        await DynamicOCRConfigService.updateUsageStats(
          instance.id,
          true,
          Date.now() - startTime,
        );

        console.log(
          `✅ OCR completed successfully with ${instance.instance_name}`,
        );

        return {
          ...result,
          instanceName: instance.instance_name,
          fallbackUsed,
          metadata: {
            fileSize: file.size,
            fileName: file.name,
            timestamp: new Date().toISOString(),
            successRate:
              instance.total_requests > 0
                ? (instance.successful_requests / instance.total_requests) * 100
                : 0,
          },
        };
      } catch (error: any) {
        console.error(
          `❌ OCR failed with ${instance.instance_name}:`,
          error.message,
        );
        lastError = error;

        // Update failure statistics
        await DynamicOCRConfigService.updateUsageStats(
          instance.id,
          false,
          Date.now() - startTime,
          error.message,
        );

        // Continue to next provider
        continue;
      }
    }

    // All providers failed
    throw new Error(
      `All OCR providers failed. Last error: ${lastError?.message || "Unknown error"}`,
    );
  }

  /**
   * Process file with specific OCR instance
   */
  private static async processWithInstance(
    instance: OCRInstanceConfig & { provider_config: OCRProviderConfig },
    file: File,
    useAI: boolean,
  ): Promise<
    Omit<EnhancedOCRResult, "instanceName" | "fallbackUsed" | "metadata">
  > {
    const startTime = Date.now();

    // Step 1: Check if provider is registered in handler registry
    const providerId = instance.provider_config.provider_id;

    if (!OCRHandlerRegistry.isRegistered(providerId)) {
      throw new Error(
        `Provider ${providerId} is not registered. Available: ${OCRHandlerRegistry.getRegisteredProviders().join(", ")}`,
      );
    }

    // Step 2: Prepare configuration (merge default + instance configs)
    const config = {
      ...instance.provider_config.default_config,
      ...instance.config_data,
      ...instance.credentials,
    };

    console.log(`🔧 Using config for ${providerId}:`, Object.keys(config));

    // Step 3: Execute OCR with timeout
    const timeoutMs = 90000; // 90 seconds timeout

    const ocrPromise = OCRHandlerRegistry.execute(providerId, file, config);

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(
          new Error(
            `OCR timeout after ${timeoutMs / 1000}s for ${instance.instance_name}`,
          ),
        );
      }, timeoutMs);
    });

    const ocrResult = await Promise.race([ocrPromise, timeoutPromise]);

    const processingTime = Date.now() - startTime;

    // Step 4: Normalize text
    let normalizedText = VietnameseTextNormalizer.normalizeText(ocrResult.text);

    // Step 5: AI Enhancement (if enabled and configured)
    let aiAnalysisUsed = false;
    let aiEnhancedData: Record<string, any> | undefined;

    if (useAI && instance.use_ai_analysis && normalizedText.trim()) {
      try {
        console.log(
          `🧠 Running AI analysis with ${instance.ai_provider}/${instance.ai_model}...`,
        );

        const aiResult = await this.performAIAnalysis(
          normalizedText,
          instance.ai_provider,
          instance.ai_model,
          file.name,
        );

        if (aiResult) {
          aiAnalysisUsed = true;
          aiEnhancedData = aiResult;
          console.log("✨ AI analysis completed successfully");
        }
      } catch (error: any) {
        console.warn(
          "⚠️ AI analysis failed, using raw OCR text:",
          error.message,
        );
        // Continue with raw OCR text
      }
    }

    return {
      text: normalizedText,
      confidence: ocrResult.confidence,
      method: ocrResult.method,
      providerId,
      providerName: instance.provider_config.display_name,
      processingTime,
      aiAnalysisUsed,
      aiEnhancedData,
    };
  }

  /**
   * Perform AI analysis on OCR text
   */
  private static async performAIAnalysis(
    text: string,
    aiProvider: string,
    aiModel: string,
    fileName: string,
  ): Promise<Record<string, any> | null> {
    try {
      // Get AI service with specific provider/model
      const prompt = `Analyze this OCR text from document "${fileName}" and extract structured information.
      Return JSON with: {
        "document_type": "type of document",
        "key_information": ["list", "of", "key", "points"],
        "entities": {
          "names": ["person names"],
          "dates": ["dates found"],
          "locations": ["places mentioned"],
          "organizations": ["companies/orgs"]
        },
        "confidence": 0.95,
        "summary": "brief summary"
      }
      
      OCR Text:
      ${text}`;

      // Use UniversalAIManager for AI generation
      const aiManager = UniversalAIManager.getInstance();
      await aiManager.initialize();

      const response = await aiManager.generateContent({
        prompt: prompt,
        systemContext: "OCR text analysis",
        options: {},
      });

      if (response.success && response.data) {
        try {
          // Try to parse as JSON
          const parsed = JSON.parse(response.data);
          return parsed;
        } catch {
          // If not JSON, return as text summary
          return {
            summary: response.data,
            confidence: 0.8,
            raw_response: true,
          };
        }
      }

      return null;
    } catch (error: any) {
      console.error("AI analysis failed:", error);
      return null;
    }
  }

  /**
   * Get default OCR instance
   */
  static async getDefaultInstance(): Promise<
    (OCRInstanceConfig & { provider_config: OCRProviderConfig }) | null
  > {
    const instances = await DynamicOCRConfigService.getUserInstanceConfigs();
    return (
      instances.find((i) => i.is_default && i.enabled) ||
      instances.find((i) => i.enabled) ||
      null
    );
  }

  /**
   * Test OCR instance with sample file
   */
  static async testInstance(
    instanceId: string,
    testFile?: File,
  ): Promise<{
    success: boolean;
    result?: EnhancedOCRResult;
    error?: string;
    duration: number;
  }> {
    const startTime = Date.now();

    try {
      // Get instance config
      const instances = await DynamicOCRConfigService.getUserInstanceConfigs();
      const instance = instances.find((i) => i.id === instanceId);

      if (!instance) {
        return {
          success: false,
          error: "Instance not found",
          duration: Date.now() - startTime,
        };
      }

      // Use test file or create simple test
      let file: File;
      if (testFile) {
        file = testFile;
      } else {
        // Create simple text file for testing
        const testContent =
          "OCR Test Document\nThis is a test for OCR processing.\nDate: " +
          new Date().toLocaleDateString();
        const blob = new Blob([testContent], { type: "text/plain" });
        file = new File([blob], "ocr-test.txt", { type: "text/plain" });
      }

      // Test the instance
      const result = await this.processWithInstance(instance, file, false); // No AI for test

      return {
        success: true,
        result: {
          ...result,
          instanceName: instance.instance_name,
          fallbackUsed: false,
          metadata: {
            fileSize: file.size,
            fileName: file.name,
            timestamp: new Date().toISOString(),
            successRate:
              instance.total_requests > 0
                ? (instance.successful_requests / instance.total_requests) * 100
                : 0,
          },
        },
        duration: Date.now() - startTime,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        duration: Date.now() - startTime,
      };
    }
  }

  /**
   * Get OCR processing statistics
   */
  static async getProcessingStats(): Promise<{
    totalInstances: number;
    activeInstances: number;
    totalProcessed: number;
    successRate: number;
    averageProcessingTime: number;
    topPerformers: Array<{
      instanceName: string;
      providerName: string;
      successRate: number;
      totalRequests: number;
    }>;
  }> {
    const instances = await DynamicOCRConfigService.getUserInstanceConfigs();

    const totalInstances = instances.length;
    const activeInstances = instances.filter((i) => i.enabled).length;
    const totalProcessed = instances.reduce(
      (sum, i) => sum + (i.total_requests || 0),
      0,
    );
    const totalSuccessful = instances.reduce(
      (sum, i) => sum + (i.successful_requests || 0),
      0,
    );

    const successRate =
      totalProcessed > 0 ? (totalSuccessful / totalProcessed) * 100 : 0;

    // Calculate average processing time (weighted by requests)
    let totalTime = 0;
    let totalWeight = 0;

    for (const instance of instances) {
      if (instance.avg_processing_time_ms && instance.total_requests) {
        totalTime += instance.avg_processing_time_ms * instance.total_requests;
        totalWeight += instance.total_requests;
      }
    }

    const averageProcessingTime = totalWeight > 0 ? totalTime / totalWeight : 0;

    // Top performers
    const topPerformers = instances
      .filter((i) => i.total_requests > 0)
      .map((i) => ({
        instanceName: i.instance_name,
        providerName: i.provider_config.display_name,
        successRate: (i.successful_requests / i.total_requests) * 100,
        totalRequests: i.total_requests,
      }))
      .sort((a, b) => b.successRate - a.successRate)
      .slice(0, 5);

    return {
      totalInstances,
      activeInstances,
      totalProcessed,
      successRate: Math.round(successRate * 100) / 100,
      averageProcessingTime: Math.round(averageProcessingTime),
      topPerformers,
    };
  }
}
