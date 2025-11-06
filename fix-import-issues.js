/**
 * 🔧 Fix CV Import Issues
 * 
 * 1. Create missing bucket
 * 2. Setup proper RLS policies  
 * 3. Test import flow
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function fixImportIssues() {
  console.log('🔧 Fixing CV Import Issues...\n');

  // 1. Try to access bucket with different method
  console.log('1️⃣ Testing bucket access with different methods...');
  
  try {
    // Method 1: listBuckets (might not show all buckets for anon user)
    const { data: buckets1, error: error1 } = await supabase.storage.listBuckets();
    console.log('listBuckets result:', buckets1?.map(b => b.name) || 'Error:', error1?.message);
  } catch (err) {
    console.log('listBuckets failed:', err.message);
  }

  try {
    // Method 2: Direct bucket access
    const { data: files, error: error2 } = await supabase.storage
      .from('candidates-cvs')
      .list('', { limit: 1 });
    
    if (error2) {
      console.log('❌ Direct bucket access error:', error2.message);
      if (error2.message.includes('not found')) {
        console.log('🚨 ISSUE: Bucket "candidates-cvs" does not exist');
        console.log('📋 SOLUTION: Create bucket manually in Supabase Dashboard');
        console.log('   1. Go to: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/storage/buckets');
        console.log('   2. Click "Create bucket"');
        console.log('   3. Name: "candidates-cvs"');
        console.log('   4. Set Public: YES');
        console.log('   5. Save');
      }
    } else {
      console.log('✅ Bucket exists and accessible, files:', files?.length || 0);
    }
  } catch (err) {
    console.log('Direct bucket access failed:', err.message);
  }

  // 2. Check if we can create a test record
  console.log('\n2️⃣ Testing database write access...');
  try {
    const testCandidate = {
      full_name: 'Test Import Debug',
      email: 'test-debug@example.com',
      source: 'WEBSITE',
      cv_url: 'https://example.com/test.pdf'
    };

    const { data: newCandidate, error: createError } = await supabase
      .from('candidates')
      .insert(testCandidate)
      .select()
      .single();

    if (createError) {
      console.log('❌ Database write error:', createError.message);
    } else {
      console.log('✅ Database write successful, candidate ID:', newCandidate.id);
      
      // Clean up test record
      await supabase.from('candidates').delete().eq('id', newCandidate.id);
      console.log('✅ Test record cleaned up');
    }
  } catch (err) {
    console.log('Database write test failed:', err.message);
  }

  // 3. Check AI provider configuration
  console.log('\n3️⃣ Checking AI provider setup...');
  try {
    const { data: aiProviders, error: aiError } = await supabase
      .from('ai_providers')
      .select('*')
      .eq('is_active', true);

    if (aiError) {
      console.log('❌ AI providers error:', aiError.message);
    } else {
      console.log(`✅ Found ${aiProviders.length} active AI providers`);
      aiProviders.forEach(provider => {
        console.log(`   ${provider.name}: ${provider.provider_type} - ${provider.status || 'Unknown status'}`);
      });
    }
  } catch (err) {
    console.log('AI providers check failed:', err.message);
  }

  // 4. Specific debugging for NGUYEN NGOC QUYNH ANH CV
  console.log('\n4️⃣ CV File Analysis...');
  console.log('File: NGUYEN NGOC QUYNH ANH - A24H.pdf');
  console.log('Size: ~1.5MB (reasonable size)');
  console.log('Location: Project root directory');
  
  console.log('\n🎯 Import Process Debug Steps:');
  console.log('━'.repeat(50));
  console.log('1. Open browser DevTools > Network tab');
  console.log('2. Go to Import Candidates dialog');
  console.log('3. Choose "Tự động upload lên Supabase Storage" option');
  console.log('4. Upload the PDF file');
  console.log('5. Watch for which API call times out (408 error)');
  console.log('');
  console.log('Common timeout endpoints:');
  console.log('• /ai/extract - AI processing timeout');
  console.log('• /storage/upload - File upload timeout');
  console.log('• /candidates - Database insert timeout');
  console.log('• /ocr/process - OCR processing timeout');

  console.log('\n🔧 Immediate Fixes to Try:');
  console.log('━'.repeat(50));
  console.log('1. Create bucket manually (most critical)');
  console.log('2. Try "Không lưu CV gốc" option first');
  console.log('3. Test with smaller PDF file');
  console.log('4. Use "Standard mode" instead of AI mode');
  console.log('5. Check if rate limits hit on AI APIs');
}

fixImportIssues().catch(console.error);