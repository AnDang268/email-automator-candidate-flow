/**
 * 🤖 AI Trigger Decision Service
 * 
 * Implements config-driven AI trigger logic using ai_mapping_config table
 * Replaces hardcoded if (aiMode && isAIAvailable) with intelligent decision making
 */

import { aiMappingConfigService } from '@/services/aiMappingConfigService';
import { OCRConfigCompatibilityService } from '@/services/ocrConfigCompatibilityService';
import type { AIMappingConfig } from '@/types/aiMappingConfig';

interface AITriggerContext {
  rawText: string;
  ocrConfidence?: number;
  userManualMode: boolean; // User's AI toggle switch
  fileName?: string;
  fileSize?: number;
}

interface AITriggerResult {
  shouldUseAI: boolean;
  reason: string;
  config?: AIMappingConfig;
  warnings?: string[];
}

export class AITriggerDecisionService {
  
  /**
   * Main decision function - determines if AI should be used based on config + context
   */
  static async shouldUseAI(context: AITriggerContext): Promise<AITriggerResult> {
    try {
      // Step 1: Get active AI mapping configuration
      const configResult = await aiMappingConfigService.getActiveConfig();
      
      if (!configResult.success || !configResult.data) {
        return {
          shouldUseAI: false,
          reason: '❌ No active AI mapping configuration found',
          warnings: ['AI mapping config not found - falling back to regex extraction']
        };
      }
      
      const config = configResult.data;
      const warnings: string[] = [];
      
      // Step 2: Check if AI mapping is globally enabled
      if (!config.enabled) {
        return {
          shouldUseAI: false,
          reason: '❌ AI mapping disabled in configuration',
          config,
          warnings: ['AI mapping is disabled in ai_mapping_config.enabled']
        };
      }
      
      // Step 3: Check auto_trigger vs manual mode
      if (!config.auto_trigger && !context.userManualMode) {
        return {
          shouldUseAI: false,
          reason: '❌ Auto-trigger disabled and user not in manual AI mode',
          config,
          warnings: ['Auto-trigger is off and user toggle is off']
        };
      }
      
      // Step 4: Check trigger conditions
      const conditionChecks = await this.checkTriggerConditions(config, context);
      
      if (!conditionChecks.passed) {
        return {
          shouldUseAI: false,
          reason: `❌ Trigger conditions not met: ${conditionChecks.failureReason}`,
          config,
          warnings: conditionChecks.warnings
        };
      }
      
      // Step 5: Final validation - check AI provider availability
      const { AIConfigService } = await import('@/services/aiConfigService');
      const activeProvider = await AIConfigService.getActiveProvider();
      
      if (!activeProvider?.enabled || !activeProvider.apiKey) {
        return {
          shouldUseAI: false,
          reason: '❌ AI provider not available or not configured',
          config,
          warnings: ['AI provider not configured - check system admin settings']
        };
      }
      
      // ✅ All checks passed - use AI
      return {
        shouldUseAI: true,
        reason: '✅ All trigger conditions met - using AI extraction',
        config,
        warnings: warnings.length > 0 ? warnings : undefined
      };
      
    } catch (error) {
      console.error('❌ AI trigger decision failed:', error);
      return {
        shouldUseAI: false,
        reason: `❌ Decision error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        warnings: ['AI trigger decision failed - falling back to regex extraction']
      };
    }
  }
  
  /**
   * Check all trigger conditions from ai_mapping_config
   */
  private static async checkTriggerConditions(
    config: AIMappingConfig, 
    context: AITriggerContext
  ): Promise<{ passed: boolean; failureReason?: string; warnings: string[] }> {
    
    const warnings: string[] = [];
    const { rawText, ocrConfidence, fileSize } = context;
    
    // Check 1: OCR Confidence minimum
    if (config.min_ocr_confidence && ocrConfidence !== undefined) {
      if (ocrConfidence < config.min_ocr_confidence) {
        return {
          passed: false,
          failureReason: `OCR confidence ${ocrConfidence.toFixed(2)} < minimum ${config.min_ocr_confidence}`,
          warnings
        };
      }
    }
    
    // Check 2: Text length limits
    const textLength = rawText.length;
    
    if (textLength < 50) { // Minimum reasonable text length
      return {
        passed: false,
        failureReason: `Text too short: ${textLength} < 50 chars`,
        warnings
      };
    }
    
    if (config.max_text_length && textLength > config.max_text_length) {
      return {
        passed: false,
        failureReason: `Text too long: ${textLength} > ${config.max_text_length} chars (cost control)`,
        warnings: ['Text length exceeds limit - use AI for shorter documents or increase limit']
      };
    }
    
    // Check 3: Simple CV detection (using available config)
    if (config.confidence_threshold > 0.8) { // High confidence threshold suggests simple extraction preference
      const isSimpleCV = await this.detectSimpleCV(rawText);
      if (isSimpleCV) {
        return {
          passed: false,
          failureReason: 'CV detected as simple - regex extraction sufficient',
          warnings: ['Simple CV detected - AI extraction not needed for basic format']
        };
      }
    }
    
    // Check 4: File size limits (basic check)
    if (fileSize && fileSize > 5 * 1024 * 1024) { // 5MB limit
      warnings.push(`Large file size ${Math.round(fileSize/1024)}KB - may increase processing time`);
    }
    
    // Check 5: Timeout considerations
    if (config.timeout_seconds < 30) {
      warnings.push('Short timeout may cause AI extraction failures for complex CVs');
    }
    
    return { passed: true, warnings };
  }
  
  /**
   * Simple CV detection heuristics
   */
  private static async detectSimpleCV(rawText: string): Promise<boolean> {
    // Simple heuristics for CV complexity
    const lines = rawText.split('\n').filter(line => line.trim().length > 0);
    const words = rawText.split(/\s+/).length;
    
    // Very short CV
    if (lines.length < 10 || words < 50) {
      return true;
    }
    
    // Check for structured sections (experience, education, skills)
    const structuredSections = [
      /kinh nghiệm|experience|work/i,
      /học vấn|education|study/i, 
      /kỹ năng|skills|technical/i,
      /dự án|projects?/i
    ];
    
    const foundSections = structuredSections.filter(pattern => pattern.test(rawText)).length;
    
    // Simple CV if less than 2 structured sections
    return foundSections < 2;
  }
  
  /**
   * Get trigger decision summary for logging
   */
  static async getTriggerSummary(context: AITriggerContext): Promise<string> {
    const result = await this.shouldUseAI(context);

    let summary = `🤖 AI Trigger Decision: ${result.shouldUseAI ? '✅ USE AI' : '❌ USE REGEX'}\n`;
    summary += `📋 Reason: ${result.reason}\n`;

    if (result.config) {
      summary += `⚙️ Config: ${result.config.name} (${result.config.enabled ? 'enabled' : 'disabled'})\n`;
      summary += `🎯 Auto-trigger: ${result.config.auto_trigger ? 'ON' : 'OFF'}\n`;
    }

    if (result.warnings?.length) {
      summary += `⚠️ Warnings: ${result.warnings.join(', ')}\n`;
    }

    return summary;
  }

  /**
   * ✅ UI HELPER: Get import config status for display
   * Replacement for ImportConfigChecker.getImportConfigStatus()
   */
  static async getImportConfigStatus(): Promise<{
    ai: {
      enabled: boolean;
      provider: string | null;
      prompts_ready: boolean;
      prompts_count: number;
    };
    ocr: {
      enabled: boolean;
      provider: string | null;
    };
    mapping: {
      enabled: boolean;
      auto_trigger: boolean;
    };
  }> {
    try {
      // Get AI provider info
      const { AIConfigService } = await import('@/services/aiConfigService');
      const activeProvider = await AIConfigService.getActiveProvider();

      // Get prompts info
      const { AIPromptService } = await import('@/services/aiPromptService');
      const activePrompts = await AIPromptService.getActivePrompts();

      // Get mapping config
      const configResult = await aiMappingConfigService.getActiveConfig();
      const mappingConfig = configResult.data;

      // Get OCR config status
      const ocrProviders = await OCRConfigCompatibilityService.getProviders();
      const activeOCRProviders = ocrProviders.filter(p => p.enabled).sort((a, b) => a.priority - b.priority);
      const activeOCRProvider = activeOCRProviders.length > 0 ? activeOCRProviders[0] : null;

      return {
        ai: {
          enabled: !!activeProvider?.enabled && !!activeProvider.apiKey,
          provider: activeProvider?.provider || null,
          prompts_ready: activePrompts.length > 0,
          prompts_count: activePrompts.length
        },
        ocr: {
          enabled: !!activeOCRProvider,
          provider: activeOCRProvider ? activeOCRProvider.display_name : null
        },
        mapping: {
          enabled: !!mappingConfig?.enabled,
          auto_trigger: !!mappingConfig?.auto_trigger
        }
      };
    } catch (error) {
      console.error('❌ Failed to get import config status:', error);
      return {
        ai: { enabled: false, provider: null, prompts_ready: false, prompts_count: 0 },
        ocr: { enabled: false, provider: null },
        mapping: { enabled: false, auto_trigger: false }
      };
    }
  }

  /**
   * ✅ UI HELPER: Get human-readable status message
   * Replacement for ImportConfigChecker.getStatusMessage()
   */
  static async getStatusMessage(): Promise<string> {
    const status = await this.getImportConfigStatus();

    if (!status.ai.enabled) {
      return '❌ AI provider chưa được cấu hình hoặc chưa có API key';
    }

    if (!status.ai.prompts_ready) {
      return `⚠️ AI provider (${status.ai.provider}) đã sẵn sàng nhưng chưa có prompts`;
    }

    if (!status.mapping.enabled) {
      return `⚠️ AI sẵn sàng (${status.ai.provider}, ${status.ai.prompts_count} prompts) nhưng AI Mapping đã tắt`;
    }

    if (!status.mapping.auto_trigger) {
      return `✅ AI sẵn sàng (${status.ai.provider}, ${status.ai.prompts_count} prompts) - Chế độ Manual`;
    }

    return `✅ AI hoàn toàn sẵn sàng (${status.ai.provider}, ${status.ai.prompts_count} prompts, Auto mode)`;
  }
}

export default AITriggerDecisionService;