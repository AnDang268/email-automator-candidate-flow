import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function inspect() {
    console.log('--- Inspecting dim_products (first 10) ---');
    const { data: products, error: pErr } = await supabase
        .from('dim_products')
        .select('sku_code, product_name, group_id')
        .limit(10);
    
    if (pErr) {
        console.error('Error fetching products:', pErr);
    } else {
        console.log(JSON.stringify(products, null, 2));
    }

    console.log('\n--- Inspecting dim_product_groups (first 10) ---');
    const { data: groups, error: gErr } = await supabase
        .from('dim_product_groups')
        .select('group_id, group_name, misa_code')
        .limit(10);
    
    if (gErr) {
        console.error('Error fetching groups:', gErr);
    } else {
        console.log(JSON.stringify(groups, null, 2));
    }
}

inspect();
