import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function diagnose() {
  console.log('--- Checking app_config for MISA keys ---');
  const { data: configData, error: configError } = await supabase
    .from('app_config')
    .select('*')
    .like('key', 'MISA_AMIS_%');
  
  if (configError) console.error('Config Error:', configError);
  else console.table(configData);

  console.log('\n--- Checking validate_config_value function ---');
  const { data: funcDef, error: funcError } = await supabase.rpc('exec_sql', {
    sql_query: "SELECT pg_get_functiondef('validate_config_value'::regproc) as def;"
  });

  if (funcError) console.error('Function Error:', funcError);
  else console.log(funcDef?.[0]?.def || funcDef);
}

diagnose();
