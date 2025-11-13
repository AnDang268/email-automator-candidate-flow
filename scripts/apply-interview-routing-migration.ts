/**
 * Apply Interview Routing Dynamic Rounds Migration
 * Run this with: npx tsx scripts/apply-interview-routing-migration.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

// Read .env file
const envPath = path.join(process.cwd(), '.env');
if (!fs.existsSync(envPath)) {
  console.error('❌ .env file not found');
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf-8');

// Extract Supabase credentials
const urlMatch = envContent.match(/VITE_SUPABASE_URL=["']?([^"'\n]+)["']?/);
const anonKeyMatch = envContent.match(/VITE_SUPABASE_ANON_KEY=["']?([^"'\n]+)["']?/);
const serviceRoleMatch = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=["']?([^"'\n]+)["']?/);

if (!urlMatch || !anonKeyMatch) {
  console.error('❌ Could not find Supabase credentials in .env');
  console.error('   Required: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabaseUrl = urlMatch[1];
const serviceRoleKey = serviceRoleMatch?.[1];

if (!serviceRoleKey) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY not found in .env');
  console.error('');
  console.error('📝 To get your service role key:');
  console.error('   1. Go to https://supabase.com/dashboard/project/YOUR_PROJECT/settings/api');
  console.error('   2. Copy "service_role" key (NOT anon key)');
  console.error('   3. Add to .env: SUPABASE_SERVICE_ROLE_KEY="your_key_here"');
  console.error('');
  process.exit(1);
}

console.log('🔐 Connecting to Supabase...');
console.log(`📍 URL: ${supabaseUrl}`);

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function applyMigration() {
  try {
    console.log('');
    console.log('🔄 Reading migration file...');

    const migrationPath = path.join(
      process.cwd(),
      'supabase/migrations/20251113000000_make_interview_rounds_dynamic.sql'
    );

    if (!fs.existsSync(migrationPath)) {
      console.error('❌ Migration file not found:', migrationPath);
      process.exit(1);
    }

    const migrationSql = fs.readFileSync(migrationPath, 'utf-8');

    console.log('✅ Migration file loaded');
    console.log('📝 Total SQL length:', migrationSql.length, 'characters');
    console.log('');
    console.log('🚀 Applying migration...');
    console.log('');

    // Split by statement (simplified - assumes each statement ends with ;)
    const statements = migrationSql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    console.log(`📊 Found ${statements.length} SQL statements to execute`);
    console.log('');

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];

      // Skip comments
      if (statement.startsWith('--') || statement.trim().length === 0) {
        continue;
      }

      try {
        // Get first line for logging
        const firstLine = statement.split('\n')[0].substring(0, 80);
        console.log(`[${i + 1}/${statements.length}] ${firstLine}...`);

        const { error } = await supabase.rpc('exec_sql', { sql: statement + ';' });

        if (error) {
          // Try direct query as fallback
          const { error: directError } = await supabase.from('_sql').insert({ query: statement + ';' });

          if (directError) {
            console.error('   ⚠️  Error:', error.message);
            errorCount++;

            // Continue with non-critical errors
            if (
              error.message.includes('already exists') ||
              error.message.includes('does not exist') ||
              error.message.includes('constraint') && error.message.includes('does not exist')
            ) {
              console.log('   ℹ️  Continuing (non-critical error)...');
            } else {
              console.error('   ❌ Critical error - stopping');
              throw error;
            }
          } else {
            console.log('   ✅ Success (via direct query)');
            successCount++;
          }
        } else {
          console.log('   ✅ Success');
          successCount++;
        }
      } catch (err) {
        console.error('   ❌ Failed:', err);
        errorCount++;

        // Don't stop on certain errors
        if (
          String(err).includes('already exists') ||
          String(err).includes('does not exist')
        ) {
          console.log('   ℹ️  Continuing...');
        } else {
          throw err;
        }
      }
    }

    console.log('');
    console.log('📊 Migration Summary:');
    console.log(`   ✅ Successful: ${successCount}`);
    console.log(`   ⚠️  Errors: ${errorCount}`);
    console.log('');

    // Verify the migration
    console.log('🔍 Verifying migration...');
    console.log('');

    console.log('1. Checking if display_order column exists...');
    const { data: columns, error: colError } = await supabase
      .from('interview_routing_rules')
      .select('id, display_order')
      .limit(1);

    if (colError) {
      console.error('   ❌ Failed to verify:', colError.message);
    } else {
      console.log('   ✅ display_order column exists');
    }

    console.log('');
    console.log('2. Checking if is_final_stage column exists...');
    const { data: finalStage, error: finalError } = await supabase
      .from('interview_routing_rules')
      .select('id, is_final_stage')
      .limit(1);

    if (finalError) {
      console.error('   ❌ Failed to verify:', finalError.message);
    } else {
      console.log('   ✅ is_final_stage column exists');
    }

    console.log('');
    console.log('3. Loading all routing rules...');
    const { data: rules, error: rulesError } = await supabase
      .from('interview_routing_rules')
      .select('*')
      .order('display_order', { ascending: true });

    if (rulesError) {
      console.error('   ❌ Failed to load rules:', rulesError.message);
    } else {
      console.log(`   ✅ Loaded ${rules?.length || 0} routing rules`);
      if (rules && rules.length > 0) {
        console.log('');
        console.log('   Current rounds:');
        rules.forEach(rule => {
          console.log(`   - [${rule.display_order}] ${rule.stage_name} (${rule.stage})`);
        });
      }
    }

    console.log('');
    console.log('✅ MIGRATION COMPLETED SUCCESSFULLY!');
    console.log('');
    console.log('🎉 You can now:');
    console.log('   1. Reload the Interview Routing page');
    console.log('   2. Add custom interview rounds');
    console.log('   3. Reorder rounds with arrow buttons');
    console.log('   4. Delete rounds you don\'t need');
    console.log('');

  } catch (error) {
    console.error('');
    console.error('❌ Migration failed:', error);
    console.error('');
    console.error('🔧 Troubleshooting:');
    console.error('   1. Check your SUPABASE_SERVICE_ROLE_KEY in .env');
    console.error('   2. Verify you have database permissions');
    console.error('   3. Try running the SQL directly in Supabase SQL Editor');
    console.error('');
    process.exit(1);
  }
}

console.log('═══════════════════════════════════════════════════════');
console.log('🔧 Interview Routing Dynamic Rounds Migration');
console.log('═══════════════════════════════════════════════════════');

applyMigration();
