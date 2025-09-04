#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

console.log('🔍 Database Review Script');
console.log('📡 Connecting to:', supabaseUrl);

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function reviewDatabase() {
  try {
    console.log('\n📊 === SUPABASE DATABASE REVIEW ===\n');
    
    // Test connection
    console.log('1️⃣ Testing database connection...');
    const { data: healthCheck, error: healthError } = await supabase
      .from('profiles')
      .select('count')
      .limit(1);
    
    if (healthError) {
      console.log('❌ Connection failed:', healthError.message);
      console.log('🔍 Trying to inspect available tables...');
      
      // Try to get schema information via RPC if available
      const { data: rpcCheck, error: rpcError } = await supabase.rpc('version');
      if (!rpcError) {
        console.log('✅ RPC connection works');
      } else {
        console.log('⚠️ RPC failed:', rpcError.message);
      }
    } else {
      console.log('✅ Database connection successful');
    }

    // Check key tables for asset management
    console.log('\n2️⃣ Checking Asset Management Tables...');
    const assetTables = ['assets', 'asset_import_batches', 'maintenance_records', 'warranty_claims'];
    
    for (const table of assetTables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('*', { count: 'exact' })
          .limit(1);
        
        if (error) {
          if (error.code === '42P01') {
            console.log(`❌ ${table}: Table does not exist`);
          } else {
            console.log(`⚠️ ${table}: ${error.message}`);
          }
        } else {
          console.log(`✅ ${table}: Table exists`);
          // Get count
          const { count } = await supabase
            .from(table)
            .select('*', { count: 'exact', head: true });
          console.log(`   📊 Records: ${count || 0}`);
        }
      } catch (err) {
        console.log(`❌ ${table}: ${err.message}`);
      }
    }

    // Check email and voting related tables  
    console.log('\n3️⃣ Checking Email & Voting System Tables...');
    const emailTables = ['candidates', 'email_templates', 'email_configs', 'votes', 'voting_sessions'];
    
    for (const table of emailTables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('*', { count: 'exact' })
          .limit(1);
        
        if (error) {
          if (error.code === '42P01') {
            console.log(`❌ ${table}: Table does not exist`);
          } else {
            console.log(`⚠️ ${table}: ${error.message}`);
          }
        } else {
          console.log(`✅ ${table}: Table exists`);
          const { count } = await supabase
            .from(table)
            .select('*', { count: 'exact', head: true });
          console.log(`   📊 Records: ${count || 0}`);
        }
      } catch (err) {
        console.log(`❌ ${table}: ${err.message}`);
      }
    }

    // Check configuration tables
    console.log('\n4️⃣ Checking Configuration Tables...');
    const configTables = ['app_config', 'profiles', 'candidate_sources'];
    
    for (const table of configTables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('*', { count: 'exact' })
          .limit(1);
        
        if (error) {
          if (error.code === '42P01') {
            console.log(`❌ ${table}: Table does not exist`);
          } else {
            console.log(`⚠️ ${table}: ${error.message}`);
          }
        } else {
          console.log(`✅ ${table}: Table exists`);
          const { count } = await supabase
            .from(table)
            .select('*', { count: 'exact', head: true });
          console.log(`   📊 Records: ${count || 0}`);
          
          // Sample data for app_config
          if (table === 'app_config' && count > 0) {
            const { data: sampleConfig } = await supabase
              .from('app_config')
              .select('key, category, is_active')
              .limit(5);
            console.log(`   📋 Sample configs:`, sampleConfig?.map(c => c.key).join(', '));
          }
        }
      } catch (err) {
        console.log(`❌ ${table}: ${err.message}`);
      }
    }

    // Check Edge Functions
    console.log('\n5️⃣ Testing Edge Functions...');
    try {
      const { data, error } = await supabase.functions.invoke('hello', {
        body: { test: true }
      });
      
      if (error) {
        console.log('⚠️ Edge Functions test failed:', error.message);
      } else {
        console.log('✅ Edge Functions are accessible');
      }
    } catch (err) {
      console.log('⚠️ Edge Functions error:', err.message);
    }

    // Check available RPC functions
    console.log('\n6️⃣ Checking Database Functions...');
    try {
      // Test some common RPC functions
      const rpcFunctions = [
        'get_email_config',
        'get_webhook_config',
        'get_candidate_stats',
        'get_voting_results'
      ];
      
      for (const func of rpcFunctions) {
        try {
          const { error } = await supabase.rpc(func, { test_param: 'test' });
          if (error) {
            if (error.code === '42883') {
              console.log(`❌ ${func}: Function does not exist`);
            } else {
              console.log(`✅ ${func}: Function exists (${error.message})`);
            }
          } else {
            console.log(`✅ ${func}: Function exists and callable`);
          }
        } catch (err) {
          console.log(`❌ ${func}: ${err.message}`);
        }
      }
    } catch (err) {
      console.log('❌ RPC test failed:', err.message);
    }

    console.log('\n🎉 Database review completed!');
    
  } catch (error) {
    console.error('❌ Database review failed:', error);
  }
}

reviewDatabase();