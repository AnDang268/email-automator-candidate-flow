import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('SUPABASE_URL or SERVICE_ROLE_KEY is missing');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function checkMisaConfig() {
  const { data, error } = await supabase
    .from('app_config')
    .select('key, value, encrypted_value, is_encrypted, data_type, category')
    .like('key', 'MISA_AMIS_%');

  if (error) {
    console.error('Error fetching MISA config:', error);
  } else {
    console.log('MISA configurations:');
    console.table(data);
  }
}

checkMisaConfig();
