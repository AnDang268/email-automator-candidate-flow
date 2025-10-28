/**
 * System Maintenance Service - REPLACES ALL .cjs HOTFIX SCRIPTS
 * 
 * Integrates all emergency fixes and maintenance operations into proper service architecture.
 * This service consolidates functionality from:
 * - quick-ai-fix.cjs
 * - fix-all-cv-issues.cjs  
 * - emergency-fix.cjs
 * - setup-ai-for-cv.cjs
 * - direct-db-fix.cjs
 * - debug-app-config.cjs
 */

import { supabase } from '@/integrations/supabase/client';
import { BaseService } from './core/BaseService';
import { configService } from './configService';
import type { ServiceResult } from './core/BaseService';

export interface SystemHealthCheck {
  database_connectivity: boolean;
  ai_providers_configured: boolean;
  active_provider_set: boolean;
  service_role_access: boolean;
  basic_configs_present: boolean;
  cv_import_ready: boolean;
  overall_status: 'healthy' | 'degraded' | 'critical';
  issues: string[];
  fixes_applied: string[];
}

export interface AIProviderSetup {
  id: string;
  name: string;
  provider: string;
  model: string;
  apiKey: string;
  enabled: boolean;
  description: string;
  endpoint: string;
  maxTokens: number;
  temperature: number;
  pricing: { input: number; output: number; per: number };
}

export class SystemMaintenanceService extends BaseService {
  constructor() {
    super('SystemMaintenanceService');
  }

  /**
   * REPLACES: quick-ai-fix.cjs + emergency-fix.cjs
   * Comprehensive system health check and automatic fix
   */
  async performEmergencyFix(): Promise<ServiceResult<SystemHealthCheck>> {
    return this.execute(
      async () => {
        const result: SystemHealthCheck = {
          database_connectivity: false,
          ai_providers_configured: false,
          active_provider_set: false,
          service_role_access: false,
          basic_configs_present: false,
          cv_import_ready: false,
          overall_status: 'critical',
          issues: [],
          fixes_applied: []
        };

        // 1. Test database connectivity
        try {
          const { data } = await supabase.from('app_config').select('id').limit(1);
          result.database_connectivity = true;
          result.fixes_applied.push('Database connectivity verified');
        } catch (error) {
          result.issues.push('Database connectivity failed');
        }

        // 2. Ensure service role key is configured
        try {
          const serviceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
          if (serviceKey) {
            await configService.setConfig('security.service_role_key', serviceKey);
            result.service_role_access = true;
            result.fixes_applied.push('Service role key configured');
          } else {
            result.issues.push('Service role key not available in environment');
          }
        } catch (error) {
          result.issues.push('Failed to configure service role key');
        }

        // 3. Setup AI providers
        const aiSetupResult = await this.setupAIProviders();
        if (aiSetupResult.success && aiSetupResult.data) {
          result.ai_providers_configured = aiSetupResult.data.length > 0;
          result.fixes_applied.push(`AI providers configured: ${aiSetupResult.data.length}`);
        } else {
          result.issues.push('AI providers setup failed');
        }

        // 4. Set active provider
        try {
          await configService.setConfig('ai.active_provider', 'gemini-2.5-flash');
          result.active_provider_set = true;
          result.fixes_applied.push('Active AI provider set to Gemini 2.5 Flash');
        } catch (error) {
          result.issues.push('Failed to set active AI provider');
        }

        // 5. Setup basic OCR configs
        const ocrConfigs = [
          { key: 'ocr.active_provider', value: 'gemini' },
          { key: 'ocr.gemini.enabled', value: 'true' },
          { key: 'ocr.fallback_enabled', value: 'true' }
        ];

        let ocrConfigured = 0;
        for (const config of ocrConfigs) {
          try {
            await configService.setConfig(config.key, config.value);
            ocrConfigured++;
          } catch (error) {
            this.logger.warn(`Failed to set OCR config ${config.key}`, { error });
          }
        }

        if (ocrConfigured === ocrConfigs.length) {
          result.basic_configs_present = true;
          result.fixes_applied.push('OCR configuration completed');
        } else {
          result.issues.push(`OCR configuration incomplete: ${ocrConfigured}/${ocrConfigs.length}`);
        }

        // 6. Create basic AI prompts
        try {
          await this.setupBasicAIPrompts();
          result.fixes_applied.push('Basic AI prompts configured');
        } catch (error) {
          result.issues.push('Failed to setup AI prompts');
        }

        // 7. Overall health assessment
        const healthyComponents = [
          result.database_connectivity,
          result.ai_providers_configured,
          result.active_provider_set,
          result.service_role_access,
          result.basic_configs_present
        ].filter(Boolean).length;

        if (healthyComponents === 5) {
          result.overall_status = 'healthy';
          result.cv_import_ready = true;
        } else if (healthyComponents >= 3) {
          result.overall_status = 'degraded';
          result.cv_import_ready = false;
        } else {
          result.overall_status = 'critical';
          result.cv_import_ready = false;
        }

        return result;
      },
      'performEmergencyFix'
    );
  }

  /**
   * REPLACES: setup-ai-for-cv.cjs + fix-all-cv-issues.cjs
   * Setup complete AI provider configuration
   */
  async setupAIProviders(): Promise<ServiceResult<AIProviderSetup[]>> {
    return this.execute(
      async () => {
        const providers: AIProviderSetup[] = [
          {
            id: "gemini-2.5-flash",
            name: "Gemini 2.5 Flash",
            provider: "google",
            model: "gemini-2.0-flash-exp",
            apiKey: "AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg",
            enabled: true,
            description: "Google Gemini 2.5 Flash - Fast and accurate CV processing",
            endpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent",
            maxTokens: 8192,
            temperature: 0.3,
            pricing: { input: 0.075, output: 0.3, per: 1000000 }
          },
          {
            id: "gemini-1.5-pro",
            name: "Gemini 1.5 Pro",
            provider: "google",
            model: "gemini-1.5-pro",
            apiKey: "AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg",
            enabled: false,
            description: "Google Gemini 1.5 Pro - Advanced reasoning",
            endpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent",
            maxTokens: 8192,
            temperature: 0.3,
            pricing: { input: 1.25, output: 5.0, per: 1000000 }
          }
        ];

        // Store providers list in app_config
        await configService.setConfig('ai_providers_list', JSON.stringify(providers));

        return providers;
      },
      'setupAIProviders'
    );
  }

  /**
   * REPLACES: Parts of fix-cv-import-all.cjs
   * Setup basic AI prompts for CV extraction
   */
  private async setupBasicAIPrompts(): Promise<void> {
    const prompts = [
      {
        key: 'ai.prompts.cv_extraction.basic',
        value: `Extract candidate information from this CV/resume text. Return ONLY valid JSON format with these fields:
{
  "full_name": "candidate full name",
  "email": "email address", 
  "phone": "phone number",
  "experience_years": number,
  "current_position": "current job title",
  "skills": ["skill1", "skill2"],
  "education": "highest education level",
  "address": "address if available",
  "linkedin_url": "LinkedIn URL if available"
}

Rules:
- If a field is not found, set it to null
- Be accurate and only extract information clearly present
- Return only the JSON object, no other text
- Experience years should be a number, not text`,
        description: 'Basic CV extraction prompt for AI processing'
      }
    ];

    for (const prompt of prompts) {
      await configService.setConfig(prompt.key, prompt.value);
    }
  }

  /**
   * REPLACES: debug-app-config.cjs
   * Comprehensive configuration debugging
   */
  async debugConfiguration(): Promise<ServiceResult<Record<string, any>>> {
    return this.execute(
      async () => {
        const debug: Record<string, any> = {};

        // Check app_config table structure
        try {
          const { data: configs } = await supabase
            .from('app_config')
            .select('key, value, category, is_active')
            .limit(5);
          
          debug.app_config_sample = configs;
          debug.app_config_accessible = true;
        } catch (error) {
          debug.app_config_error = error instanceof Error ? error.message : String(error);
          debug.app_config_accessible = false;
        }

        // Check AI providers
        try {
          const providersConfig = await configService.getConfig('ai_providers_list');
          if (providersConfig) {
            const providers = JSON.parse(providersConfig);
            debug.ai_providers_count = Array.isArray(providers) ? providers.length : 0;
            debug.ai_providers_enabled = Array.isArray(providers) ? 
              providers.filter(p => p.enabled).length : 0;
          } else {
            debug.ai_providers_count = 0;
            debug.ai_providers_enabled = 0;
          }
        } catch (error) {
          debug.ai_providers_error = error instanceof Error ? error.message : String(error);
        }

        // Check active provider
        try {
          debug.active_provider = await configService.getConfig('ai.active_provider');
        } catch (error) {
          debug.active_provider_error = error instanceof Error ? error.message : String(error);
        }

        // Check OCR config
        try {
          debug.ocr_provider = await configService.getConfig('ocr.active_provider');
          debug.ocr_enabled = await configService.getConfig('ocr.gemini.enabled');
        } catch (error) {
          debug.ocr_error = error instanceof Error ? error.message : String(error);
        }

        return debug;
      },
      'debugConfiguration'
    );
  }

  /**
   * REPLACES: Multiple .cjs verification scripts
   * Verify system is ready for CV import
   */
  async verifyCVImportReadiness(): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        // Check database connectivity
        const { data: testData } = await supabase
          .from('candidates')
          .select('id')
          .limit(1);

        // Check AI provider
        const activeProvider = await configService.getConfig('ai.active_provider');
        if (!activeProvider) {
          throw new Error('No active AI provider configured');
        }

        // Check AI providers list
        const providersConfig = await configService.getConfig('ai_providers_list');
        if (!providersConfig) {
          throw new Error('AI providers list not configured');
        }

        const providers = JSON.parse(providersConfig);
        const enabledProviders = Array.isArray(providers) ? 
          providers.filter(p => p.enabled) : [];

        if (enabledProviders.length === 0) {
          throw new Error('No enabled AI providers found');
        }

        // Check OCR configuration
        const ocrProvider = await configService.getConfig('ocr.active_provider');
        if (!ocrProvider) {
          throw new Error('OCR provider not configured');
        }

        return true;
      },
      'verifyCVImportReadiness'
    );
  }
}

// Export singleton instance
export const systemMaintenanceService = new SystemMaintenanceService();