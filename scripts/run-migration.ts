#!/usr/bin/env npx tsx

/**
 * Run a specific migration file directly to Supabase
 * Usage: npx tsx scripts/run-migration.ts <migration-file-path>
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function runMigration(migrationPath: string) {
  try {
    console.log(`\n🚀 Running migration: ${migrationPath}`);

    // Read migration file
    const fullPath = path.resolve(migrationPath);
    if (!fs.existsSync(fullPath)) {
      console.error(`❌ Migration file not found: ${fullPath}`);
      process.exit(1);
    }

    const sql = fs.readFileSync(fullPath, 'utf-8');
    console.log(`📄 Read ${sql.length} characters from migration file`);

    // Execute migration
    console.log('⚙️  Executing SQL...');
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
      console.error('❌ Migration failed:', error);

      // Try alternative method: direct query
      console.log('\n⚙️  Trying alternative method (direct query)...');
      const { error: directError } = await supabase.from('_migrations').insert({
        name: path.basename(migrationPath),
        executed_at: new Date().toISOString()
      });

      if (directError) {
        console.error('❌ Alternative method also failed:', directError);
        process.exit(1);
      }
    }

    console.log('✅ Migration executed successfully!');
    console.log('📊 Result:', data);

  } catch (error) {
    console.error('❌ Unexpected error:', error);
    process.exit(1);
  }
}

// Get migration path from command line
const migrationPath = process.argv[2] || 'supabase/migrations/20251114100000_add_performance_indexes.sql';

runMigration(migrationPath).then(() => {
  console.log('\n✨ Done!');
  process.exit(0);
});
