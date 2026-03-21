import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env relative to scripts folder
dotenv.config({ path: resolve(__dirname, '../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase URL or Key");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const MISA_CONFIG_DATA = [
  {
    key: 'MISA_AMIS_ACT_APP_ID',
    category: 'misa',
    data_type: 'string',
    value: '04991a48-9138-42a0-93a2-1a529c47f379',
    encrypted_value: null,
    is_encrypted: false,
    is_active: true,
    is_public: false
  },
  {
    key: 'MISA_AMIS_ACT_ACCESS_CODE',
    category: 'misa',
    data_type: 'string',
    value: null,
    encrypted_value: 'dIe3QQpQ6mWBumZyAoYKbIS8zcmfg+uJhqtmly1j+xAm2HbWqDn8dQb+Al+xc4cluMwLZdqeCN9eiPaJGHRssGy8YRw5nxQZop/CVCOS2+jcnTuXzq4XrRD9233iMFzVk+UNMtx+nSLKmOh0ogovywSCFmDqolVainCotUD/Ny+YK9PV6kMGRSOiD7SJZIsOAqi56OJCIIRB077X47Aw0hEoauBlfUYIn/tOu2G1Lo+AyXz8fMNj0YgpcAMfd5eDFgeuVOf9mHeRi2xaTpuksg==',
    is_encrypted: true,
    is_active: true,
    is_public: false
  },
  {
    key: 'MISA_AMIS_ACT_ORG_CODE',
    category: 'misa',
    data_type: 'string',
    value: 'CÔNG TY TNHH KIÊN THÀNH TÍN',
    encrypted_value: null,
    is_encrypted: false,
    is_active: true,
    is_public: false
  },
  {
    key: 'MISA_AMIS_ACT_BASE_URL',
    category: 'misa',
    data_type: 'string',
    value: 'https://actapp.misa.vn',
    encrypted_value: null,
    is_encrypted: false,
    is_active: true,
    is_public: false
  }
];

async function insertMisaConfig() {
  console.log("Checking and inserting MISA configs...");
  
  for (const config of MISA_CONFIG_DATA) {
    const { data: existing, error: fetchErr } = await supabase
      .from('app_config')
      .select('id')
      .eq('key', config.key)
      .maybeSingle();
      
    if (fetchErr) {
      console.error(`Error fetching config ${config.key}:`, fetchErr.message);
      continue;
    }

    if (existing) {
      console.log(`Config ${config.key} already exists, updating...`);
      const { error: updateErr } = await supabase
        .from('app_config')
        .update({
          value: config.value,
          encrypted_value: config.encrypted_value,
          is_encrypted: config.is_encrypted
        })
        .eq('id', existing.id);
        
      if (updateErr) {
         console.error(`Error updating ${config.key}:`, updateErr.message);
      }
    } else {
      console.log(`Config ${config.key} not found, inserting...`);
      const payload = {
        key: config.key,
        category: config.category,
        data_type: config.data_type,
        is_encrypted: config.is_encrypted,
        is_public: config.is_public,
        is_active: config.is_active,
        value: config.value,
        encrypted_value: config.encrypted_value
      };
      
      const { error: insertErr } = await supabase
        .from('app_config')
        .insert([payload]);
        
      if (insertErr) {
         console.error(`Error inserting ${config.key}:`, insertErr.message);
      }
    }
  }
  
  console.log("Finished updating MISA configs.");
}

insertMisaConfig();
