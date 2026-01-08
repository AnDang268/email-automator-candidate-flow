
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import * as path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkColumn() {
    console.log('Checking assets table...');
    // Try to select quantity from a dummy query (limit 0)
    const { data, error } = await supabase
        .from('assets')
        .select('quantity')
        .limit(1);

    if (error) {
        console.error('Column missing or error:', error.message);
    } else {
        console.log('✅ Column "quantity" exists!');
    }
}

checkColumn();
