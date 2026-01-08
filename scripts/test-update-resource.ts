
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
const envLocalPath = path.resolve(process.cwd(), '.env.local');
const envPath = path.resolve(process.cwd(), '.env');

dotenv.config({ path: envLocalPath });
if (!process.env.VITE_SUPABASE_URL) {
    dotenv.config({ path: envPath });
}

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ Missing Supabase URL or Anon Key');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testUpdate() {
    const resourceId = 'f136136c-4ecc-45c6-ae87-d170991028be'; // ID from user screenshot

    console.log(`Attempting to update resource ${resourceId} quantity to 10...`);

    const payload = {
        quantity: 10,
        updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
        .from('user_resources')
        .update(payload)
        .eq('id', resourceId)
        .select();

    if (error) {
        console.error('❌ Update Failed:', error);
        console.error('Error Details:', JSON.stringify(error, null, 2));
    } else {
        console.log('✅ Update Successful:', data);
    }
}

testUpdate();
