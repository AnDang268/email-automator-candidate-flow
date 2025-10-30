#!/usr/bin/env node

/**
 * 🔧 DEBUG AI CONFIG ACCESS
 * 
 * Test AI config access from different angles to debug import issues
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

async function debugAIAccess() {
  console.log('🔧 DEBUGGING AI CONFIG ACCESS...');
  console.log('===================================');
  
  // Test 1: Anonymous access
  console.log('\n1️⃣ Testing Anonymous Access...');
  const anonClient = createClient(supabaseUrl, anonKey);
  
  try {
    const { data: anonData, error: anonError } = await anonClient
      .from('app_config')
      .select('key, value, is_public, category')
      .eq('key', 'ai_providers_list')
      .maybeSingle();
    
    console.log('   Anonymous Result:', {
      hasData: !!anonData,
      hasError: !!anonError,
      error: anonError?.message,
      isPublic: anonData?.is_public
    });
  } catch (err) {
    console.log('   Anonymous Error:', err.message);
  }

  // Test 2: Service Role access  
  console.log('\n2️⃣ Testing Service Role Access...');
  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  
  try {
    const { data: adminData, error: adminError } = await adminClient
      .from('app_config')
      .select('key, value, is_public, category')
      .eq('key', 'ai_providers_list')
      .maybeSingle();
    
    console.log('   Service Role Result:', {
      hasData: !!adminData,
      hasError: !!adminError,
      error: adminError?.message,
      isPublic: adminData?.is_public,
      hasValue: !!adminData?.value,
      category: adminData?.category
    });

    if (adminData?.value) {
      try {
        const providers = JSON.parse(adminData.value);
        const enabledProviders = providers.filter(p => p.enabled);
        console.log('   Providers Found:', providers.length);
        console.log('   Enabled Providers:', enabledProviders.length);
        
        enabledProviders.forEach((p, i) => {
          console.log(`   ${i + 1}. ${p.name} (${p.model}) - API Key: ${p.apiKey ? 'Present' : 'Missing'}`);
        });
      } catch (parseErr) {
        console.log('   JSON Parse Error:', parseErr.message);
      }
    }
    
  } catch (err) {
    console.log('   Service Role Error:', err.message);
  }

  // Test 3: Active Provider
  console.log('\n3️⃣ Testing Active Provider...');
  try {
    const { data: activeData, error: activeError } = await adminClient
      .from('app_config')
      .select('key, value')
      .eq('key', 'ai.active_provider')
      .maybeSingle();
    
    console.log('   Active Provider Result:', {
      hasData: !!activeData,
      hasError: !!activeError,
      error: activeError?.message,
      activeProvider: activeData?.value
    });
    
  } catch (err) {
    console.log('   Active Provider Error:', err.message);
  }

  // Test 4: Environment Variables
  console.log('\n4️⃣ Testing Environment Variables...');
  const geminiKey = process.env.VITE_GEMINI_API_KEY || process.env.VITE_GOOGLE_AI_API_KEY;
  const openaiKey = process.env.VITE_OPENAI_API_KEY;
  
  console.log('   Environment Status:', {
    hasGeminiKey: !!geminiKey && geminiKey !== 'sk-example-gemini-key-replace-this',
    hasOpenAIKey: !!openaiKey && openaiKey !== 'sk-example-openai-key-replace-this',
    geminiKeyPrefix: geminiKey ? geminiKey.substring(0, 10) + '...' : 'None',
    openaiKeyPrefix: openaiKey ? openaiKey.substring(0, 10) + '...' : 'None'
  });

  console.log('\n🎯 RECOMMENDATION:');
  console.log('1. Check browser console during CV import for specific errors');
  console.log('2. Verify AI service initialization in browser dev tools');
  console.log('3. Test import with a simple PDF file first');
  console.log('4. Check network tab for failed API requests');
}

// Run debug
debugAIAccess().catch(console.error);