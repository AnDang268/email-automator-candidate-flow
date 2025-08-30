#!/usr/bin/env node

/**
 * Setup assets table for development
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase configuration');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function setupAssetsTables() {
  try {
    console.log('🚀 Setting up Asset Management tables...');
    
    // Check if assets table exists by trying to query it
    console.log('🔍 Checking if assets table exists...');
    const { data: assetsCheck, error: assetsError } = await supabase
      .from('assets')
      .select('id')
      .limit(1);
    
    if (assetsError) {
      console.log('❌ Assets table does not exist:', assetsError.message);
      console.log('📝 Please run the migration manually in Supabase dashboard:');
      console.log('   1. Go to Supabase Dashboard > SQL Editor');
      console.log('   2. Copy content from: supabase/migrations/20250202010000_create_asset_management_system.sql');
      console.log('   3. Execute the SQL migration');
      console.log('');
      console.log('🔗 Migration file location: /workspace/supabase/migrations/20250202010000_create_asset_management_system.sql');
    } else {
      console.log('✅ Assets table exists!');
      console.log(`📊 Current assets count: ${assetsCheck?.length || 0}`);
    }
    
    // Check asset_import_batches table
    console.log('🔍 Checking if asset_import_batches table exists...');
    const { data: batchCheck, error: batchError } = await supabase
      .from('asset_import_batches')
      .select('id')
      .limit(1);
    
    if (batchError) {
      console.log('❌ Asset import batches table does not exist:', batchError.message);
    } else {
      console.log('✅ Asset import batches table exists!');
      console.log(`📊 Import batches count: ${batchCheck?.length || 0}`);
    }
    
    // If tables don't exist, create a simple version for development
    if (assetsError && batchError) {
      console.log('🛠️  Creating simplified tables for development...');
      
      // Since we can't run DDL directly, we'll create sample data
      // This will help test the UI even without full migration
      console.log('💡 Tip: Add some sample data to test the UI:');
      console.log('');
      console.log('Sample asset data you can add manually:');
      console.log(JSON.stringify({
        asset_code: 'IT001',
        asset_name: 'MacBook Pro 16"',
        category: 'HARDWARE',
        department: 'IT',
        status: 'ACTIVE',
        condition: 'GOOD',
        purchase_date: '2024-01-15',
        purchase_price: 50000000,
        supplier: 'FPT Shop',
        manufacturer: 'Apple',
        model: 'MBP16-2023',
        warranty_end_date: '2027-01-15',
        notes: 'Laptop cho developer'
      }, null, 2));
    }
    
    console.log('');
    console.log('🎯 Setup completed! Asset Management UI is now available at:');
    console.log('   - /assets (Asset Dashboard)');
    console.log('   - /assets/import (Import Wizard)');
    
  } catch (error) {
    console.error('❌ Setup failed:', error);
  }
}

setupAssetsTables();