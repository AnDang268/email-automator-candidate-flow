/**
 * 🎯 Unified Import Config Checker
 *
 * ✅ PHÂN TÍCH TOÀN BỘ CONFIG SYSTEM - IMPLEMENTATION
 * 
 * 📊 TABLES THỰC TẾ TRONG DATABASE:
 * ┌─────────────────────────┬──────────────────────────────────────┬─────────────────┐
 * │ Table                   │ Purpose                              │ Status          │
 * ├─────────────────────────┼──────────────────────────────────────┼─────────────────┤
 * │ app_config              │ Key-value store cho TẤT CẢ configs   │ ✅ Đang dùng    │
 * │ ai_extraction_prompts   │ 8 detailed prompts cho AI extraction │ ✅ Đang dùng    │  
 * │ ai_mapping_config       │ Full workflow config (20 fields)     │ ❌ Chưa dùng    │
 * │ ocr_config (table riêng)│ ❌ KHÔNG TỒN TẠI                     │ N/A             │
 * └─────────────────────────┴──────────────────────────────────────┴─────────────────┘
 *
 * 🔑 CONFIG KEYS TRONG app_config table:
 * 
 * 1. AI Provider Config:
 *    - 'ai.active_provider' = 'gemini'
 *    - 'ai_providers_list' = [{ id, name, provider, model, apiKey, enabled }, ...]
 *    - 'ai.providers.gemini.enabled' = 'true'
 *    - 'ai.providers.gemini.api_key' = '...'
 *
 * 2. Legacy AI Config (AIConfigService):
 *    - 'ai.legacy.enabled' = 'true'
 *    - 'ai.legacy.apikey' = '...'
 *    - 'ai.legacy.model' = 'gemini-1.5-flash-latest'
 *
 * 3. OCR Providers Config:
 *    - 'ocr_providers_list' = { providers: [{ id: "tesseract", enabled: true }, ...] }
 *
 * 4. AI Mapping Config (Riêng table):
 *    - Table: ai_mapping_config WHERE enabled = true
 *    - Columns: trigger_conditions, max_text_length, min_ocr_confidence, auto_trigger
 *
 * Config Sources:
 * 1. app_config table (AI providers, OCR providers, legacy configs)
 * 2. ai_mapping_config table (workflow config, trigger conditions)  
 * 3. ai_extraction_prompts table (8 detailed prompts)
 */

import { supabase } from '@/integrations/supabase/client';
import { AIConfigService } from './aiConfigService';
import { AIPromptService } from './aiPromptService';

export interface ImportConfigStatus {
  ai: {
    enabled: boolean;
    provider: string | null;
    prompts_count: number;
    prompts_ready: boolean;
    has_api_key: boolean;
  };
  ocr: {
    enabled: boolean;
    provider: string | null;
    config: any;
  };
  mapping: {
    configured: boolean;
    enabled: boolean;
    auto_trigger: boolean;
    min_text_length: number;
    max_text_length: number;
    min_ocr_confidence: number;
    config: any;
  };
}

export interface ShouldUseAIResult {
  shouldUse: boolean;
  reason: string;
  config?: any;
  fallback_strategy?: string;
}

/**
 * ✅ UNIFIED IMPORT CONFIG CHECKER
 * 
 * Kiểm tra TẤT CẢ configs cần thiết cho CV import:
 * 1. AI Provider (app_config.ai_providers_list + ai.active_provider)
 * 2. AI Extraction Prompts (ai_extraction_prompts table)
 * 3. AI Mapping Config (ai_mapping_config table - optional advanced config)
 * 4. OCR Providers (app_config.ocr_providers_list)
 * 5. Trigger conditions (text length, OCR confidence, auto-trigger settings)
 */
export class ImportConfigChecker {

  /**
   * ⭐ MAIN METHOD: Check if AI extraction should be used
   * 
   * ✅ GIẢI PHÁP CHO VẤN ĐỀ:
   * - ❌ ImportCandidatesDialog.tsx line 242: Hardcoded logic thay vì config-driven
   * - ❌ Không check ai_mapping_config.enabled  
   * - ❌ Không check ocr_providers_list enabled
   * - ❌ Không check trigger conditions
   * 
   * ✅ UNIFIED DECISION TREE:
   * Step 1: Check AI Provider enabled (app_config.ai_providers_list)
   * Step 2: Check AI Extraction Prompts exist (ai_extraction_prompts table)
   * Step 3: Check AI Mapping Config trigger conditions (ai_mapping_config table - optional)
   * Step 4: Check text quality & length constraints
   * Step 5: Check OCR confidence thresholds
   */
  static async shouldUseAI(
    rawText: string,
    options?: {
      ocrConfidence?: number;
      fileName?: string;
      forceCheck?: boolean; // Bypass cache for testing
    }
  ): Promise<ShouldUseAIResult> {
    
    console.log('🎯 UNIFIED CONFIG CHECK - Starting comprehensive AI decision...');
    console.log(`📄 Text length: ${rawText.length} chars`);
    console.log(`🔍 OCR confidence: ${options?.ocrConfidence || 'N/A'}%`);

    // STEP 1: Check AI Provider System (app_config.ai_providers_list + ai.active_provider)
    console.log('🔍 Step 1: Checking AI Provider System...');
    const aiProviderCheck = await this.checkAIProviderSystem();
    if (!aiProviderCheck.enabled) {
      return {
        shouldUse: false,
        reason: aiProviderCheck.reason,
        fallback_strategy: 'use_regex'
      };
    }
    console.log(`✅ AI Provider: ${aiProviderCheck.provider} (enabled with API key)`);

    // STEP 2: Check AI Extraction Prompts (ai_extraction_prompts table)
    console.log('🔍 Step 2: Checking AI Extraction Prompts...');
    const promptsCheck = await this.checkAIExtractionPrompts();
    if (!promptsCheck.ready) {
      return {
        shouldUse: false,
        reason: promptsCheck.reason,
        fallback_strategy: 'use_regex'
      };
    }
    console.log(`✅ AI Prompts: ${promptsCheck.count} active prompts found`);

    // STEP 3: Check AI Mapping Config (ai_mapping_config table - advanced workflow config)
    console.log('🔍 Step 3: Checking AI Mapping Config (advanced workflow)...');
    const mappingConfig = await this.getActiveMappingConfig();
    
    if (mappingConfig) {
      console.log(`✅ AI Mapping Config found: "${mappingConfig.config_name}"`);
      
      // Check trigger conditions from mapping config
      const triggerCheck = await this.checkTriggerConditions(rawText, mappingConfig, options);
      if (!triggerCheck.shouldTrigger) {
        return {
          shouldUse: false,
          reason: triggerCheck.reason,
          config: mappingConfig,
          fallback_strategy: mappingConfig.fallback_strategy?.on_conditions_failed || 'use_regex'
        };
      }
      console.log('✅ All trigger conditions passed');
    } else {
      console.log('ℹ️ No AI Mapping Config found - using default trigger conditions');
      
      // Use default trigger conditions (backward compatible)
      const defaultTriggerCheck = await this.checkDefaultTriggerConditions(rawText, options);
      if (!defaultTriggerCheck.shouldTrigger) {
        return {
          shouldUse: false,
          reason: defaultTriggerCheck.reason,
          fallback_strategy: 'use_regex'
        };
      }
    }

    // STEP 4: Final validation - Check if text contains CV-like content
    console.log('🔍 Step 4: Validating CV-like content...');
    const contentCheck = this.validateCVContent(rawText);
    if (!contentCheck.isValid) {
      return {
        shouldUse: false,
        reason: contentCheck.reason,
        config: mappingConfig,
        fallback_strategy: 'use_regex'
      };
    }

    // ✅ ALL CHECKS PASSED
    console.log('🎉 ALL CHECKS PASSED - AI extraction enabled');
    return {
      shouldUse: true,
      reason: 'All unified config checks passed - AI extraction enabled',
      config: mappingConfig,
      fallback_strategy: mappingConfig?.fallback_strategy?.on_ai_failure || 'use_regex'
    };
  }

  /**
   * Check AI Provider System (app_config.ai_providers_list + ai.active_provider)
   */
  private static async checkAIProviderSystem(): Promise<{
    enabled: boolean;
    provider?: string;
    reason: string;
  }> {
    try {
      // Check if AI provider is available with auto-migration
      let activeProvider = await AIConfigService.getActiveProvider();
      
      // If no active provider, try auto-migration from legacy configs
      if (!activeProvider) {
        try {
          const { LegacyConfigConsolidation } = await import('@/utils/legacyConfigConsolidation');
          const migrationResult = await LegacyConfigConsolidation.autoConsolidateIfNeeded();
          
          if (migrationResult) {
            activeProvider = await AIConfigService.getActiveProvider();
          }
        } catch (migrationError) {
          console.warn('⚠️ Legacy config migration failed:', migrationError);
        }
      }
      
      // Final check
      if (!activeProvider) {
        return {
          enabled: false,
          reason: 'No AI provider configured in app_config (ai_providers_list)'
        };
      }

      if (!activeProvider.enabled) {
        return {
          enabled: false,
          provider: activeProvider.name,
          reason: `AI provider "${activeProvider.name}" is disabled in app_config`
        };
      }

      if (!activeProvider.apiKey) {
        return {
          enabled: false,
          provider: activeProvider.name,
          reason: `AI provider "${activeProvider.name}" has no API key configured`
        };
      }

      return {
        enabled: true,
        provider: activeProvider.name,
        reason: `AI provider "${activeProvider.name}" is enabled with API key`
      };
    } catch (error) {
      console.error('❌ Error checking AI provider system:', error);
      return {
        enabled: false,
        reason: `Error checking AI providers: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Check AI Extraction Prompts (ai_extraction_prompts table)
   */
  private static async checkAIExtractionPrompts(): Promise<{
    ready: boolean;
    count: number;
    reason: string;
  }> {
    try {
      const prompts = await AIPromptService.getActivePrompts();
      
      if (prompts.length === 0) {
        return {
          ready: false,
          count: 0,
          reason: 'No active AI extraction prompts found in ai_extraction_prompts table'
        };
      }

      // Optimal: Should have at least 8 prompts for comprehensive extraction
      if (prompts.length < 4) {
        console.warn(`⚠️ Only ${prompts.length} prompts configured - may miss some fields`);
      }

      return {
        ready: true,
        count: prompts.length,
        reason: `${prompts.length} active AI extraction prompts ready`
      };
    } catch (error) {
      console.error('❌ Error checking AI extraction prompts:', error);
      return {
        ready: false,
        count: 0,
        reason: `Error checking prompts: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Check trigger conditions from AI Mapping Config
   */
  private static async checkTriggerConditions(
    rawText: string,
    mappingConfig: any,
    options?: { ocrConfidence?: number; fileName?: string }
  ): Promise<{
    shouldTrigger: boolean;
    reason: string;
  }> {
    
    // Check auto_trigger enabled
    const autoTrigger = mappingConfig.trigger_conditions?.auto_trigger ?? true;
    if (!autoTrigger) {
      return {
        shouldTrigger: false,
        reason: 'AI auto-trigger disabled in ai_mapping_config.trigger_conditions.auto_trigger'
      };
    }

    // Check text length constraints
    const maxLength = mappingConfig.max_text_length || 15000;
    const minLength = mappingConfig.trigger_conditions?.min_text_length || 100;

    if (rawText.length > maxLength) {
      return {
        shouldTrigger: false,
        reason: `Text too long (${rawText.length} chars > ${maxLength} max) - cost control from ai_mapping_config`
      };
    }

    if (rawText.length < minLength) {
      return {
        shouldTrigger: false,
        reason: `Text too short (${rawText.length} chars < ${minLength} min) - likely extraction error`
      };
    }

    // Check OCR confidence threshold
    if (options?.ocrConfidence !== undefined) {
      const minConfidence = mappingConfig.min_ocr_confidence || 70;
      if (options.ocrConfidence < minConfidence) {
        return {
          shouldTrigger: false,
          reason: `OCR confidence too low (${options.ocrConfidence}% < ${minConfidence}% required) - quality control`
        };
      }
    }

    // Check additional trigger conditions
    const triggerConditions = mappingConfig.trigger_conditions || {};
    
    // Skip if fields already exist (avoid duplicate processing)
    if (triggerConditions.skip_if_fields_exist && options?.fileName) {
      // This would require checking existing candidate data - skip for now
    }

    // Check if triggered on specific import types
    if (triggerConditions.trigger_on_import === false) {
      return {
        shouldTrigger: false,
        reason: 'AI trigger disabled for manual imports in mapping config'
      };
    }

    return {
      shouldTrigger: true,
      reason: 'All mapping config trigger conditions passed'
    };
  }

  /**
   * Check default trigger conditions (backward compatible)
   */
  private static async checkDefaultTriggerConditions(
    rawText: string,
    options?: { ocrConfidence?: number }
  ): Promise<{
    shouldTrigger: boolean;
    reason: string;
  }> {
    
    // Default constraints (conservative)
    const MAX_TEXT_LENGTH = 15000; // Cost control
    const MIN_TEXT_LENGTH = 100;   // Quality control  
    const MIN_OCR_CONFIDENCE = 70; // Accuracy control

    if (rawText.length > MAX_TEXT_LENGTH) {
      return {
        shouldTrigger: false,
        reason: `Text too long (${rawText.length} chars > ${MAX_TEXT_LENGTH} max) - default cost control`
      };
    }

    if (rawText.length < MIN_TEXT_LENGTH) {
      return {
        shouldTrigger: false,
        reason: `Text too short (${rawText.length} chars < ${MIN_TEXT_LENGTH} min) - likely extraction error`
      };
    }

    if (options?.ocrConfidence !== undefined && options.ocrConfidence < MIN_OCR_CONFIDENCE) {
      return {
        shouldTrigger: false,
        reason: `OCR confidence too low (${options.ocrConfidence}% < ${MIN_OCR_CONFIDENCE}% required) - default quality control`
      };
    }

    return {
      shouldTrigger: true,
      reason: 'Default trigger conditions passed'
    };
  }

  /**
   * Validate if text contains CV-like content (basic heuristics)
   */
  private static validateCVContent(rawText: string): {
    isValid: boolean;
    reason: string;
  } {
    
    // Quick content validation
    const lowerText = rawText.toLowerCase();
    
    // Must contain some typical CV keywords
    const cvKeywords = [
      'email', 'phone', 'experience', 'education', 'skill',
      'work', 'job', 'company', 'university', 'college',
      'tên', 'tuổi', 'kinh nghiệm', 'học vấn', 'kỹ năng',
      'công ty', 'trường', 'đại học'
    ];
    
    const keywordMatches = cvKeywords.filter(keyword => lowerText.includes(keyword));
    
    if (keywordMatches.length < 2) {
      return {
        isValid: false,
        reason: `Text doesn't appear to be a CV (only ${keywordMatches.length} CV keywords found)`
      };
    }

    // Should not be mostly numbers (likely table/form data)
    const digitRatio = (rawText.match(/\d/g) || []).length / rawText.length;
    if (digitRatio > 0.5) {
      return {
        isValid: false,
        reason: 'Text is mostly numbers - likely not a CV document'
      };
    }

    return {
      isValid: true,
      reason: `Valid CV content detected (${keywordMatches.length} CV keywords found)`
    };
  }

  /**
   * ⭐ Check if OCR should be used (app_config.ocr_providers_list)
   * 
   * ✅ KIỂM TRA OCR PROVIDERS:
   * - app_config.key = 'ocr_providers_list'
   * - Structure: { providers: [{ id, provider_name, enabled, config }, ...] }
   * - Fallback: Always use Tesseract (client-side, free)
   */
  static async shouldUseOCR(): Promise<{
    shouldUse: boolean;
    provider: string | null;
    config: any;
    reason: string;
  }> {
    try {
      console.log('🔍 Checking OCR providers in app_config.ocr_providers_list...');
      
      const { data, error } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'ocr_providers_list')
        .maybeSingle();

      if (error || !data?.value) {
        console.log('ℹ️ No OCR providers config found - using default Tesseract');
        return {
          shouldUse: true, // Default to Tesseract (client-side, free)
          provider: 'tesseract',
          config: { language: 'vie', scale: 4.0, confidenceThreshold: 70 },
          reason: 'No OCR config found - defaulting to Tesseract.js (client-side, free)'
        };
      }

      const ocrConfig = typeof data.value === 'string'
        ? JSON.parse(data.value)
        : data.value;

      if (!ocrConfig.providers || !Array.isArray(ocrConfig.providers)) {
        console.warn('⚠️ Invalid OCR config structure - defaulting to Tesseract');
        return {
          shouldUse: true,
          provider: 'tesseract',
          config: null,
          reason: 'Invalid OCR config structure - defaulting to Tesseract'
        };
      }

      // Find enabled provider (priority order)
      const enabledProviders = ocrConfig.providers
        .filter((p: any) => p.enabled)
        .sort((a: any, b: any) => (a.priority || 99) - (b.priority || 99));

      if (enabledProviders.length === 0) {
        console.log('⚠️ No OCR provider enabled - defaulting to Tesseract');
        return {
          shouldUse: true,
          provider: 'tesseract',
          config: null,
          reason: 'No OCR provider enabled in config - defaulting to Tesseract'
        };
      }

      const selectedProvider = enabledProviders[0];
      console.log(`✅ OCR enabled: ${selectedProvider.display_name} (${selectedProvider.provider_name})`);
      
      return {
        shouldUse: true,
        provider: selectedProvider.provider_name,
        config: selectedProvider,
        reason: `OCR enabled: ${selectedProvider.display_name} (priority ${selectedProvider.priority || 'default'})`
      };
    } catch (error) {
      console.error('Failed to check OCR config:', error);
      return {
        shouldUse: true, // Always fallback to Tesseract
        provider: 'tesseract',
        config: null,
        reason: `Error checking OCR config: ${error instanceof Error ? error.message : 'Unknown error'} - using Tesseract fallback`
      };
    }
  }

  /**
   * ⭐ Get active AI Mapping Config from database (ai_mapping_config table)
   * 
   * ✅ ADVANCED WORKFLOW CONFIG:
   * - Table: ai_mapping_config WHERE enabled = true
   * - Contains: field_mappings, trigger_conditions, validation_rules, fallback_strategy
   * - 20 field mappings (6 from candidates + 14 from candidate_profiles)
   * - Optional: If không có thì dùng default trigger conditions
   */
  static async getActiveMappingConfig(): Promise<any | null> {
    try {
      console.log('🔍 Checking ai_mapping_config table for active workflow config...');
      
      const { data, error } = await supabase
        .from('ai_mapping_config')
        .select('*')
        .eq('enabled', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.warn('⚠️ Error fetching AI mapping config (this is optional):', error);
        return null;
      }

      if (!data) {
        console.log('ℹ️ No active AI mapping config found (this is OK - will use defaults)');
        return null;
      }

      console.log(`✅ Active AI Mapping Config found: "${data.config_name}"`);
      console.log(`📊 Config details:`, {
        auto_trigger: data.trigger_conditions?.auto_trigger,
        max_text_length: data.max_text_length,
        min_ocr_confidence: data.min_ocr_confidence,
        field_mappings: data.field_mappings ? 'configured' : 'none'
      });
      
      return data;
    } catch (error) {
      console.error('❌ Failed to get AI mapping config (will use defaults):', error);
      return null;
    }
  }



  /**
   * ⭐ Get complete import config status for UI display
   * 
   * ✅ TOÀN BỘ CONFIG STATUS:
   * Returns detailed status of all 4 config systems:
   * 1. AI Providers (app_config.ai_providers_list + ai.active_provider)
   * 2. AI Extraction Prompts (ai_extraction_prompts table)  
   * 3. AI Mapping Config (ai_mapping_config table - optional)
   * 4. OCR Providers (app_config.ocr_providers_list)
   */
  static async getImportConfigStatus(): Promise<ImportConfigStatus> {
    console.log('📊 Getting UNIFIED import config status from all systems...');

    const [aiProviderCheck, promptsCheck, ocrCheck, mappingConfig, activeProvider] = await Promise.all([
      this.checkAIProviderSystem(),
      this.checkAIExtractionPrompts(), 
      this.shouldUseOCR(),
      this.getActiveMappingConfig(),
      AIConfigService.getActiveProvider()
    ]);

    const status: ImportConfigStatus = {
      ai: {
        enabled: aiProviderCheck.enabled,
        provider: aiProviderCheck.provider || null,
        prompts_count: promptsCheck.count,
        prompts_ready: promptsCheck.ready,
        has_api_key: !!(activeProvider?.apiKey)
      },
      ocr: {
        enabled: ocrCheck.shouldUse,
        provider: ocrCheck.provider,
        config: ocrCheck.config
      },
      mapping: {
        configured: !!mappingConfig,
        enabled: mappingConfig?.enabled || false,
        auto_trigger: mappingConfig?.trigger_conditions?.auto_trigger ?? true,
        min_text_length: mappingConfig?.trigger_conditions?.min_text_length || 100,
        max_text_length: mappingConfig?.max_text_length || 15000,
        min_ocr_confidence: mappingConfig?.min_ocr_confidence || 70,
        config: mappingConfig
      }
    };

    console.log('📊 UNIFIED Import Config Status:', {
      ai_system: `${status.ai.enabled ? '✅' : '❌'} ${status.ai.provider || 'None'}`,
      ai_prompts: `${status.ai.prompts_ready ? '✅' : '❌'} ${status.ai.prompts_count} prompts`,
      ocr_system: `${status.ocr.enabled ? '✅' : '❌'} ${status.ocr.provider || 'None'}`,
      mapping_config: `${status.mapping.configured ? '✅ Advanced' : 'ℹ️ Default'} (auto: ${status.mapping.auto_trigger})`
    });

    return status;
  }

  /**
   * ⭐ Get user-friendly status message for UI
   * 
   * ✅ UNIFIED STATUS MESSAGE:
   * Shows overall system readiness for AI extraction
   */
  static async getStatusMessage(): Promise<string> {
    const status = await this.getImportConfigStatus();

    // Priority 1: AI Provider system
    if (!status.ai.enabled) {
      return `⚠️ AI disabled (${status.ai.provider || 'no provider'}) - using regex extraction only`;
    }

    // Priority 2: AI Prompts  
    if (!status.ai.prompts_ready) {
      return `⚠️ No AI prompts configured (${status.ai.prompts_count}/8) - using regex extraction`;
    }

    // Priority 3: Mapping config auto-trigger
    if (status.mapping.configured && !status.mapping.auto_trigger) {
      return `⚠️ AI auto-trigger disabled in mapping config - using regex extraction`;
    }

    // Priority 4: OCR system status
    const ocrStatus = status.ocr.enabled ? `${status.ocr.provider}` : 'disabled';

    // All systems ready
    return `✅ AI Ready - ${status.ai.provider} + ${status.ai.prompts_count} prompts + ${ocrStatus} OCR${status.mapping.configured ? ' + advanced mapping' : ''}`;
  }

  /**
   * ⭐ Validate that import system is properly configured
   * 
   * ✅ COMPREHENSIVE SYSTEM VALIDATION:
   * Checks all 4 config systems and returns detailed warnings/errors
   */
  static async validateImportSystem(): Promise<{
    isValid: boolean;
    warnings: string[];
    errors: string[];
    recommendations: string[];
  }> {
    const warnings: string[] = [];
    const errors: string[] = [];
    const recommendations: string[] = [];

    console.log('🔍 Validating UNIFIED import system configuration...');
    const status = await this.getImportConfigStatus();

    // 1. AI Provider System Validation
    if (!status.ai.enabled) {
      warnings.push('🤖 AI Provider is disabled - only regex extraction available');
      recommendations.push('Configure AI provider in System Admin → AI/ML tab for better extraction accuracy');
    } else if (!status.ai.has_api_key) {
      errors.push('🔑 AI Provider enabled but no API key configured');
      recommendations.push('Add API key for your selected AI provider to enable extraction');
    }

    // 2. AI Prompts Validation
    if (status.ai.enabled && status.ai.prompts_count === 0) {
      errors.push('📝 AI enabled but no extraction prompts found in ai_extraction_prompts table');
      recommendations.push('Run database migration to populate default AI prompts');
    } else if (status.ai.enabled && status.ai.prompts_count < 8) {
      warnings.push(`📝 Only ${status.ai.prompts_count}/8 prompts configured - some fields may not be extracted`);
      recommendations.push('Configure remaining AI extraction prompts for comprehensive field extraction');
    }

    // 3. OCR System Validation
    if (!status.ocr.enabled) {
      warnings.push('👁️ No OCR provider enabled - image-based PDFs may fail');
      recommendations.push('Enable at least Tesseract.js (free) for OCR processing');
    } else if (status.ocr.provider === 'tesseract') {
      recommendations.push('Consider upgrading to OCR.space API (25k/month free) for better Vietnamese OCR accuracy');
    }

    // 4. AI Mapping Config Validation  
    if (!status.mapping.configured) {
      warnings.push('⚙️ No AI Mapping Config found - using default trigger conditions');
      recommendations.push('Configure AI Mapping Config for advanced workflow control (cost optimization, quality thresholds)');
    } else if (status.mapping.configured && !status.mapping.auto_trigger) {
      warnings.push('🚫 AI auto-trigger disabled in mapping config - manual approval required');
    }

    // 5. Integration Validation
    if (status.ai.enabled && status.ai.prompts_ready && !status.ocr.enabled) {
      warnings.push('🔗 AI ready but OCR disabled - text-only PDFs will work, image PDFs will fail');
    }

    // Overall system health
    const systemHealth = errors.length === 0 ? 
      (warnings.length === 0 ? '✅ Excellent' : '⚠️ Good with warnings') : 
      '❌ Needs attention';

    console.log(`📊 System validation complete: ${systemHealth}`);
    console.log(`📈 Summary: ${errors.length} errors, ${warnings.length} warnings, ${recommendations.length} recommendations`);

    return {
      isValid: errors.length === 0,
      warnings,
      errors,
      recommendations
    };
  }
}

// Export for easy importing
export default ImportConfigChecker;
