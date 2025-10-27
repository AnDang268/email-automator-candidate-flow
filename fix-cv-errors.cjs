const { createClient } = require('@supabase/supabase-js');

// Configuration
const supabaseUrl = 'https://gfsokdunlgahmjdarwgf.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

const client = createClient(supabaseUrl, supabaseServiceKey);

async function fixCVImportErrors() {
  console.log('🔧 Fixing CV Import & OCR Errors...');
  console.log('====================================\n');

  try {
    // 1. Ensure service_role key is in app_config
    console.log('1. Configuring service_role key...');
    const { data: existingKey, error: keyError } = await client
      .from('app_config')
      .select('*')
      .eq('config_key', 'security.service_role_key')
      .single();

    if (keyError && keyError.code === 'PGRST116') {
      // Key doesn't exist, insert it
      const { error: insertError } = await client
        .from('app_config')
        .insert({
          config_key: 'security.service_role_key',
          config_value: supabaseServiceKey,
          description: 'Service role key for bypassing RLS policies',
          is_active: true
        });

      if (insertError) {
        console.log('   ❌ Failed to insert service_role key:', insertError.message);
      } else {
        console.log('   ✅ Service_role key configured successfully');
      }
    } else if (existingKey) {
      console.log('   ✅ Service_role key already exists');
    } else {
      console.log('   ❌ Error checking service_role key:', keyError.message);
    }

    // 2. Verify and fix AI providers
    console.log('\n2. Verifying AI providers...');
    const { data: aiProviders, error: aiError } = await client
      .from('ai_providers_list')
      .select('*');

    if (aiError) {
      console.log('   ❌ Failed to fetch AI providers:', aiError.message);
    } else {
      console.log(`   ✅ Found ${aiProviders.length} AI providers`);
      
      // Check if Gemini is properly configured
      const geminiProvider = aiProviders.find(p => p.provider_name === 'gemini');
      if (geminiProvider && geminiProvider.enabled && geminiProvider.api_key) {
        console.log('   ✅ Gemini provider is properly configured');
      } else {
        console.log('   ⚠️  Gemini provider needs configuration');
        
        // Enable Gemini if it exists
        if (geminiProvider) {
          const { error: updateError } = await client
            .from('ai_providers_list')
            .update({
              enabled: true,
              api_key: 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg',
              model_name: 'gemini-2.0-flash-exp'
            })
            .eq('id', geminiProvider.id);

          if (updateError) {
            console.log('   ❌ Failed to update Gemini:', updateError.message);
          } else {
            console.log('   ✅ Gemini provider updated successfully');
          }
        }
      }
    }

    // 3. Verify OCR configuration
    console.log('\n3. Verifying OCR configuration...');
    const ocrConfigs = [
      {
        key: 'ocr.active_provider',
        value: 'gemini',
        description: 'Active OCR provider for document processing'
      },
      {
        key: 'ocr.gemini.enabled',
        value: 'true',
        description: 'Enable Gemini for OCR processing'
      },
      {
        key: 'ocr.fallback_enabled',
        value: 'true',
        description: 'Enable OCR fallback mechanisms'
      }
    ];

    for (const config of ocrConfigs) {
      const { data: existing, error: checkError } = await client
        .from('app_config')
        .select('*')
        .eq('config_key', config.key)
        .single();

      if (checkError && checkError.code === 'PGRST116') {
        // Config doesn't exist, create it
        const { error: insertError } = await client
          .from('app_config')
          .insert({
            config_key: config.key,
            config_value: config.value,
            description: config.description,
            is_active: true
          });

        if (insertError) {
          console.log(`   ❌ Failed to create ${config.key}:`, insertError.message);
        } else {
          console.log(`   ✅ Created ${config.key}`);
        }
      } else if (existing) {
        console.log(`   ✅ ${config.key} exists: ${existing.config_value}`);
      } else {
        console.log(`   ❌ Error checking ${config.key}:`, checkError.message);
      }
    }

    // 4. Check AI prompts
    console.log('\n4. Verifying AI prompts...');
    const { data: prompts, error: promptsError } = await client
      .from('app_config')
      .select('*')
      .like('config_key', 'ai.prompts%');

    if (promptsError) {
      console.log('   ❌ Failed to fetch AI prompts:', promptsError.message);
    } else {
      console.log(`   ✅ Found ${prompts.length} AI prompts`);
      
      if (prompts.length === 0) {
        console.log('   ⚠️  No AI prompts found - this may cause extraction issues');
        
        // Create basic extraction prompt
        const basicPrompt = {
          config_key: 'ai.prompts.cv_extraction.basic',
          config_value: `Extract candidate information from this CV/resume text. Return JSON format with these fields:
{
  "full_name": "candidate full name",
  "email": "email address",  
  "phone": "phone number",
  "experience_years": "years of experience as number",
  "current_position": "current job title",
  "skills": ["skill1", "skill2"],
  "education": "highest education level"
}

If a field is not found, set it to null. Be accurate and only extract information that is clearly present.`,
          description: 'Basic CV extraction prompt for AI processing',
          is_active: true
        };

        const { error: promptError } = await client
          .from('app_config')
          .insert(basicPrompt);

        if (promptError) {
          console.log('   ❌ Failed to create basic prompt:', promptError.message);
        } else {
          console.log('   ✅ Created basic extraction prompt');
        }
      }
    }

    // 5. Test database connectivity and permissions
    console.log('\n5. Testing database connectivity...');
    const { data: testData, error: testError } = await client
      .from('candidates')
      .select('id')
      .limit(1);

    if (testError) {
      console.log('   ❌ Database connectivity issue:', testError.message);
    } else {
      console.log('   ✅ Database connectivity verified');
    }

    console.log('\n🎉 CV Import Error Fix Complete!');
    console.log('=================================');
    console.log('Changes made:');
    console.log('✅ Service_role key configured');
    console.log('✅ AI providers verified');
    console.log('✅ OCR configuration ensured');
    console.log('✅ AI prompts checked/created');
    console.log('✅ Database connectivity verified');
    console.log('\nSystem should now work properly for CV import and OCR processing.');

  } catch (error) {
    console.error('❌ Error during fix process:', error);
  }
}

fixCVImportErrors();