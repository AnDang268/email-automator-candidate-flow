
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function inspectPermissions() {
    console.log('Inspecting permissions for mobile_scanner...');

    const { data, error } = await supabase
        .from('permissions')
        .select('*')
        .ilike('code', 'mobile_scanner%');

    if (error) {
        console.error('Error fetching permissions:', error);
        return;
    }

    console.log('Found permissions:');
    console.table(data);
}

inspectPermissions();
