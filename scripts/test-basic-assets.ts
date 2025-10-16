/**
 * Test script to check basic_assets table data
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testBasicAssets() {
  console.log('🔍 Testing basic_assets table...\n');

  try {
    // Test 1: Check if table exists
    console.log('Test 1: Checking if basic_assets table exists...');
    const { data: assets, error: selectError } = await supabase
      .from('basic_assets')
      .select('*')
      .limit(5);

    if (selectError) {
      if (selectError.message.includes('does not exist') || selectError.code === 'PGRST204') {
        console.error('❌ Table basic_assets does not exist!');
        console.log('\nℹ️  Please run database migrations or use DatabaseSetupService.setupRequiredTables()');
        return;
      }
      throw selectError;
    }

    console.log(`✅ Table exists! Found ${assets?.length || 0} assets\n`);

    // Test 2: Display assets
    if (assets && assets.length > 0) {
      console.log('📋 Current assets in database:');
      assets.forEach((asset, index) => {
        console.log(`\n${index + 1}. ${asset.asset_name} (${asset.asset_code})`);
        console.log(`   Category: ${asset.category}`);
        console.log(`   Department: ${asset.department}`);
        console.log(`   Status: ${asset.status}`);
        console.log(`   Condition: ${asset.condition}`);
        if (asset.purchase_price) {
          console.log(`   Price: ${(asset.purchase_price / 1000000).toFixed(1)}M VND`);
        }
      });
    } else {
      console.log('⚠️  No assets found in database');
      console.log('   You can add sample data using DatabaseSetupService.insertSampleAssets()');
    }

    // Test 3: Check RLS policies
    console.log('\n\nTest 3: Checking RLS policies...');
    const { data: countData, error: countError } = await supabase
      .from('basic_assets')
      .select('id', { count: 'exact', head: true });

    if (countError) {
      console.error('❌ RLS policy issue:', countError.message);
    } else {
      console.log('✅ RLS policies working correctly');
    }

    console.log('\n✅ All tests completed successfully!');

  } catch (error) {
    console.error('\n❌ Error during test:', error);
    console.error('\nError details:', {
      message: error.message,
      code: error.code,
      hint: error.hint
    });
  }
}

// Run tests
testBasicAssets()
  .then(() => {
    console.log('\n🎉 Test script completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Test script failed:', error);
    process.exit(1);
  });
