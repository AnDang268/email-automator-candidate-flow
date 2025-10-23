// Execute SQL to fix AI providers missing data
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://kiixnpbogtbydfqsxkjf.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpaXhucGJvZ3RieWRmcXN4a2pmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjY0NzkzOTYsImV4cCI6MjA0MjA1NTM5Nn0.AcoesppRo6GeqHfC2gmlxOqaWfx8fhDo63VKnkDChQs';

const supabase = createClient(supabaseUrl, supabaseKey);

async function fixAIProvidersData() {
  console.log('🔧 Fixing AI Providers missing data...');
  
  try {
    // Insert ai.gemini.enabled
    console.log('1. Inserting ai.gemini.enabled...');
    const { error: e1 } = await supabase
      .from('app_config')
      .upsert({
        key: 'ai.gemini.enabled',
        value: 'true',
        description: 'Enable/disable Gemini AI provider',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, { onConflict: 'key' });
    
    if (e1) console.error('Error inserting ai.gemini.enabled:', e1);
    else console.log('✅ ai.gemini.enabled inserted');

    // Insert ai.active_provider
    console.log('2. Inserting ai.active_provider...');
    const { error: e2 } = await supabase
      .from('app_config')
      .upsert({
        key: 'ai.active_provider',
        value: 'gemini-2.5-flash',
        description: 'Currently active AI provider',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, { onConflict: 'key' });
    
    if (e2) console.error('Error inserting ai.active_provider:', e2);
    else console.log('✅ ai.active_provider inserted');

    // Insert ai.gemini.api_key placeholder
    console.log('3. Inserting ai.gemini.api_key placeholder...');
    const { error: e3 } = await supabase
      .from('app_config')
      .upsert({
        key: 'ai.gemini.api_key',
        value: '',
        description: 'Gemini API key - set via UI',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, { onConflict: 'key' });
    
    if (e3) console.error('Error inserting ai.gemini.api_key:', e3);
    else console.log('✅ ai.gemini.api_key placeholder inserted');

    // Insert ai_providers_list
    console.log('4. Inserting ai_providers_list...');
    const providersData = [
      {
        "id": "gemini-2.5-flash",
        "name": "Google Gemini 2.5 Flash", 
        "provider": "google",
        "model": "gemini-2.5-flash",
        "enabled": true,
        "apiKey": "",
        "endpoint": "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
        "temperature": 0.7,
        "maxTokens": 8192,
        "description": "Google Gemini 2.5 Flash - Fast and cost-effective"
      }
    ];

    const { error: e4 } = await supabase
      .from('app_config')
      .upsert({
        key: 'ai_providers_list',
        value: JSON.stringify(providersData),
        description: 'Complete AI providers configuration list',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, { onConflict: 'key' });
    
    if (e4) console.error('Error inserting ai_providers_list:', e4);
    else console.log('✅ ai_providers_list inserted');

    // Verify the results
    console.log('5. Verifying results...');
    const { data: verification, error: verifyError } = await supabase
      .from('app_config')
      .select('*')
      .in('key', ['ai.gemini.enabled', 'ai.active_provider', 'ai.gemini.api_key', 'ai_providers_list']);

    if (verifyError) {
      console.error('Verification error:', verifyError);
    } else {
      console.log('✅ Verification results:');
      verification.forEach(config => {
        console.log(`- ${config.key}: ${config.key === 'ai_providers_list' ? 'JSON_DATA' : config.value}`);
      });
    }

    console.log('🎉 AI Providers data fix completed!');

  } catch (error) {
    console.error('❌ Fix failed:', error);
  }
}

fixAIProvidersData();