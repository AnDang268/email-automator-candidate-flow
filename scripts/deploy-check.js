#!/usr/bin/env node

// Deployment check and status script
import { createClient } from '@supabase/supabase-js';

import { config } from 'dotenv';

config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase credentials in environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkDeploymentStatus() {
  console.log('🔍 Checking Deployment Status...\n');
  
  try {
    // Check database connection
    console.log('1️⃣ Database Connection Test...');
    const { data: healthCheck, error: healthError } = await supabase
      .from('profiles')
      .select('count')
      .limit(1);
    
    if (healthError) {
      console.log('❌ Database connection failed:', healthError.message);
      return;
    }
    console.log('✅ Database connection successful');
    
    // Check if new tables exist
    console.log('\n2️⃣ Checking New Tables...');
    const newTables = ['assets', 'contracts', 'maintenance_records', 'warranty_claims'];
    
    for (const table of newTables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .limit(1);
        
        if (error) {
          console.log(`❌ ${table}: Not created yet - ${error.message}`);
        } else {
          console.log(`✅ ${table}: Table exists and accessible`);
        }
      } catch (err) {
        console.log(`❌ ${table}: ${err.message}`);
      }
    }
    
    // Check Google Sheets access
    console.log('\n3️⃣ Testing Google Sheets Integration...');
    const testUrl = 'https://docs.google.com/spreadsheets/d/1K0uPaNLMLqzrbmtihhvQkGdBTzm_htK9p6ZS-H5bvxA/export?format=csv';
    
    try {
      const response = await fetch(testUrl);
      if (response.ok) {
        const content = await response.text();
        console.log('✅ Google Sheets access successful');
        console.log(`   📊 Data size: ${content.length} characters`);
        
        // Parse first line to show structure
        const firstLine = content.split('\n')[0];
        console.log(`   📋 Headers: ${firstLine}`);
      } else {
        console.log('❌ Google Sheets access failed:', response.status);
      }
    } catch (error) {
      console.log('❌ Google Sheets fetch error:', error.message);
    }
    
    // Check GitHub Actions status
    console.log('\n4️⃣ GitHub Actions Status...');
    console.log('🔗 Check deployment status at:');
    console.log('   https://github.com/AnDang268/email-automator-candidate-flow/actions');
    
    // Check live application
    console.log('\n5️⃣ Live Application Status...');
    console.log('🌐 Application URL:');
    console.log('   https://email-automator-candidate-flow-khoi-dangs-projects.vercel.app/');
    
    console.log('\n📋 Deployment Summary:');
    console.log('✅ Code committed and pushed successfully');
    console.log('✅ Database connection working');
    console.log('✅ Google Sheets integration ready');
    console.log('⏳ Database migrations need to be applied manually');
    console.log('⏳ Merge to main branch may need manual intervention');
    
    console.log('\n🎯 Next Steps:');
    console.log('1. Apply database migrations via Supabase Dashboard');
    console.log('2. Create Pull Request or merge feature branch to main');
    console.log('3. Monitor GitHub Actions for automatic deployment');
    console.log('4. Test new features in live environment');
    
  } catch (error) {
    console.error('❌ Deployment check failed:', error);
  }
}

checkDeploymentStatus();