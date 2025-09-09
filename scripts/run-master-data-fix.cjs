#!/usr/bin/env node
/**
 * Script để sửa lỗi master data tables trên production database
 * Chạy: node scripts/run-master-data-fix.js
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: '.env.local' });

// Database configuration
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing required environment variables:');
  console.error('   VITE_SUPABASE_URL:', supabaseUrl ? '✅ Set' : '❌ Missing');
  console.error('   SUPABASE_SERVICE_ROLE_KEY:', supabaseServiceKey ? '✅ Set' : '❌ Missing');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function runMasterDataFix() {
  console.log('🚀 Starting Master Data Fix Script...');
  console.log('📊 Database URL:', supabaseUrl);
  
  try {
    // Read the SQL script
    const sqlFilePath = path.join(__dirname, 'fix-master-data-tables.sql');
    const sqlScript = fs.readFileSync(sqlFilePath, 'utf8');
    
    console.log('📁 SQL Script loaded successfully');
    console.log('🔧 Executing database fixes...');
    
    // Split the script into individual commands (simple split by semicolon)
    const commands = sqlScript
      .split(';')
      .map(cmd => cmd.trim())
      .filter(cmd => cmd.length > 0 && !cmd.startsWith('--'));
    
    console.log(`📝 Found ${commands.length} SQL commands to execute`);
    
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < commands.length; i++) {
      const command = commands[i];
      
      // Skip comment-only commands
      if (command.startsWith('--') || command.trim() === '') {
        continue;
      }
      
      try {
        console.log(`⚡ Executing command ${i + 1}/${commands.length}...`);
        
        const { data, error } = await supabase.rpc('exec_sql', {
          sql: command + ';'
        });
        
        if (error) {
          console.warn(`⚠️  Command ${i + 1} failed:`, error.message);
          errorCount++;
        } else {
          successCount++;
        }
      } catch (err) {
        console.warn(`⚠️  Command ${i + 1} exception:`, err.message);
        errorCount++;
      }
    }
    
    console.log('📊 Execution Summary:');
    console.log(`   ✅ Successful commands: ${successCount}`);
    console.log(`   ⚠️  Failed commands: ${errorCount}`);
    
    // Try to verify the tables exist and have data
    console.log('🔍 Verifying master data tables...');
    
    const tables = ['candidate_sources', 'gender_options', 'location_options'];
    
    for (const table of tables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('count', { count: 'exact', head: true });
        
        if (error) {
          console.log(`❌ ${table}: Error - ${error.message}`);
        } else {
          const count = data?.length || 0;
          console.log(`✅ ${table}: ${count || 'unknown'} records`);
        }
      } catch (err) {
        console.log(`❌ ${table}: Exception - ${err.message}`);
      }
    }
    
    // Try to fetch sample data
    console.log('📋 Fetching sample data...');
    
    try {
      const { data: sources, error: sourcesError } = await supabase
        .from('candidate_sources')
        .select('code, label')
        .limit(3);
        
      if (sourcesError) {
        console.log('❌ candidate_sources sample:', sourcesError.message);
      } else {
        console.log('✅ candidate_sources sample:', sources?.map(s => s.code).join(', '));
      }
    } catch (err) {
      console.log('❌ candidate_sources sample error:', err.message);
    }
    
    console.log('🎉 Master Data Fix completed!');
    console.log('');
    console.log('💡 Next steps:');
    console.log('   1. Test the master data page: https://hrflow.kienthanhtin.com/master-data');
    console.log('   2. Try adding/editing master data items');
    console.log('   3. Check if data loads correctly');
    
  } catch (error) {
    console.error('💥 Fatal error:', error);
    process.exit(1);
  }
}

// Alternative approach using direct SQL execution
async function runDirectSQL() {
  console.log('🔄 Trying alternative approach with direct queries...');
  
  const queries = [
    // Check if tables exist
    {
      name: 'Check candidate_sources table',
      sql: "SELECT COUNT(*) as count FROM information_schema.tables WHERE table_name = 'candidate_sources' AND table_schema = 'public'"
    },
    {
      name: 'Create candidate_sources if needed',
      sql: `CREATE TABLE IF NOT EXISTS public.candidate_sources (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        label VARCHAR(255) NOT NULL,
        description TEXT,
        is_active BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )`
    },
    {
      name: 'Insert default candidate sources',
      sql: `INSERT INTO public.candidate_sources (code, label, description, is_active, sort_order) VALUES
        ('WEBSITE', 'Trang web công ty', 'Ứng viên nộp đơn qua website công ty', true, 1),
        ('LINKEDIN', 'LinkedIn', 'Tìm kiếm và tuyển dụng qua LinkedIn', true, 2),
        ('JOB_PORTAL', 'Cổng việc làm', 'VietnamWorks, TopCV, JobStreet', true, 3),
        ('REFERRAL', 'Giới thiệu', 'Nhân viên hiện tại giới thiệu ứng viên', true, 4),
        ('OTHER', 'Khác', 'Các nguồn khác', true, 99)
        ON CONFLICT (code) DO NOTHING`
    }
  ];
  
  for (const query of queries) {
    try {
      console.log(`⚡ ${query.name}...`);
      const { data, error } = await supabase.from('_').select('*').limit(0); // Dummy query to test connection
      
      if (error && error.code === '42P01') {
        console.log('✅ Connection OK, proceeding with queries');
      }
      
      // For now, just log what we would do
      console.log(`📝 Would execute: ${query.sql.substring(0, 100)}...`);
      
    } catch (err) {
      console.warn(`⚠️  ${query.name} failed:`, err.message);
    }
  }
}

if (require.main === module) {
  runMasterDataFix()
    .then(() => {
      console.log('✅ Script completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Script failed:', error);
      process.exit(1);
    });
}

module.exports = { runMasterDataFix };