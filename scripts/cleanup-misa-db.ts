import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

const MISA_KEYS = [
  'MISA_AMIS_ACT_APP_ID',
  'MISA_AMIS_ACT_ACCESS_CODE',
  'MISA_AMIS_ACT_ORG_CODE',
  'MISA_AMIS_ACT_BASE_URL'
];

async function cleanup() {
  console.log('--- CLEANING UP MISA CONFIG ---');
  
  // 1. Delete lowercase variants to avoid confusion
  const lowercaseKeys = MISA_KEYS.map(k => k.toLowerCase());
  const { error: delError } = await supabase
    .from('app_config')
    .delete()
    .in('key', lowercaseKeys);
    
  if (delError) console.error('Error deleting lowercase keys:', delError);
  else console.log('Successfully removed lowercase duplicates.');

  // 2. Ensure uppercase keys exist with the best available data
  // (We'll use the values from .env as a starting point if they aren't in DB)
  for (const key of MISA_KEYS) {
     const envVal = process.env[key];
     if (envVal) {
        // If it looks like the access code placeholder, we'll keep it as is for now but flag it
        const isAccessCode = key.includes('ACCESS_CODE');
        
        const { error: upsertErr } = await supabase
          .from('app_config')
          .upsert({
            key: key,
            value: isAccessCode ? null : envVal,
            encrypted_value: isAccessCode ? envVal : null,
            is_encrypted: isAccessCode,
            category: 'misa',
            is_active: true
          }, { onConflict: 'key' });
          
        if (upsertErr) console.error(`Error upserting ${key}:`, upsertErr);
        else console.log(`Ensured ${key} exists in DB.`);
     }
  }
}

cleanup();
