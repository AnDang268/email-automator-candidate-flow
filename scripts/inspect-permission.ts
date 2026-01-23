
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

console.log('URL:', process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL ? 'FOUND' : 'MISSING');
console.log('KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ? 'FOUND' : 'MISSING');

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
    console.error('Missing creds');
    process.exit(1);
}

const sb = createClient(url, key);

async function run() {
    const { data, error } = await sb.from('permissions').select('*').eq('path', 'mobile_scanner');
    if (error) console.error(error);
    else console.log(JSON.stringify(data, null, 2));
}

run();
