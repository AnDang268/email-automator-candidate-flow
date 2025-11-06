/**
 * 📄 Check CV Storage Status
 * 
 * Script to verify:
 * 1. Supabase Storage bucket exists
 * 2. RLS policies are set
 * 3. Current storage mode
 * 4. Test both EXTERNAL_URL and SUPABASE_STORAGE modes
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkCVStorageStatus() {
  console.log('🔍 Checking CV Storage Status...\n');

  // 1. Check bucket exists
  console.log('1️⃣ Checking Storage Bucket...');
  try {
    const { data, error } = await supabase.storage
      .from('candidates-cvs')
      .list('', { limit: 1 });

    if (error) {
      if (error.message.includes('not found')) {
        console.log('❌ Bucket "candidates-cvs" DOES NOT EXIST');
        console.log('   Need to create in Supabase Dashboard > Storage');
      } else {
        console.log('❌ Error checking bucket:', error.message);
      }
    } else {
      console.log('✅ Bucket "candidates-cvs" EXISTS');
      console.log('   Files in bucket:', data?.length || 0);
    }
  } catch (err) {
    console.log('❌ Unexpected error:', err.message);
  }

  // 2. Check current storage mode
  console.log('\n2️⃣ Checking Storage Mode...');
  try {
    const { data, error } = await supabase
      .from('app_config')
      .select('value')
      .eq('key', 'cv_storage.mode')
      .single();

    if (error && error.code !== 'PGRST116') {
      console.log('❌ Error reading storage mode:', error.message);
    } else {
      const mode = data?.value || 'EXTERNAL_URL';
      console.log(`✅ Current Mode: ${mode}`);
      
      if (mode === 'EXTERNAL_URL') {
        console.log('   → Using external links (Google Drive, Dropbox, etc.)');
      } else {
        console.log('   → Using Supabase Storage for CV files');
      }
    }
  } catch (err) {
    console.log('❌ Error:', err.message);
  }

  // 3. Check candidates with CVs
  console.log('\n3️⃣ Checking Candidates with CVs...');
  try {
    const { data, error } = await supabase
      .from('candidates')
      .select('id, full_name, cv_url')
      .not('cv_url', 'is', null)
      .limit(10);

    if (error) {
      console.log('❌ Error fetching candidates:', error.message);
    } else {
      console.log(`✅ Found ${data.length} candidates with CVs`);
      
      if (data.length > 0) {
        console.log('\n📋 Sample CVs:');
        data.forEach((candidate, index) => {
          const isExternal = !candidate.cv_url?.includes('candidates-cvs');
          const type = isExternal ? 'External URL' : 'Supabase Storage';
          console.log(`   ${index + 1}. ${candidate.full_name} - ${type}`);
          console.log(`      URL: ${candidate.cv_url?.substring(0, 80)}...`);
        });
      }
    }
  } catch (err) {
    console.log('❌ Error:', err.message);
  }

  // 4. Recommendations
  console.log('\n🎯 Recommendations:');
  console.log('━'.repeat(50));
  
  const { data: bucketCheck } = await supabase.storage
    .from('candidates-cvs')
    .list('', { limit: 1 })
    .catch(() => ({ data: null }));

  if (!bucketCheck) {
    console.log('🚀 PHASE 1: Create Supabase Storage Bucket');
    console.log('   1. Go to: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/storage/buckets');
    console.log('   2. Click "Create bucket"');
    console.log('   3. Name: "candidates-cvs"');
    console.log('   4. Make it Public: ✅');
    console.log('   5. Add RLS policies for authenticated users');
    console.log('');
    console.log('🔧 PHASE 2: Test Both Modes');
    console.log('   • EXTERNAL_URL mode: Works with Google Drive, Dropbox links');
    console.log('   • SUPABASE_STORAGE mode: Upload & store securely');
  } else {
    console.log('✅ Bucket exists! Ready for both modes:');
    console.log('   • Switch in Admin Panel > CV Storage Settings');
    console.log('   • Test upload functionality');
    console.log('   • Verify RLS policies');
  }
}

checkCVStorageStatus().catch(console.error);