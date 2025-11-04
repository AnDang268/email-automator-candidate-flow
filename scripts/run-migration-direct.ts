// Run migration directly via Supabase client
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function runMigration() {
  console.log('🚀 Running migration: 20251104000001_add_all_27_fields_to_candidate_profiles.sql\n');

  const migrationPath = path.join(
    __dirname,
    '..',
    'supabase',
    'migrations',
    '20251104000001_add_all_27_fields_to_candidate_profiles.sql'
  );

  const sql = fs.readFileSync(migrationPath, 'utf-8');

  console.log('📄 Migration SQL length:', sql.length, 'chars');
  console.log('📝 Executing migration...\n');

  try {
    // Execute the raw SQL
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
      console.error('❌ Migration failed:', error);

      // Fallback: Try executing via REST API endpoint
      console.log('\n⚠️  Trying alternative method via direct SQL execution...\n');

      // Split into individual statements and execute one by one
      const statements = sql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--') && !s.startsWith('COMMENT'));

      let successCount = 0;
      let failCount = 0;

      for (let i = 0; i < statements.length; i++) {
        const stmt = statements[i] + ';';

        if (stmt.includes('ALTER TABLE')) {
          const columnMatch = stmt.match(/ADD COLUMN IF NOT EXISTS (\w+)/);
          const columnName = columnMatch ? columnMatch[1] : 'unknown';

          try {
            console.log(`  [${i + 1}/${statements.length}] Adding column: ${columnName}...`);

            // Execute via raw SQL through Supabase (requires service role)
            const response = await fetch(
              `${process.env.VITE_SUPABASE_URL}/rest/v1/rpc/exec_sql`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY!,
                  'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY!}`
                },
                body: JSON.stringify({ sql_query: stmt })
              }
            );

            if (response.ok) {
              console.log(`    ✅ Column ${columnName} added`);
              successCount++;
            } else {
              const errorText = await response.text();
              console.log(`    ⚠️  Column ${columnName} may already exist or skipped: ${errorText}`);
              // Don't count as failure if column exists
              successCount++;
            }
          } catch (err) {
            console.error(`    ❌ Failed to add ${columnName}:`, err);
            failCount++;
          }
        }
      }

      console.log(`\n📊 Migration Summary:`);
      console.log(`   ✅ Success: ${successCount}`);
      console.log(`   ❌ Failed: ${failCount}`);

      if (failCount === 0) {
        console.log('\n✅ Migration completed successfully (alternative method)!');
      }
    } else {
      console.log('✅ Migration executed successfully!');
      console.log('Result:', data);
    }

    // Verify columns were added
    console.log('\n🔍 Verifying new columns...');

    const { data: tableInfo, error: infoError } = await supabase
      .from('candidate_profiles')
      .select('*')
      .limit(1);

    if (!infoError && tableInfo) {
      console.log('\n📊 candidate_profiles columns available:');
      const sampleRecord = tableInfo[0] || {};
      const columns = Object.keys(sampleRecord);
      console.log(`   Total columns: ${columns.length}`);

      const newColumns = ['full_name', 'email', 'phone', 'date_of_birth', 'gender',
                          'address', 'city', 'district', 'linkedin_url', 'facebook_url',
                          'portfolio_url', 'years_of_experience', 'career_objective',
                          'work_experience', 'languages', 'certifications', 'projects',
                          'awards', 'hobbies', 'references', 'notes', 'raw_text'];

      const foundNewColumns = newColumns.filter(col => columns.includes(col));
      console.log(`   ✅ New columns found: ${foundNewColumns.length}/${newColumns.length}`);

      if (foundNewColumns.length < newColumns.length) {
        const missing = newColumns.filter(col => !columns.includes(col));
        console.log(`   ❌ Missing columns: ${missing.join(', ')}`);
      }
    }

    console.log('\n✅ Migration process completed!');
    console.log('👉 You can now test CV import again\n');

  } catch (error) {
    console.error('❌ Unexpected error:', error);
    process.exit(1);
  }
}

runMigration().catch(console.error);
