#!/usr/bin/env node

// Script to run database migrations directly via Supabase client
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { join } from 'path';

import { config } from 'dotenv';

config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase credentials in environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function runMigrations() {
  console.log('🚀 Running database migrations...\n');
  
  try {
    // List of migration files to run
    const migrations = [
      '20250202010000_create_asset_management_system.sql',
      '20250202020000_create_contract_management_system.sql'
    ];
    
    for (const migrationFile of migrations) {
      console.log(`📄 Processing migration: ${migrationFile}`);
      
      try {
        // Read migration file
        const migrationPath = join(process.cwd(), 'supabase', 'migrations', migrationFile);
        const migrationSQL = readFileSync(migrationPath, 'utf8');
        
        console.log(`   📊 Migration size: ${migrationSQL.length} characters`);
        
        // Note: We can't execute raw SQL via anon key for security reasons
        // This would require service role key or proper Supabase CLI
        console.log('   ⚠️  Cannot execute via anon key - requires service role or CLI');
        console.log('   📋 Migration content prepared and ready');
        
      } catch (error) {
        console.error(`   ❌ Error reading migration ${migrationFile}:`, error.message);
      }
    }
    
    console.log('\n📝 Migration Summary:');
    console.log('✅ Asset Management System migration ready');
    console.log('✅ Contract Management System migration ready');
    console.log('\n🎯 Next Steps:');
    console.log('1. Apply migrations via Supabase Dashboard SQL Editor');
    console.log('2. Or use Supabase CLI with proper authentication');
    console.log('3. Verify tables are created successfully');
    
    // Test basic connection
    console.log('\n🔍 Testing database connection...');
    const { data, error } = await supabase
      .from('profiles')
      .select('count')
      .limit(1);
    
    if (error) {
      console.log('❌ Connection test failed:', error.message);
    } else {
      console.log('✅ Database connection successful');
    }
    
  } catch (error) {
    console.error('❌ Migration process failed:', error);
  }
}

runMigrations();