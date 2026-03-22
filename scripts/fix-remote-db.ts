import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function fixRemoteDb() {
  console.log('Fixing MISA config in remote database...');

  // 1. Fetch current config
  const { data: configs, error: fetchError } = await supabase
    .from('app_config')
    .select('*')
    .filter('key', 'ilike', 'MISA_AMIS_ACT_%');

  if (fetchError) {
    console.error('Error fetching config:', fetchError);
    return;
  }

  for (const config of configs) {
    let updateData: any = {};
    let needsUpdate = false;

    // If it's MISA_AMIS_ACT_ACCESS_CODE and it's marked as encrypted but we have the value in encrypted_value
    if (config.key === 'MISA_AMIS_ACT_ACCESS_CODE') {
      if (config.is_encrypted || !config.value) {
        const actualValue = config.value || config.encrypted_value;
        if (actualValue) {
          updateData = {
            value: actualValue,
            encrypted_value: null,
            is_encrypted: false
          };
          needsUpdate = true;
          console.log(`Setting ${config.key} to plain text value.`);
        }
      }
    } else if (config.is_encrypted) {
      // For other MISA keys, also convert to plain text if possible
      if (config.value || config.encrypted_value) {
        updateData = {
          value: config.value || config.encrypted_value,
          encrypted_value: null,
          is_encrypted: false
        };
        needsUpdate = true;
        console.log(`Setting ${config.key} to plain text value.`);
      }
    }

    if (needsUpdate) {
      const { error: updateError } = await supabase
        .from('app_config')
        .update(updateData)
        .eq('id', config.id);
      
      if (updateError) {
        console.error(`Error updating ${config.key}:`, updateError);
      } else {
        console.log(`Successfully updated ${config.key}`);
      }
    }
  }

  console.log('Done!');
}

fixRemoteDb();
