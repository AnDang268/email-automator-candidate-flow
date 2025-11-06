/**
 * 🔍 CV Import Error Analyzer
 * 
 * Phân tích lỗi import CV và debug issues
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function analyzeImportErrors() {
  console.log('🔍 Analyzing CV Import Errors...\n');

  // 1. Check AI configuration
  console.log('1️⃣ Checking AI Configuration...');
  try {
    const { data: aiConfig, error: aiError } = await supabase
      .from('app_config')
      .select('*')
      .like('key', 'ai.%')
      .limit(10);

    if (aiError) {
      console.log('❌ AI Config Error:', aiError.message);
    } else {
      console.log(`✅ Found ${aiConfig.length} AI config entries`);
      aiConfig.forEach(config => {
        console.log(`   ${config.key}: ${config.value}`);
      });
    }
  } catch (err) {
    console.log('❌ AI Config Check Failed:', err.message);
  }

  // 2. Check recent import attempts
  console.log('\n2️⃣ Checking Recent Import Attempts...');
  try {
    const { data: candidates, error: candidatesError } = await supabase
      .from('candidates')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);

    if (candidatesError) {
      console.log('❌ Candidates Error:', candidatesError.message);
    } else {
      console.log(`✅ Found ${candidates.length} recent candidates`);
      candidates.forEach((candidate, index) => {
        console.log(`   ${index + 1}. ${candidate.full_name} - ${candidate.email || 'No email'} - ${candidate.cv_url ? 'Has CV' : 'No CV'}`);
      });
    }
  } catch (err) {
    console.log('❌ Candidates Check Failed:', err.message);
  }

  // 3. Check app config table structure
  console.log('\n3️⃣ Checking App Config Structure...');
  try {
    const { data: sampleConfig, error: configError } = await supabase
      .from('app_config')
      .select('*')
      .limit(1);

    if (configError) {
      console.log('❌ Config Structure Error:', configError.message);
    } else if (sampleConfig && sampleConfig.length > 0) {
      const columns = Object.keys(sampleConfig[0]);
      console.log('✅ App Config Columns:', columns.join(', '));
    }
  } catch (err) {
    console.log('❌ Config Structure Check Failed:', err.message);
  }

  // 4. Test Supabase Storage access
  console.log('\n4️⃣ Testing Supabase Storage...');
  try {
    const { data: buckets, error: storageError } = await supabase.storage.listBuckets();

    if (storageError) {
      console.log('❌ Storage Error:', storageError.message);
    } else {
      console.log('✅ Storage accessible, buckets:', buckets.map(b => b.name).join(', '));
      
      // Check candidates-cvs bucket specifically
      const candidatesBucket = buckets.find(b => b.name === 'candidates-cvs');
      if (candidatesBucket) {
        console.log('✅ candidates-cvs bucket exists');
      } else {
        console.log('⚠️ candidates-cvs bucket not found');
      }
    }
  } catch (err) {
    console.log('❌ Storage Check Failed:', err.message);
  }

  // 5. Check for specific errors that might cause 408 timeout
  console.log('\n5️⃣ Common 408 Timeout Causes:');
  console.log('━'.repeat(50));
  console.log('• AI API calls taking too long (Gemini/OpenAI timeout)');
  console.log('• Large PDF processing exceeding timeout limits');
  console.log('• Network connectivity issues to Supabase');
  console.log('• OCR processing taking too long on image-heavy PDFs');
  console.log('• Database queries timing out under load');

  // 6. Recommendations
  console.log('\n🎯 Troubleshooting Steps:');
  console.log('━'.repeat(50));
  console.log('1. Try with smaller PDF file first');
  console.log('2. Check if AI mode is enabled and working');
  console.log('3. Test with "Standard mode" (non-AI) import');
  console.log('4. Check browser network tab for specific timeout URLs');
  console.log('5. Verify API keys are not rate-limited');
  console.log('6. Try importing without CV storage option');

  console.log('\n📋 Next Steps:');
  console.log('• Test with NGUYEN NGOC QUYNH ANH - A24H.pdf');
  console.log('• Monitor browser console during import');
  console.log('• Check if timeout happens on specific API call');
}

analyzeImportErrors().catch(console.error);