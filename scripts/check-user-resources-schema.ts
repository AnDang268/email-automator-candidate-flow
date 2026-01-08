
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
const envPath = path.resolve(process.cwd(), '.env');
const envLocalPath = path.resolve(process.cwd(), '.env.local');

console.log('Loading env from:', envLocalPath);
dotenv.config({ path: envLocalPath });
if (!process.env.VITE_SUPABASE_URL) {
    console.log('Falling back to .env:', envPath);
    dotenv.config({ path: envPath });
}

console.log('Supabase URL found:', !!(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL));
console.log('Supabase Key found:', !!(process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY));

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ Missing Supabase URL or Anon Key. Please check your .env or .env.local file.');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSchema() {
    console.log('Checking user_resources table schema...');

    // Try to select the specific new column
    const { data, error } = await supabase
        .from('user_resources')
        .select('id, quantity')
        .limit(1);

    if (error) {
        console.error('❌ Error selecting quantity column:', error.message);
        if (error.code === 'PGRST301' || error.message.includes('does not exist')) {
            console.log('⚠️ It seems the "quantity" column does NOT exist on "user_resources" table.');
            console.log('Please run the migration "supabase/migrations/20260108000002_add_quantity_to_assets.sql" again.');
        }
    } else {
        console.log('✅ "quantity" column exists on "user_resources" table.');
        console.log('Sample data:', data);
    }
}

checkSchema();
