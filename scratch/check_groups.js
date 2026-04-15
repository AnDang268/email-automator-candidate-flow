import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function check() {
    const { count, error } = await supabase
        .from('dim_products')
        .select('*', { count: 'exact', head: true })
        .not('group_id', 'is', null);

    if (error) console.error(error);
    else console.log(`Products with group_id: ${count}`);

    const { data: samples } = await supabase
        .from('dim_products')
        .select('sku_code, product_name, group_id')
        .not('group_id', 'is', null)
        .limit(5);
    
    console.log('Samples:', samples);
}

check();
