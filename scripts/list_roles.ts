
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing credentials');
    console.log('URL:', supabaseUrl);
    console.log('KEY:', supabaseServiceKey ? '***' : 'missing');
    process.exit(1);
}

const sb = createClient(supabaseUrl, supabaseServiceKey);

async function run() {
    const { data, error } = await sb.from('roles').select('code');
    if (error) console.error(error);
    else console.log(data?.map(r => r.code).join(', '));
}

run();
