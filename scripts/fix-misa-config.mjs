// Script to fix app_config constraint and seed MISA config
// Run with: node scripts/fix-misa-config.mjs

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  db: { schema: 'public' }
});

const fixSQL = `
-- Step 1: Explicitly drop known restrictive constraints by name
ALTER TABLE public.app_config DROP CONSTRAINT IF EXISTS chk_key_format;
ALTER TABLE public.app_config DROP CONSTRAINT IF EXISTS app_config_key_check;
ALTER TABLE public.app_config DROP CONSTRAINT IF EXISTS app_config_key_format_check;

-- Step 2: Also drop any remaining check constraints that reference the key column pattern
DO $$ 
DECLARE 
    r RECORD;
BEGIN
    FOR r IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.app_config'::regclass
          AND contype = 'c'
          AND (
            pg_get_constraintdef(oid) LIKE '%[a-z0-9%'
            OR pg_get_constraintdef(oid) LIKE '%key%'
          )
    LOOP
        EXECUTE format('ALTER TABLE public.app_config DROP CONSTRAINT IF EXISTS %I', r.conname);
        RAISE NOTICE 'Dropped constraint: %', r.conname;
    END LOOP;
END $$;

-- Step 3: Add new constraint that allows uppercase A-Z too
ALTER TABLE public.app_config 
ADD CONSTRAINT app_config_key_format_check 
CHECK (
    key::text ~ '^[a-zA-Z0-9._]+$'::text 
    AND length(key::text) >= 3 
    AND length(key::text) <= 255
);
`;

async function runFix() {
  console.log('🔧 Applying app_config constraint fix...');
  
  // Use the RPC exec_sql if available, otherwise call via raw API
  const { data, error } = await supabase.rpc('exec_sql', { sql_query: fixSQL });
  
  if (error) {
    console.error('❌ exec_sql RPC failed:', error.message);
    console.log('ℹ️  Trying direct fetch to Supabase SQL API...');
    
    // Try via Supabase management API
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
        'apikey': SERVICE_ROLE_KEY,
      },
      body: JSON.stringify({ sql_query: fixSQL })
    });
    
    if (!resp.ok) {
      console.error('❌ Direct fetch also failed. Please run the SQL manually in Supabase SQL Editor.');
      return;
    }
  } else {
    console.log('✅ Constraint fixed!');
  }

  // Seed MISA config
  console.log('🌱 Seeding MISA config values...');
  
  const misaConfigs = [
    {
      key: 'MISA_AMIS_ACT_APP_ID',
      value: '04991a48-9138-42a0-93a2-1a529c47f379',
      category: 'misa',
      data_type: 'string',
      is_encrypted: false,
      is_public: false,
      is_active: true,
    },
    {
      key: 'MISA_AMIS_ACT_ORG_CODE',
      value: 'CÔNG TY TNHH KIÊN THÀNH TÍN',
      category: 'misa',
      data_type: 'string',
      is_encrypted: false,
      is_public: false,
      is_active: true,
    },
    {
      key: 'MISA_AMIS_ACT_BASE_URL',
      value: 'https://actapp.misa.vn',
      category: 'misa',
      data_type: 'string',
      is_encrypted: false,
      is_public: false,
      is_active: true,
    },
    {
      key: 'MISA_AMIS_ACT_ACCESS_CODE',
      value: null,
      encrypted_value: 'dIe3QQpQ6mWBumZyAoYKbIS8zcmfg+uJhqtmly1j+xAm2HbWqDn8dQb+Al+xc4cluMwLZdqeCN9eiPaJGHRssGy8YRw5nxQZop/CVCOS2+jcnTuXzq4XrRD9233iMFzVk+UNMtx+nSLKmOh0ogovywSCFmDqolVainCotUD/Ny+YK9PV6kMGRSOiD7SJZIsOAqi56OJCIIRB077X47Aw0hEoauBlfUYIn/tOu2G1Lo+AyXz8fMNj0YgpcAMfd5eDFgeuVOf9mHeRi2xaTpuksg==',
      category: 'misa',
      data_type: 'string',
      is_encrypted: true,
      is_public: false,
      is_active: true,
    }
  ];

  const { data: upsertData, error: upsertError } = await supabase
    .from('app_config')
    .upsert(misaConfigs, { onConflict: 'key' });

  if (upsertError) {
    console.error('❌ Failed to seed MISA configs:', upsertError.message);
    console.error('   Details:', JSON.stringify(upsertError, null, 2));
  } else {
    console.log('✅ MISA config values seeded successfully!');
    console.log('   Keys inserted/updated:');
    misaConfigs.forEach(c => console.log('   -', c.key));
  }
}

runFix().catch(console.error);
