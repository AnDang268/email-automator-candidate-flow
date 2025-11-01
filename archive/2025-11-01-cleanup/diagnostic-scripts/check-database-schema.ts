/**
 * Check actual database schema (tables, columns)
 * NO reliance on migrations
 */

import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function checkDatabaseSchema() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('🗄️  DATABASE SCHEMA CHECK');
  console.log('═══════════════════════════════════════════════════════════\n');

  // Get all tables in public schema
  const { data: tables, error: tablesError } = await supabase
    .from('information_schema.tables')
    .select('table_name')
    .eq('table_schema', 'public')
    .order('table_name');

  if (tablesError) {
    console.log('⚠️  Cannot query information_schema.tables');
    console.log('   Will check specific tables directly...\n');
  } else {
    console.log(`📊 Found ${tables?.length || 0} tables in public schema\n`);
  }

  // Check specific tables
  const tablesToCheck = [
    'app_config',
    'ai_mapping_config',
    'ai_providers_config',
    'ocr_provider_configs',
    'ocr_instance_configs',
    'candidates',
    'email_templates'
  ];

  for (const tableName of tablesToCheck) {
    console.log(`\n🔍 Checking table: ${tableName}`);
    console.log('─'.repeat(60));

    // Try to get columns by querying the table with limit 0
    const { data, error, count } = await supabase
      .from(tableName)
      .select('*', { count: 'exact', head: true });

    if (error) {
      if (error.message.includes('does not exist')) {
        console.log(`   ❌ Table NOT FOUND in database`);
      } else {
        console.log(`   ❌ Error: ${error.message}`);
      }
    } else {
      console.log(`   ✅ Table EXISTS`);
      console.log(`   📊 Row count: ${count || 0}`);

      // Get first row to see columns
      const { data: sample, error: sampleError } = await supabase
        .from(tableName)
        .select('*')
        .limit(1);

      if (!sampleError && sample && sample.length > 0) {
        const columns = Object.keys(sample[0]);
        console.log(`   📋 Columns (${columns.length}):`);
        columns.forEach(col => {
          const value = sample[0][col];
          const type = typeof value;
          console.log(`      - ${col} (${type})`);
        });
      } else {
        // Table exists but empty - try to get column names differently
        console.log(`   ℹ️  Table is empty, cannot infer columns`);
      }
    }
  }

  console.log('\n═══════════════════════════════════════════════════════════');
}

checkDatabaseSchema()
  .then(() => {
    console.log('\n✅ Schema check complete!\n');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Schema check failed:', error);
    process.exit(1);
  });
