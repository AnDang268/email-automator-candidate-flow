
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing Supabase credentials');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTable() {
    console.log('Checking asset_maintenance_logs table...');

    try {
        const { data, error } = await supabase
            .from('asset_maintenance_logs')
            .select('count', { count: 'exact', head: true });

        if (error) {
            console.error('Error accessing table:', error);
            if (error.code === '42P01') {
                console.log('Table does not exist (42P01)');
            } else if (error.code === '404') { // Sometimes returns 404 for rest endpoint if table missing
                console.log('Table endpoint not found (404)');
            }
        } else {
            console.log('Table exists and is accessible. Row count:', data);
        }
    } catch (err) {
        console.error('Exception:', err);
    }
}

checkTable();
