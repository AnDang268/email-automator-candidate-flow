/**
 * Check which migrations have been run
 */
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkMigrations() {
  console.log('🔍 Checking Applied Migrations\n');

  // Check if schema_migrations table exists
  const { data: migrations, error } = await supabase
    .from('schema_migrations')
    .select('version')
    .order('version', { ascending: false })
    .limit(10);

  if (error) {
    console.log('❌ Error querying schema_migrations:', error.message);
    console.log('\n⚠️  Schema migrations table may not be accessible');
    console.log('This is normal for Supabase - migrations are managed by Supabase CLI');
    return;
  }

  console.log('📊 Recent Migrations (if accessible):');
  if (!migrations || migrations.length === 0) {
    console.log('   No data (this is normal for Supabase)');
  } else {
    migrations.forEach(m => {
      console.log(`   - ${m.version}`);
    });
  }

  console.log('\n💡 For Supabase projects, migrations are applied via:');
  console.log('   1. Supabase Dashboard → SQL Editor');
  console.log('   2. Copy migration file content');
  console.log('   3. Run in SQL Editor');
}

checkMigrations();
