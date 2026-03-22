// Diagnostic: check constraints on app_config and try dropping chk_key_format
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://gfsokdunlgahmjdarwaf.supabase.co';
const SRK = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw';
const sb = createClient(SUPABASE_URL, SRK);

// 1. List all constraints
const { data: c, error: ce } = await sb.rpc('exec_sql', {
  sql_query: `SELECT conname, contype, pg_get_constraintdef(oid) as def FROM pg_constraint WHERE conrelid = 'public.app_config'::regclass ORDER BY contype, conname;`
});
console.log('All constraints:', JSON.stringify({ data: c, error: ce }, null, 2));

// 2. Try direct DROP
const { data: d2, error: e2 } = await sb.rpc('exec_sql', {
  sql_query: `ALTER TABLE public.app_config DROP CONSTRAINT IF EXISTS chk_key_format;`
});
console.log('DROP result:', JSON.stringify({ data: d2, error: e2 }, null, 2));

// 3. Check if still there
const { data: c2, error: ce2 } = await sb.rpc('exec_sql', {
  sql_query: `SELECT conname FROM pg_constraint WHERE conrelid = 'public.app_config'::regclass AND conname = 'chk_key_format';`
});
console.log('After drop check:', JSON.stringify({ data: c2, error: ce2 }, null, 2));
