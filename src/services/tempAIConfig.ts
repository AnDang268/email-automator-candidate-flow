/**
 * Temporary AI Config Fix
 * Sử dụng hardcoded config từ data database của bạn
 */

export class TempAIConfig {
  // Data từ app_config bạn gửi
  private static configs: Record<string, string> = {
    'ai.active_provider': 'gemini-2.5-flash',
    'ai.gemini.enabled': 'true', 
    'ai.gemini.api_key': 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg',
    'ai.gemini.model': 'gemini-2.5-flash',
    'ai.gemini.endpoint': 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    'ai.gemini.temperature': '0.1',
    'ai.gemini.max_tokens': '8192'
  };

  static getConfig(key: string): string | null {
    return this.configs[key] || null;
  }

  static getGeminiProvider() {
    return {
      id: 'gemini-2.5-flash',
      name: 'Google Gemini 2.5 Flash',
      model: 'gemini-2.5-flash',
      provider: 'google',
      apiKey: this.configs['ai.gemini.api_key'],
      enabled: this.configs['ai.gemini.enabled'] === 'true',
      endpoint: this.configs['ai.gemini.endpoint'],
      maxTokens: parseInt(this.configs['ai.gemini.max_tokens']),
      temperature: parseFloat(this.configs['ai.gemini.temperature'])
    };
  }
}

export const tempAIConfig = TempAIConfig;