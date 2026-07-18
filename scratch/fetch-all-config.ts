import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL || '', process.env.SUPABASE_SERVICE_ROLE_KEY || '');

async function run() {
  const { data, error } = await supabase
    .from('app_config')
    .select('*');

  if (error) {
    console.error('Error fetching app_config:', error);
    return;
  }

  console.log('=== app_config rows ===');
  data.forEach(row => {
    console.log(`Key: ${row.key}`);
    try {
      const parsed = JSON.parse(row.value);
      console.log(`Value (JSON): ${JSON.stringify(parsed, null, 2)}`);
    } catch {
      console.log(`Value (Raw String): ${row.value}`);
    }
    console.log('------------------------');
  });
}

run();
