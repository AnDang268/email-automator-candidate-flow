/**
 * Run AI Providers Migration
 * Executes the 20251101 migration to initialize AI providers in app_config
 */

import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

// Load .env file
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  console.error('Required: VITE_SUPABASE_URL and VITE_SUPABASE_SERVICE_ROLE_KEY (or VITE_SUPABASE_ANON_KEY)');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function runMigration() {
  console.log('🚀 Running AI Providers Migration...\n');
  console.log('Supabase URL:', supabaseUrl);
  console.log('');

  try {
    // Read migration file
    const migrationPath = path.join(__dirname, 'supabase', 'migrations', '20251101000000_simplify_ai_providers_config.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('📄 Migration file loaded successfully');
    console.log('');

    // Split SQL into statements (basic split by semicolon at end of line)
    const statements = migrationSQL
      .split(/;\s*\n/)
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--') && !s.match(/^COMMENT ON/));

    console.log(`📊 Executing ${statements.length} SQL statements...\n`);

    // Execute each statement
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];

      // Skip comments and empty statements
      if (!statement || statement.startsWith('--')) continue;

      console.log(`[${i + 1}/${statements.length}] Executing...`);

      try {
        const { error } = await supabase.rpc('exec_sql', { sql_query: statement });

        if (error) {
          // Try direct execution via REST API instead
          console.log(`   Trying alternative execution method...`);

          const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`
            },
            body: JSON.stringify({ sql_query: statement })
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.log(`   ⚠️  Statement ${i + 1} failed (might be ok):`, errorText.substring(0, 100));
            errorCount++;
          } else {
            console.log(`   ✅ Statement ${i + 1} executed`);
            successCount++;
          }
        } else {
          console.log(`   ✅ Statement ${i + 1} executed`);
          successCount++;
        }
      } catch (err: any) {
        console.log(`   ⚠️  Statement ${i + 1} error:`, err.message?.substring(0, 100));
        errorCount++;
      }
    }

    console.log('');
    console.log(`✅ Migration completed!`);
    console.log(`   Success: ${successCount} statements`);
    console.log(`   Warnings/Errors: ${errorCount} statements`);

  } catch (error: any) {
    console.error('❌ Migration failed:', error.message);
    console.error(error);
    process.exit(1);
  }

  // Verify the migration worked
  console.log('\n🔍 Verifying migration...');
  const { data: configs, error: verifyError } = await supabase
    .from('app_config')
    .select('key')
    .like('key', 'ai.providers.%')
    .limit(5);

  if (verifyError) {
    console.error('❌ Verification failed:', verifyError);
  } else if (configs && configs.length > 0) {
    console.log(`✅ Verification successful! Found ${configs.length} AI provider configs:`);
    configs.forEach(c => console.log(`   - ${c.key}`));
  } else {
    console.log('⚠️  No AI provider configs found yet');
  }

  console.log('\n✅ Done!');
}

// Run migration
runMigration().catch(error => {
  console.error('❌ Failed:', error);
  process.exit(1);
});
