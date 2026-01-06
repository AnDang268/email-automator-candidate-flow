
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseServiceKey!);

async function verifyResources() {
    const userId = 'f136136c-4ecc-45c6-ae87-d170991028be'; // From user's previous error log

    console.log(`Checking resources for user_id: ${userId}`);

    const { data, error } = await supabase
        .from('user_resources')
        .select('id, resource_name, resource_type, status, details, created_at')
        .eq('user_id', userId);

    if (error) {
        console.error('Error fetching resources:', error);
    } else {
        console.log(`Found ${data.length} resources:`);
        console.log(JSON.stringify(data, null, 2));
    }
}

verifyResources();
