#!/usr/bin/env node

// Quick script to check database connection and current schema
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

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
