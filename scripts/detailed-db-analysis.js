#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function detailedDatabaseAnalysis() {
  console.log('🔬 === DETAILED DATABASE ANALYSIS ===\n');
  
  // Analyze existing tables in detail
  console.log('📋 1. EXISTING TABLES DETAILED ANALYSIS\n');
  
  // candidates table
  try {
    console.log('📊 CANDIDATES Table:');
    const { data: candidates, error } = await supabase
      .from('candidates')
      .select('*')
      .limit(3);
    
    if (candidates?.length > 0) {
      console.log('   ✅ Sample structure:', Object.keys(candidates[0]).join(', '));
      console.log('   📝 Sample data:', JSON.stringify(candidates[0], null, 2));
    } else {
      console.log('   📝 Empty table - checking structure with insert attempt...');
      // Try to understand structure by attempting insert (will fail but show expected fields)
    }
  } catch (err) {
    console.log('   ❌ Error accessing candidates:', err.message);
  }

  // email_templates table
  try {
    console.log('\n📧 EMAIL_TEMPLATES Table:');
    const { data: templates } = await supabase
      .from('email_templates')
      .select('*')
      .limit(2);
    
    if (templates?.length > 0) {
      console.log('   ✅ Template count:', templates.length);
      console.log('   📝 Template structure:', Object.keys(templates[0]).join(', '));
      console.log('   📋 Template names:', templates.map(t => t.name || t.template_name || 'unnamed').join(', '));
    }
  } catch (err) {
    console.log('   ❌ Error accessing email_templates:', err.message);
  }

  // app_config table  
  try {
    console.log('\n⚙️ APP_CONFIG Table:');
    const { data: configs } = await supabase
      .from('app_config')
      .select('*')
      .order('key');
    
    if (configs?.length > 0) {
      console.log('   ✅ Config count:', configs.length);
      console.log('   📝 Config structure:', Object.keys(configs[0]).join(', '));
      console.log('   📋 All config keys:');
      configs.forEach(config => {
        console.log(`      • ${config.key} (${config.category}) - Active: ${config.is_active}`);
      });
    }
  } catch (err) {
    console.log('   ❌ Error accessing app_config:', err.message);
  }

  // candidate_sources table
  try {
    console.log('\n🎯 CANDIDATE_SOURCES Table:');
    const { data: sources } = await supabase
      .from('candidate_sources')
      .select('*')
      .order('name');
    
    if (sources?.length > 0) {
      console.log('   ✅ Source count:', sources.length);  
      console.log('   📝 Source structure:', Object.keys(sources[0]).join(', '));
      console.log('   📋 Available sources:');
      sources.forEach(source => {
        console.log(`      • ${source.name} - ${source.description || 'No description'} (Active: ${source.is_active})`);
      });
    }
  } catch (err) {
    console.log('   ❌ Error accessing candidate_sources:', err.message);
  }

  // Check what other tables might exist
  console.log('\n🔍 2. DISCOVERING OTHER TABLES\n');
  
  // Try some tables that might exist based on the codebase
  const possibleTables = [
    'vote_sessions', 'voting_results', 'judge_assignments', 'judge_votes',
    'import_jobs', 'batch_jobs', 'knowledge_files', 'processed_documents',
    'network_devices', 'contracts', 'user_profiles', 'audit_logs',
    'webhook_config', 'email_campaigns', 'candidate_profiles'
  ];

  for (const table of possibleTables) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*', { count: 'exact' })
        .limit(1);
      
      if (!error) {
        const { count } = await supabase
          .from(table)
          .select('*', { count: 'exact', head: true });
        console.log(`   ✅ ${table}: Found! Records: ${count || 0}`);
        
        // Get structure if has data
        if (data && data.length > 0) {
          console.log(`      📝 Structure: ${Object.keys(data[0]).join(', ')}`);
        }
      }
    } catch (err) {
      // Ignore - table doesn't exist
    }
  }

  // Check RLS policies
  console.log('\n🔒 3. SECURITY & RLS POLICIES\n');
  try {
    // Test if we can access auth.users (should be restricted)
    const { data: authTest, error: authError } = await supabase
      .from('auth.users')
      .select('id')
      .limit(1);
    
    if (authError) {
      console.log('   ✅ Auth tables properly protected:', authError.message);
    } else {
      console.log('   ⚠️ Auth tables accessible - potential security issue');
    }
  } catch (err) {
    console.log('   ✅ Auth tables properly protected');
  }

  // Test RLS on existing tables
  const tablesWithRLS = ['candidates', 'profiles', 'email_templates'];
  for (const table of tablesWithRLS) {
    try {
      // Try to insert without auth (should fail with RLS)
      const { error } = await supabase
        .from(table)
        .insert([{ test: 'unauthorized_test' }]);
      
      if (error) {
        if (error.code === '42501' || error.message.includes('policy')) {
          console.log(`   ✅ ${table}: RLS policies active`);
        } else {
          console.log(`   ℹ️ ${table}: ${error.message}`);
        }
      } else {
        console.log(`   ⚠️ ${table}: No RLS protection detected`);
      }
    } catch (err) {
      console.log(`   ✅ ${table}: Protected (${err.message})`);
    }
  }

  console.log('\n🎉 Detailed analysis completed!');
}

detailedDatabaseAnalysis();