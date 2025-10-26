/**
 * Migration Runner: Add Missing AI Prompts & Database Columns
 * Execution: npx tsx scripts/run-migration-20251026.ts
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { join } from 'path';

const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw';

async function runMigration() {
  console.log('🚀 Starting migration: Add Missing AI Prompts & Columns...\n');

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  // Read migration file
  const migrationPath = join(process.cwd(), 'supabase', 'migrations', '20251026000000_add_missing_prompts_and_columns.sql');
  const migrationSQL = readFileSync(migrationPath, 'utf-8');

  // Split SQL by semicolons (naive approach, good enough for this migration)
  const statements = migrationSQL
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  console.log(`📄 Found ${statements.length} SQL statements to execute\n`);

  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < statements.length; i++) {
    const statement = statements[i];

    // Skip comment-only statements
    if (statement.trim().startsWith('--')) continue;

    console.log(`[${i + 1}/${statements.length}] Executing statement...`);

    try {
      const { error } = await supabase.rpc('exec_sql', { sql: statement });

      if (error) {
        // Check if it's a "already exists" error (which we can ignore)
        if (error.message.includes('already exists') ||
            error.message.includes('duplicate key') ||
            error.message.includes('ON CONFLICT')) {
          console.log(`⚠️  Already exists (skipped)\n`);
          successCount++;
        } else {
          console.error(`❌ Error:`, error.message, '\n');
          errorCount++;
        }
      } else {
        console.log(`✅ Success\n`);
        successCount++;
      }
    } catch (err: any) {
      console.error(`❌ Exception:`, err.message, '\n');
      errorCount++;
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log(`✅ Migration completed!`);
  console.log(`   Success: ${successCount}`);
  console.log(`   Errors: ${errorCount}`);
  console.log('='.repeat(60) + '\n');

  // Verify results
  console.log('🔍 Verifying results...\n');

  // Check AI extraction prompts
  const { data: prompts, error: promptsError } = await supabase
    .from('ai_extraction_prompts')
    .select('field_name, display_name, priority')
    .order('priority', { ascending: true });

  if (promptsError) {
    console.error('❌ Failed to verify prompts:', promptsError.message);
  } else {
    console.log(`📋 AI Extraction Prompts (${prompts?.length || 0} total):`);
    prompts?.forEach(p => {
      console.log(`   ${p.priority}. ${p.field_name} - ${p.display_name}`);
    });
  }

  console.log('\n✅ Migration script completed!');
}

runMigration().catch(err => {
  console.error('💥 Migration failed:', err);
  process.exit(1);
});
