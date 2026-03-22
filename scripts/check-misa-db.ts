import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function checkConfig() {
  const { data, error } = await supabase
    .from('app_config')
    .select('key, value, encrypted_value, is_encrypted')
    .filter('key', 'ilike', 'MISA_AMIS_ACT_%');

  if (error) {
    console.error('Error fetching config:', error);
    return;
  }

  console.log('--- MISA CONFIG IN DB ---');
  data.forEach(item => {
    console.log(`Key: ${item.key}`);
    console.log(`Value: ${item.value}`);
    console.log(`Encrypted Value: ${item.encrypted_value ? (item.encrypted_value.substring(0, 30) + '...') : 'NULL'}`);
    console.log(`Is Encrypted: ${item.is_encrypted}`);
    console.log('---');
  });
}

checkConfig();
