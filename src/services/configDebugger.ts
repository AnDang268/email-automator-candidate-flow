/**
 * Debug ConfigService Database Reading
 */

import { supabase } from '@/integrations/supabase/client';

export class ConfigDebugger {
  static async testDatabaseConnection() {
    console.log('🔍 Testing database connection...');
    
    try {
      // Test 1: Raw query to app_config table
      const { data: rawData, error: rawError } = await supabase
        .from('app_config')
        .select('*')
        .limit(5);
      
      console.log('📊 Raw app_config data:', { rawData, rawError });
      
      // Test 2: Specific key query
      const testKey = 'ai.active_provider';
      const { data: keyData, error: keyError } = await supabase
        .from('app_config')
        .select('*')
        .eq('key', testKey);
      
      console.log(`🔑 Key "${testKey}" query:`, { keyData, keyError });
      
      // Test 3: Check if table exists
      const { data: tableData, error: tableError } = await supabase
        .from('app_config')
        .select('count(*)', { count: 'exact' });
      
      console.log('📈 Table stats:', { tableData, tableError });
      
      // Test 4: Check auth session
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      console.log('🔐 Auth session:', { 
        hasSession: !!sessionData.session, 
        user: sessionData.session?.user?.email,
        error: sessionError 
      });
      
      return {
        rawData,
        keyData,
        tableData,
        sessionData: !!sessionData.session
      };
      
    } catch (error) {
      console.error('❌ Database test failed:', error);
      return null;
    }
  }
  
  static async testConfigService() {
    console.log('🔍 Testing ConfigService...');
    
    try {
      // Import configService
      const { configService } = await import('@/services/configService');
      
      const testKeys = [
        'ai.active_provider',
        'ai.gemini.enabled', 
        'ai.gemini.api_key',
        'nonexistent.key'
      ];
      
      const results = {};
      
      for (const key of testKeys) {
        const value = await configService.getConfig(key);
        results[key] = value;
        console.log(`🔑 ConfigService.getConfig("${key}"):`, value);
      }
      
      return results;
      
    } catch (error) {
      console.error('❌ ConfigService test failed:', error);
      return null;
    }
  }
}

// Auto-run tests
ConfigDebugger.testDatabaseConnection().then(dbResult => {
  console.log('📊 Database test complete:', dbResult);
  
  ConfigDebugger.testConfigService().then(configResult => {
    console.log('🔧 ConfigService test complete:', configResult);
  });
});