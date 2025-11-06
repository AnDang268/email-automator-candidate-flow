/**
 * 🔍 Check Database Schema
 * 
 * Check current schema for candidates and app_config tables
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkSchema() {
  console.log('🔍 Checking Database Schema...\n');

  // Check candidates table structure
  console.log('1️⃣ Candidates Table Schema:');
  try {
    const { data, error } = await supabase
      .from('candidates')
      .select('*')
      .limit(1);

    if (error) {
      console.log('❌ Error:', error.message);
    } else if (data && data.length > 0) {
      const columns = Object.keys(data[0]);
      console.log('✅ Columns found:', columns.length);
      console.log('   Columns:', columns.sort().join(', '));
      
      const hasResumeUrl = columns.includes('resume_url');
      console.log(`   resume_url column: ${hasResumeUrl ? '✅ EXISTS' : '❌ MISSING'}`);
    }
  } catch (err) {
    console.log('❌ Error:', err.message);
  }

  // Check app_config table structure
  console.log('\n2️⃣ App Config Table Schema:');
  try {
    const { data, error } = await supabase
      .from('app_config')
      .select('*')
      .limit(1);

    if (error) {
      console.log('❌ Error:', error.message);
    } else if (data && data.length > 0) {
      const columns = Object.keys(data[0]);
      console.log('✅ Columns found:', columns.length);
      console.log('   Columns:', columns.sort().join(', '));
      
      const hasConfigValue = columns.includes('config_value');
      console.log(`   config_value column: ${hasConfigValue ? '✅ EXISTS' : '❌ MISSING'}`);
      
      // Show sample data
      if (data[0]) {
        console.log('   Sample row:', JSON.stringify(data[0], null, 2));
      }
    }
  } catch (err) {
    console.log('❌ Error:', err.message);
  }

  // Check latest migration files for clues
  console.log('\n3️⃣ Checking Migration Files...');
  console.log('   Most recent migrations should contain CV/resume fields');
  console.log('   Check supabase/migrations/ for latest schema changes');
}

checkSchema().catch(console.error);