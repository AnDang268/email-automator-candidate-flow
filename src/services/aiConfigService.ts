/**
 * AI Configuration Service
 * Manages AI provider settings from app_config table
 */

import { supabase } from '@/integrations/supabase/client';

export interface AIConfig {
  provider: 'google' | 'openai' | 'anthropic' | 'disabled';
  enabled: boolean;
  model: string;
}

export class AIConfigService {
  private static CONFIG_KEY = 'ai_import_config';

  static async getConfig(): Promise<AIConfig> {
    try {
      const { data } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', this.CONFIG_KEY)
        .single();

      if (!data) {
        return { provider: 'google', enabled: true, model: 'gemini-1.5-flash' };
      }

      return typeof data.value === 'string'
        ? JSON.parse(data.value)
        : data.value as AIConfig;
    } catch {
      return { provider: 'google', enabled: true, model: 'gemini-1.5-flash' };
    }
  }

  static async isEnabled(): Promise<boolean> {
    const config = await this.getConfig();
    return config.enabled && config.provider !== 'disabled';
  }

  static async getProvider() {
    const config = await this.getConfig();
    
    if (!config.enabled || config.provider === 'disabled') {
      return null;
    }

    if (config.provider === 'google') {
      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      const apiKey = import.meta.env.VITE_GOOGLE_AI_API_KEY;
      return new GoogleGenerativeAI(apiKey).getGenerativeModel({
        model: config.model
      });
    }

    return null;
  }
}
