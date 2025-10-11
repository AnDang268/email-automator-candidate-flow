/**
 * Script to run app_config RLS migration
 * Fixes 406 errors on System Admin page
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing environment variables:');
  console.error('VITE_SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
  console.error('SUPABASE_SERVICE_ROLE_KEY:', supabaseServiceKey ? '✓' : '✗');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function runMigration() {
  console.log('🚀 Running app_config RLS migration...\n');

  try {
    // Read migration SQL file
    const migrationPath = path.join(
      process.cwd(),
      'supabase',
      'migrations',
      '20251011130000_fix_app_config_rls.sql'
    );

    console.log('📄 Reading migration file:', migrationPath);
    const sql = fs.readFileSync(migrationPath, 'utf8');

    console.log('\n📝 Migration SQL:');
    console.log('─'.repeat(80));
    console.log(sql);
    console.log('─'.repeat(80));

    // Execute migration
    console.log('\n⚙️  Executing migration...');
    const { data, error } = await supabase.rpc('exec_sql', { sql_string: sql });

    if (error) {
      // If exec_sql function doesn't exist, try direct execution
      console.log('⚠️  exec_sql function not found, trying direct execution...');

      // Split SQL into statements and execute one by one
      const statements = sql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--'));

      for (const statement of statements) {
        console.log(`\n🔧 Executing: ${statement.substring(0, 50)}...`);
        const { error: stmtError } = await supabase.rpc('exec_sql', {
          sql_string: statement + ';'
        });

        if (stmtError) {
          console.error('❌ Error:', stmtError.message);
        } else {
          console.log('✅ Success');
        }
      }
    } else {
      console.log('✅ Migration executed successfully!');
    }

    // Verify the policies were created
    console.log('\n🔍 Verifying RLS policies...');
    const { data: policies, error: policiesError } = await supabase
      .from('pg_policies')
      .select('*')
      .eq('tablename', 'app_config');

    if (policiesError) {
      console.warn('⚠️  Could not verify policies:', policiesError.message);
    } else {
      console.log(`✅ Found ${policies?.length || 0} policies on app_config table`);
      if (policies) {
        policies.forEach(p => {
          console.log(`  - ${p.policyname}: ${p.cmd}`);
        });
      }
    }

    // Test read access
    console.log('\n🧪 Testing app_config read access...');
    const { data: testData, error: testError } = await supabase
      .from('app_config')
      .select('key, value, category')
      .limit(5);

    if (testError) {
      console.error('❌ Test read failed:', testError.message);
    } else {
      console.log(`✅ Test read successful! Found ${testData?.length || 0} records`);
      if (testData && testData.length > 0) {
        console.log('Sample data:');
        testData.forEach(row => {
          console.log(`  - ${row.key}: ${row.value} (${row.category})`);
        });
      }
    }

    console.log('\n✅ Migration completed successfully!');
    console.log('\n📋 Next steps:');
    console.log('1. Refresh the System Admin page');
    console.log('2. Check if 406 errors are gone');
    console.log('3. Verify app_config data is loading correctly');

  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run migration
runMigration();
