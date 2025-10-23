/**
 * Test Gemini API Versions
 * Kiểm tra xem 1.5 hay 2.5 còn hoạt động
 */

interface GeminiTestResult {
  version: string;
  model: string;
  endpoint: string;
  success: boolean;
  response?: string;
  error?: string;
  status: number | string;
  responseTime?: number;
}

interface GeminiTestSummary {
  results: Record<string, GeminiTestResult>;
  recommendation: string;
  workingVersions: string[];
  preferredVersion: string | null;
}

export class GeminiVersionTester {
  static async testGeminiVersion(version: string, apiKey: string): Promise<GeminiTestResult> {
    const models = {
      '1.5': {
        model: 'gemini-1.5-flash-latest',
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent'
      },
      '2.5': {
        model: 'gemini-2.5-flash',
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'
      }
    };
    
    const config = models[version as keyof typeof models];
    if (!config) {
      throw new Error(`Unknown version: ${version}`);
    }
    
    const testPrompt = "Say 'Hello' in one word only.";
    
    try {
      console.log(`🧪 Testing Gemini ${version}...`);
      console.log(`📡 Endpoint: ${config.endpoint}`);
      
      const response = await fetch(`${config.endpoint}?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: testPrompt
            }]
          }]
        })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(`API Error: ${response.status} - ${JSON.stringify(data)}`);
      }
      
      const result = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response';
      
      return {
        version,
        model: config.model,
        endpoint: config.endpoint,
        success: true,
        response: result.trim(),
        status: response.status,
        responseTime: Date.now()
      };
      
    } catch (error) {
      return {
        version,
        model: config.model,
        endpoint: config.endpoint,
        success: false,
        error: error instanceof Error ? error.message : String(error),
        status: 'error'
      };
    }
  }
  
  static async testBothVersions(apiKey: string): Promise<GeminiTestSummary> {
    console.log('🔬 Testing both Gemini versions...');
    
    const results: Record<string, GeminiTestResult> = {};
    
    // Test 1.5
    try {
      results['1.5'] = await this.testGeminiVersion('1.5', apiKey);
    } catch (error) {
      results['1.5'] = { 
        version: '1.5', 
        model: 'gemini-1.5-flash-latest',
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent',
        success: false, 
        error: error instanceof Error ? error.message : String(error),
        status: 'error'
      };
    }
    
    // Test 2.5
    try {
      results['2.5'] = await this.testGeminiVersion('2.5', apiKey);
    } catch (error) {
      results['2.5'] = { 
        version: '2.5', 
        model: 'gemini-2.5-flash',
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
        success: false, 
        error: error instanceof Error ? error.message : String(error),
        status: 'error'
      };
    }
    
    // Determine recommendation
    const working = Object.values(results).filter(r => r.success);
    const recommendation = working.length > 0 
      ? `Use Gemini ${working[0].version} (${working[0].model})`
      : 'Both versions failed - check API key';
    
    return {
      results,
      recommendation,
      workingVersions: working.map(r => r.version),
      preferredVersion: working.length > 0 ? working[0].version : null
    };
  }
}

// Make available globally
declare global {
  interface Window {
    GeminiVersionTester: typeof GeminiVersionTester;
  }
}

if (typeof window !== 'undefined') {
  window.GeminiVersionTester = GeminiVersionTester;
}