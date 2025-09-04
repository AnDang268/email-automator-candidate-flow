#!/usr/bin/env node

// Quick script to check database connection and current schema
import { createClient } from '@supabase/supabase-js';
import { configService } from '../src/services/configService.js';

// Get Supabase config from app_config table instead of hardcoded values
const supabaseConfig = await configService.getSupabaseConfig();
const supabase = createClient(supabaseConfig.url, supabaseConfig.anonKey);

async function checkDatabase() {
  try {
    console.log('🔍 Checking Supabase connection...');
    
    // Test basic connection
    const { data: healthCheck, error: healthError } = await supabase
      .from('profiles')
      .select('count')
      .limit(1);
    
    if (healthError) {
      console.log('❌ Connection error:', healthError.message);
      return;
    }
    
    console.log('✅ Database connection successful!');
    
    // Check existing tables
    console.log('\n📊 Checking existing tables...');
    
    const tables = [
      'profiles',
      'candidates', 
      'applications',
      'email_templates',
      'webhook_queue',
      'email_logs',
      'documents'
    ];
    
    for (const table of tables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .limit(1);
        
        if (error) {
          console.log(`❌ ${table}: ${error.message}`);
        } else {
          console.log(`✅ ${table}: exists`);
        }
      } catch (err) {
        console.log(`❌ ${table}: ${err.message}`);
      }
    }
    
    // Check for any existing asset-related tables
    console.log('\n🔍 Checking for existing asset tables...');
    
    const assetTables = ['assets', 'maintenance_records', 'warranty_claims'];
    
    for (const table of assetTables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .limit(1);
        
        if (error) {
          console.log(`❌ ${table}: Table does not exist (expected for new feature)`);
        } else {
          console.log(`✅ ${table}: Already exists!`);
        }
      } catch (err) {
        console.log(`❌ ${table}: ${err.message}`);
      }
    }
    
    console.log('\n🎯 Database check completed!');
    
  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

checkDatabase();
