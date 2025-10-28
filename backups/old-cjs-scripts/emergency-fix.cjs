const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://gfsokdunlgahmjdarwgf.supabase.co';
const serviceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

const client = createClient(supabaseUrl, serviceKey);

async function emergencyFix() {
  console.log('🚨 EMERGENCY CV IMPORT FIX');
  console.log('==========================\n');

  try {
    // 1. Check what tables exist
    console.log('1. 📊 Checking available tables...');
    const { data: tables, error: tableError } = await client
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .like('table_name', '%config%');

    if (tableError) {
      console.log('   ❌ Cannot check tables:', tableError.message);
    } else {
      console.log('   📋 Config-related tables:', tables?.map(t => t.table_name) || []);
    }

    // 2. Check if ai_providers_list table exists
    console.log('\n2. 🤖 Checking AI providers table...');
    const { data: aiProviders, error: aiError } = await client
      .from('ai_providers_list')
      .select('*')
      .limit(1);

    if (!aiError && aiProviders) {
      console.log('   ✅ ai_providers_list table exists');
      
      // Update with correct API key
      const { error: updateError } = await client
        .from('ai_providers_list')
        .update({
          enabled: true,
          api_key: 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg' // Correct API key
        })
        .eq('provider_name', 'gemini');

      if (updateError) {
        console.log('   ❌ Failed to update Gemini:', updateError.message);
      } else {
        console.log('   ✅ Gemini provider updated with correct API key');
      }
    } else {
      console.log('   ❌ ai_providers_list table not found:', aiError?.message);
    }

    // 3. Try using environment variables instead
    console.log('\n3. 🔧 Setting up environment-based AI...');
    
    // Check current environment variables in the frontend
    console.log('Environment variables to check:');
    console.log('- VITE_GEMINI_API_KEY should be: AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg');
    console.log('- VITE_GOOGLE_AI_API_KEY should be: AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg');

    console.log('\n🎯 Quick Fix Summary:');
    console.log('====================');
    console.log('The main issues are:');
    console.log('1. Database app_config table may not exist or have wrong schema');
    console.log('2. Wrong Gemini API key being used');
    console.log('3. Need to use environment variables as fallback');
    
    console.log('\n✅ Next Steps:');
    console.log('1. Update .env file with correct Gemini API key');
    console.log('2. Restart development server');
    console.log('3. System will use environment fallback');

  } catch (error) {
    console.error('❌ Emergency fix failed:', error);
  }
}

emergencyFix();