// Check what's been imported into database
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzE5OTI5MDQsImV4cCI6MjA0NzU2ODkwNH0.Hld0YMKX2lZrM9RgOKZVagJ9rHWlH6k2Ls_6KT8jJNE';

const supabase = createClient(supabaseUrl, supabaseKey);

const tables = ['contracts', 'basic_assets', 'user_resources', 'network_devices'];

console.log('📊 Checking database import status...\n');

for (const table of tables) {
  const { count, error } = await supabase
    .from(table)
    .select('*', { count: 'exact', head: true });

  if (error) {
    console.log(`❌ ${table}: ERROR - ${error.message}`);
  } else {
    console.log(`✅ ${table}: ${count || 0} records`);

    // Get sample of first 3 records
    if (count > 0) {
      const { data } = await supabase
        .from(table)
        .select('*')
        .limit(3);

      if (data && data.length > 0) {
        console.log(`   Sample: ${JSON.stringify(data[0]).substring(0, 100)}...`);
      }
    }
  }
  console.log('');
}

console.log('📊 Total records in database:', await getTotalCount());

async function getTotalCount() {
  let total = 0;
  for (const table of tables) {
    const { count } = await supabase
      .from(table)
      .select('*', { count: 'exact', head: true });
    total += (count || 0);
  }
  return total;
}