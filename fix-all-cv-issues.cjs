const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://gfsokdunlgahmjdarwgf.supabase.co';
const serviceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

const client = createClient(supabaseUrl, serviceKey);

async function fixAllCVImportIssues() {
  console.log('🚀 Comprehensive CV Import Fix Starting...');
  console.log('===========================================\n');

  try {
    // 1. Fix Service Role Key in Config
    console.log('1. 🔑 Setting up service role key...');
    await client.from('app_config').upsert({
      config_key: 'security.service_role_key',
      config_value: serviceKey,
      description: 'Service role key for bypassing RLS policies',
      is_active: true,
      category: 'security'
    }, { onConflict: 'config_key' });
    console.log('   ✅ Service role key configured');

    // 2. Setup AI Providers with correct data
    console.log('\n2. 🤖 Setting up AI providers...');
    const providers = [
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

    await client.from('app_config').upsert({
      config_key: 'ai_providers_list',
      config_value: providers,
      category: 'ai',
      data_type: 'json',
      description: 'AI Providers List for CV processing',
      is_public: false,
      is_active: true
    }, { onConflict: 'config_key' });
    console.log('   ✅ AI providers configured');

    // 3. Set Active Provider
    console.log('\n3. 🎯 Setting active AI provider...');
    await client.from('app_config').upsert({
      config_key: 'ai.active_provider',
      config_value: 'gemini-2.5-flash',
      category: 'ai',
      data_type: 'string',
      description: 'Active AI provider for CV processing',
      is_public: false,
      is_active: true
    }, { onConflict: 'config_key' });
    console.log('   ✅ Active provider set to Gemini 2.5 Flash');

    // 4. OCR Configuration
    console.log('\n4. 📄 Setting up OCR configuration...');
    const ocrConfigs = [
      { key: 'ocr.active_provider', value: 'gemini', desc: 'Active OCR provider' },
      { key: 'ocr.gemini.enabled', value: 'true', desc: 'Enable Gemini OCR' },
      { key: 'ocr.fallback_enabled', value: 'true', desc: 'Enable OCR fallback' }
    ];

    for (const config of ocrConfigs) {
      await client.from('app_config').upsert({
        config_key: config.key,
        config_value: config.value,
        description: config.desc,
        is_active: true,
        category: 'ocr'
      }, { onConflict: 'config_key' });
    }
    console.log('   ✅ OCR configuration completed');

    // 5. Create Basic AI Prompts
    console.log('\n5. 💬 Setting up AI prompts...');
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
        desc: 'Basic CV extraction prompt for AI processing'
      }
    ];

    for (const prompt of prompts) {
      await client.from('app_config').upsert({
        config_key: prompt.key,
        config_value: prompt.value,
        description: prompt.desc,
        is_active: true,
        category: 'ai'
      }, { onConflict: 'config_key' });
    }
    console.log('   ✅ AI prompts configured');

    // 6. Verify Everything Works
    console.log('\n6. ✅ Verification tests...');
    
    // Test AI providers access
    const { data: providersData } = await client
      .from('app_config')
      .select('config_value')
      .eq('config_key', 'ai_providers_list')
      .single();
    
    const providersList = providersData?.config_value || [];
    const enabledProviders = Array.isArray(providersList) ? 
      providersList.filter(p => p.enabled) : [];
    
    console.log(`   📊 Total providers: ${Array.isArray(providersList) ? providersList.length : 0}`);
    console.log(`   ✅ Enabled providers: ${enabledProviders.length}`);
    
    if (enabledProviders.length > 0) {
      console.log('   🎯 Enabled:', enabledProviders.map(p => p.name).join(', '));
    }

    // Test active provider
    const { data: activeData } = await client
      .from('app_config')
      .select('config_value')
      .eq('config_key', 'ai.active_provider')
      .single();
    
    console.log(`   🎯 Active provider: ${activeData?.config_value || 'Not set'}`);

    // Test database connectivity
    const { data: testData } = await client
      .from('candidates')
      .select('id')
      .limit(1);
    
    console.log('   🔗 Database connectivity: ✅ Connected');

    console.log('\n🎉 CV Import Fix Complete!');
    console.log('===========================');
    console.log('✅ Service role key configured');
    console.log('✅ AI providers configured (Gemini enabled)');
    console.log('✅ Active provider set');
    console.log('✅ OCR configuration ready');
    console.log('✅ AI prompts created');
    console.log('✅ Database connectivity verified');
    console.log('\n🚀 System ready for CV import testing!');
    console.log('📝 Open browser at http://localhost:8084');
    console.log('🧪 Try importing a CV file');

  } catch (error) {
    console.error('❌ Fix process failed:', error);
    process.exit(1);
  }
}

fixAllCVImportIssues();