const { createClient } = require('@supabase/supabase-js');

// Configuration
const supabaseUrl = 'https://gfsokdunlgahmjdarwgf.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

async function fixAllCVImportIssues() {
  console.log('🔧 COMPREHENSIVE CV IMPORT FIX SCRIPT');
  console.log('=====================================\n');

  const fixes = [];
  let hasErrors = false;

  try {
    // 1. Fix service_role_key configuration
    console.log('1. Fixing Service Role Key Configuration...');
    const { data: existingServiceKey, error: checkError } = await serviceClient
      .from('app_config')
      .select('*')
      .eq('config_key', 'security.service_role_key');

    if (!existingServiceKey || existingServiceKey.length === 0) {
      const { error: insertError } = await serviceClient
        .from('app_config')
        .insert({
          config_key: 'security.service_role_key',
          config_value: supabaseServiceKey,
          config_type: 'security',
          is_encrypted: true,
          description: 'Service role key for bypassing RLS policies'
        });

      if (insertError) {
        console.log('   ❌ Failed to insert service role key:', insertError.message);
        hasErrors = true;
      } else {
        console.log('   ✅ Service role key added to app_config');
        fixes.push('Added service role key to app_config');
      }
    } else {
      console.log('   ✅ Service role key already exists');
    }

    // 2. Fix AI provider configuration
    console.log('\n2. Fixing AI Provider Configuration...');
    const { data: aiProviders, error: aiError } = await serviceClient
      .from('ai_providers_list')
      .select('*');

    if (aiError) {
      console.log('   ❌ Failed to check AI providers:', aiError.message);
      hasErrors = true;
    } else if (!aiProviders || aiProviders.length === 0) {
      // Insert default AI providers
      const defaultProviders = [
        {
          provider_name: 'gemini',
          display_name: 'Google Gemini 2.5 Flash',
          api_key: 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg',
          model_name: 'gemini-2.5-flash',
          enabled: true,
          config: { temperature: 0.1, max_tokens: 8192 }
        },
        {
          provider_name: 'openai',
          display_name: 'OpenAI GPT-4',
          api_key: '',
          model_name: 'gpt-4',
          enabled: false,
          config: { temperature: 0.1, max_tokens: 4096 }
        },
        {
          provider_name: 'claude',
          display_name: 'Anthropic Claude',
          api_key: '',
          model_name: 'claude-3-sonnet',
          enabled: false,
          config: { temperature: 0.1, max_tokens: 4096 }
        }
      ];

      const { error: insertProvidersError } = await serviceClient
        .from('ai_providers_list')
        .insert(defaultProviders);

      if (insertProvidersError) {
        console.log('   ❌ Failed to insert AI providers:', insertProvidersError.message);
        hasErrors = true;
      } else {
        console.log('   ✅ Default AI providers added');
        fixes.push('Added default AI providers with Gemini enabled');
      }
    } else {
      // Check if Gemini is enabled with API key
      const geminiProvider = aiProviders.find(p => p.provider_name === 'gemini');
      if (!geminiProvider || !geminiProvider.enabled || !geminiProvider.api_key) {
        const { error: updateError } = await serviceClient
          .from('ai_providers_list')
          .upsert({
            provider_name: 'gemini',
            display_name: 'Google Gemini 2.5 Flash',
            api_key: 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg',
            model_name: 'gemini-2.5-flash',
            enabled: true,
            config: { temperature: 0.1, max_tokens: 8192 }
          }, { onConflict: 'provider_name' });

        if (updateError) {
          console.log('   ❌ Failed to update Gemini provider:', updateError.message);
          hasErrors = true;
        } else {
          console.log('   ✅ Gemini provider updated and enabled');
          fixes.push('Updated Gemini provider with API key');
        }
      } else {
        console.log('   ✅ Gemini provider already configured');
      }
    }

    // 3. Fix AI prompts configuration
    console.log('\n3. Fixing AI Prompts Configuration...');
    const { data: existingPrompts, error: promptsError } = await serviceClient
      .from('app_config')
      .select('*')
      .like('config_key', 'ai.prompts%');

    if (promptsError) {
      console.log('   ❌ Failed to check AI prompts:', promptsError.message);
      hasErrors = true;
    } else if (!existingPrompts || existingPrompts.length < 10) {
      // Insert comprehensive AI prompts
      const aiPrompts = [
        {
          config_key: 'ai.prompts.cv_extraction.system',
          config_value: 'You are a professional CV data extraction assistant. Extract candidate information from CV text with high accuracy. Return ONLY valid JSON format.',
          config_type: 'ai_prompt',
          description: 'System prompt for CV data extraction'
        },
        {
          config_key: 'ai.prompts.cv_extraction.user',
          config_value: `Extract the following information from this CV text and return as JSON:
{
  "full_name": "Full name",
  "email": "Email address", 
  "phone": "Phone number",
  "address": "Full address",
  "date_of_birth": "Date of birth (YYYY-MM-DD format)",
  "position_applied": "Position applied for",
  "experience_years": "Years of experience (number)",
  "education": "Education background",
  "skills": "Technical skills",
  "languages": "Languages spoken",
  "summary": "Brief professional summary"
}

CV Text:
{cv_text}`,
          config_type: 'ai_prompt',
          description: 'User prompt template for CV extraction'
        },
        {
          config_key: 'ai.prompts.ocr.system',
          config_value: 'You are an OCR text processing assistant. Clean and structure extracted text from documents.',
          config_type: 'ai_prompt',
          description: 'System prompt for OCR processing'
        },
        {
          config_key: 'ai.prompts.email.system',
          config_value: 'You are a professional email assistant. Generate appropriate HR emails based on templates and candidate information.',
          config_type: 'ai_prompt',
          description: 'System prompt for email generation'
        }
      ];

      // Delete existing prompts first to avoid conflicts
      await serviceClient
        .from('app_config')
        .delete()
        .like('config_key', 'ai.prompts%');

      const { error: insertPromptsError } = await serviceClient
        .from('app_config')
        .insert(aiPrompts);

      if (insertPromptsError) {
        console.log('   ❌ Failed to insert AI prompts:', insertPromptsError.message);
        hasErrors = true;
      } else {
        console.log('   ✅ AI prompts configuration added');
        fixes.push('Added comprehensive AI prompts configuration');
      }
    } else {
      console.log('   ✅ AI prompts already configured');
    }

    // 4. Fix OCR configuration
    console.log('\n4. Fixing OCR Configuration...');
    const ocrConfigs = [
      {
        config_key: 'ocr.active_provider',
        config_value: 'tesseract',
        config_type: 'ocr',
        description: 'Active OCR provider (tesseract/google/azure)'
      },
      {
        config_key: 'ocr.tesseract.languages',
        config_value: 'eng+vie',
        config_type: 'ocr',
        description: 'Tesseract OCR languages (English + Vietnamese)'
      },
      {
        config_key: 'ocr.preprocessing.enabled',
        config_value: 'true',
        config_type: 'ocr',
        description: 'Enable image preprocessing for better OCR accuracy'
      }
    ];

    for (const config of ocrConfigs) {
      const { data: existing } = await serviceClient
        .from('app_config')
        .select('*')
        .eq('config_key', config.config_key);

      if (!existing || existing.length === 0) {
        const { error: insertError } = await serviceClient
          .from('app_config')
          .insert(config);

        if (insertError) {
          console.log(`   ❌ Failed to insert ${config.config_key}:`, insertError.message);
          hasErrors = true;
        } else {
          console.log(`   ✅ Added ${config.config_key}`);
          fixes.push(`Added OCR config: ${config.config_key}`);
        }
      }
    }

    // 5. Fix active AI provider configuration
    console.log('\n5. Setting Active AI Provider...');
    const { data: activeProviderConfig } = await serviceClient
      .from('app_config')
      .select('*')
      .eq('config_key', 'ai.active_provider');

    if (!activeProviderConfig || activeProviderConfig.length === 0) {
      const { error: insertActiveError } = await serviceClient
        .from('app_config')
        .insert({
          config_key: 'ai.active_provider',
          config_value: 'gemini',
          config_type: 'ai',
          description: 'Currently active AI provider for processing'
        });

      if (insertActiveError) {
        console.log('   ❌ Failed to set active provider:', insertActiveError.message);
        hasErrors = true;
      } else {
        console.log('   ✅ Set Gemini as active AI provider');
        fixes.push('Set Gemini as active AI provider');
      }
    } else if (activeProviderConfig[0].config_value !== 'gemini') {
      const { error: updateActiveError } = await serviceClient
        .from('app_config')
        .update({ config_value: 'gemini' })
        .eq('config_key', 'ai.active_provider');

      if (updateActiveError) {
        console.log('   ❌ Failed to update active provider:', updateActiveError.message);
        hasErrors = true;
      } else {
        console.log('   ✅ Updated active AI provider to Gemini');
        fixes.push('Updated active AI provider to Gemini');
      }
    } else {
      console.log('   ✅ Gemini already set as active provider');
    }

    // Summary
    console.log('\n' + '='.repeat(50));
    console.log('FIX SUMMARY:');
    console.log('='.repeat(50));

    if (fixes.length === 0) {
      console.log('✅ All configurations were already correct');
    } else {
      console.log('Applied fixes:');
      fixes.forEach((fix, index) => {
        console.log(`${index + 1}. ✅ ${fix}`);
      });
    }

    if (hasErrors) {
      console.log('\n❌ Some errors occurred during fixes. Please check logs above.');
      return false;
    } else {
      console.log('\n🎉 ALL FIXES APPLIED SUCCESSFULLY!');
      console.log('\nSystem should now support:');
      console.log('- ✅ CV Import with AI processing');
      console.log('- ✅ OCR text extraction');
      console.log('- ✅ Service role key bypass for RLS');
      console.log('- ✅ Gemini AI provider with API key');
      console.log('- ✅ Complete AI prompts configuration');
      return true;
    }

  } catch (error) {
    console.log('\n❌ CRITICAL ERROR during fix process:', error.message);
    console.error(error);
    return false;
  }
}

// Run the fix
fixAllCVImportIssues()
  .then(success => {
    if (success) {
      console.log('\n🚀 Ready for testing! Server should work properly now.');
      console.log('Access: http://localhost:8084 (or check active port)');
    } else {
      console.log('\n⚠️  Some issues remain. Manual intervention may be required.');
    }
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });