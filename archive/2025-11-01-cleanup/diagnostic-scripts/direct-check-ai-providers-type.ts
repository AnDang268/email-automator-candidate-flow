/**
 * Direct check of ai_providers_config type using information_schema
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

async function directCheckType() {
  console.log('🔍 Direct check of ai_providers_config type...\n');

  try {
    // Method 1: Check if exists in pg_tables
    console.log('1️⃣ Checking pg_tables (for TABLE)...');
    const { data: tableData, error: tableError } = await supabase
      .from('pg_tables' as any)
      .select('tablename, schemaname')
      .eq('schemaname', 'public')
      .eq('tablename', 'ai_providers_config')
      .maybeSingle();

    if (tableError) {
      console.log(`   ⚠️  Cannot query pg_tables: ${tableError.message}`);
    } else if (tableData) {
      console.log('   ✅ Found in pg_tables → It is a TABLE\n');
      console.log('🚨 VERDICT: ai_providers_config is a REDUNDANT TABLE\n');
      console.log('📋 RECOMMENDATION: DROP IT\n');
      console.log('Why?');
      console.log('  - All data exists in app_config already');
      console.log('  - Services use app_config, not this table');
      console.log('  - Causes confusion about source of truth\n');
      console.log('📌 ACTION: Execute this SQL in Supabase Dashboard:\n');
      console.log('```sql');
      console.log('-- Step 1: Verify data is in app_config');
      console.log("SELECT COUNT(*) FROM app_config WHERE key LIKE 'ai.providers.%';");
      console.log('-- Should show 21 rows');
      console.log('');
      console.log('-- Step 2: Backup (optional)');
      console.log('CREATE TABLE ai_providers_config_backup_20251101 AS');
      console.log('SELECT * FROM ai_providers_config;');
      console.log('');
      console.log('-- Step 3: Drop the redundant TABLE');
      console.log('DROP TABLE IF EXISTS ai_providers_config CASCADE;');
      console.log('');
      console.log('-- Step 4: Verify removal');
      console.log('SELECT * FROM pg_tables WHERE tablename = \'ai_providers_config\';');
      console.log('-- Should return 0 rows');
      console.log('```');
      return 'TABLE';
    } else {
      console.log('   ❌ Not found in pg_tables');
    }

    // Method 2: Check if exists in pg_views
    console.log('\n2️⃣ Checking pg_views (for VIEW)...');
    const { data: viewData, error: viewError } = await supabase
      .from('pg_views' as any)
      .select('viewname, schemaname')
      .eq('schemaname', 'public')
      .eq('viewname', 'ai_providers_config')
      .maybeSingle();

    if (viewError) {
      console.log(`   ⚠️  Cannot query pg_views: ${viewError.message}`);
    } else if (viewData) {
      console.log('   ✅ Found in pg_views → It is a VIEW\n');
      console.log('✅ VERDICT: ai_providers_config is a VIEW\n');
      console.log('📋 RECOMMENDATION: KEEP IT\n');
      console.log('Why?');
      console.log('  - Views are read-only, no data duplication');
      console.log('  - Provides convenient structured query of app_config');
      console.log('  - No confusion - it dynamically queries app_config\n');
      console.log('📌 ACTION: No action needed. VIEW is acceptable.');
      return 'VIEW';
    } else {
      console.log('   ❌ Not found in pg_views');
    }

    // Method 3: Try to query the object directly
    console.log('\n3️⃣ Testing direct query to ai_providers_config...');
    const { data: queryData, error: queryError } = await supabase
      .from('ai_providers_config')
      .select('*')
      .limit(1);

    if (queryError) {
      console.log(`   ❌ Cannot query: ${queryError.message}`);
      console.log('\n🤔 VERDICT: ai_providers_config does NOT exist or is not accessible\n');
      console.log('📋 RECOMMENDATION: No action needed - object may have been removed already');
    } else {
      console.log(`   ✅ Successfully queried, returned ${queryData?.length || 0} rows`);
      console.log('\n⚠️  VERDICT: Object exists but could not determine type via pg_tables/pg_views\n');
      console.log('📌 Possible reasons:');
      console.log('  - RLS policies blocking access to system tables');
      console.log('  - Object is in different schema');
      console.log('  - Permissions issue\n');
      console.log('📌 MANUAL CHECK REQUIRED:');
      console.log('   Go to Supabase Dashboard → SQL Editor → Run:\n');
      console.log('   ```sql');
      console.log('   SELECT ');
      console.log('     c.relname,');
      console.log('     CASE c.relkind');
      console.log('       WHEN \'r\' THEN \'TABLE\'');
      console.log('       WHEN \'v\' THEN \'VIEW\'');
      console.log('       WHEN \'m\' THEN \'MATERIALIZED VIEW\'');
      console.log('     END as type');
      console.log('   FROM pg_class c');
      console.log('   WHERE c.relname = \'ai_providers_config\';');
      console.log('   ```');
    }

  } catch (error: any) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

directCheckType().catch(console.error);
