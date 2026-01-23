
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: '.env.local' });

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function run() {
    const { data } = await sb.from('permissions').select('*').eq('path', 'mobile_scanner.view_all');
    console.log('Permission exists:', data && data.length > 0);
    if (data && data.length > 0) console.log(data);
}

run();
