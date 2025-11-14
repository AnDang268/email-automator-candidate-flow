// Run migration: Add interviewer pool to routing rules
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
  console.log('🚀 Running migration: 20251115000000_add_interviewer_pool_to_routing_rules.sql\n');

  const migrationPath = path.join(
    __dirname,
    '..',
    'supabase',
    'migrations',
    '20251115000000_add_interviewer_pool_to_routing_rules.sql'
  );

  if (!fs.existsSync(migrationPath)) {
    console.error('❌ Migration file not found:', migrationPath);
    process.exit(1);
  }

  const sql = fs.readFileSync(migrationPath, 'utf-8');

  console.log('📄 Migration SQL length:', sql.length, 'chars');
  console.log('📝 Executing migration...\n');

  try {
    // Split into individual statements and execute one by one
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i].trim();

      if (!stmt || stmt.startsWith('--')) continue;

      const stmtWithSemicolon = stmt + ';';

      try {
        // Determine statement type
        let stmtType = 'UNKNOWN';
        if (stmt.includes('ALTER TABLE') && stmt.includes('ADD COLUMN')) {
          const columnMatch = stmt.match(/ADD COLUMN IF NOT EXISTS (\w+)/);
          stmtType = columnMatch ? `ADD COLUMN ${columnMatch[1]}` : 'ADD COLUMN';
        } else if (stmt.includes('COMMENT ON COLUMN')) {
          stmtType = 'COMMENT';
        } else if (stmt.includes('CREATE INDEX')) {
          const indexMatch = stmt.match(/CREATE INDEX IF NOT EXISTS (\w+)/);
          stmtType = indexMatch ? `CREATE INDEX ${indexMatch[1]}` : 'CREATE INDEX';
        }

        console.log(`  [${i + 1}/${statements.length}] ${stmtType}...`);

        // Execute via Supabase RPC
        const { error } = await supabase.rpc('exec_sql', {
          sql_query: stmtWithSemicolon
        });

        if (error) {
          // Check if error is benign (column/index already exists)
          const errorMsg = error.message || '';
          if (errorMsg.includes('already exists') || errorMsg.includes('duplicate')) {
            console.log(`    ⚠️  ${stmtType} already exists (OK)`);
            successCount++;
          } else {
            console.error(`    ❌ Failed:`, error.message);
            failCount++;
          }
        } else {
          console.log(`    ✅ ${stmtType} executed`);
          successCount++;
        }
      } catch (err: any) {
        console.error(`    ❌ Unexpected error:`, err.message);
        failCount++;
      }
    }

    console.log(`\n📊 Migration Summary:`);
    console.log(`   ✅ Success: ${successCount}`);
    console.log(`   ❌ Failed: ${failCount}`);

    if (failCount === 0) {
      console.log('\n✅ Migration completed successfully!');
    } else {
      console.log('\n⚠️  Migration completed with some failures');
    }

    // Verify columns were added
    console.log('\n🔍 Verifying new columns in interview_routing_rules...');

    const { data: tableInfo, error: infoError } = await supabase
      .from('interview_routing_rules')
      .select('*')
      .limit(1);

    if (!infoError && tableInfo && tableInfo.length > 0) {
      const sampleRecord = tableInfo[0];
      const columns = Object.keys(sampleRecord);

      console.log(`   Total columns: ${columns.length}`);

      const newColumns = ['assigned_interviewer_ids', 'auto_select_from_pool'];
      const foundNewColumns = newColumns.filter(col => columns.includes(col));

      console.log(`   ✅ New columns found: ${foundNewColumns.length}/${newColumns.length}`);
      console.log(`   Columns: ${foundNewColumns.join(', ')}`);

      if (foundNewColumns.length < newColumns.length) {
        const missing = newColumns.filter(col => !columns.includes(col));
        console.log(`   ❌ Missing columns: ${missing.join(', ')}`);
      } else {
        console.log('\n🎉 All columns successfully added!');
      }
    } else {
      console.log('   ⚠️  Could not verify (no records in table or error)');
      if (infoError) {
        console.error('   Error:', infoError.message);
      }
    }

    console.log('\n✅ Migration process completed!');
    console.log('👉 You can now test Routing Template Management again\n');

  } catch (error: any) {
    console.error('❌ Unexpected error:', error.message || error);
    process.exit(1);
  }
}

runMigration().catch(console.error);
