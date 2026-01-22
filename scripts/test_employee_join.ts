
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import * as fs from 'fs';

if (fs.existsSync('.env')) dotenv.config({ path: '.env' });
if (fs.existsSync('.env.local')) dotenv.config({ path: '.env.local', override: true });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl!, supabaseAnonKey!);

async function testFetch() {
    console.log('Testing fetch with employees join...');
    const { data, error } = await supabase
        .from('inventory_ticket_items')
        .select('*, employees(full_name)')
        .limit(1);

    if (error) {
        console.error('❌ Fetch failed:', error.message);
        console.error('Error details:', error);
    } else {
        console.log('✅ Fetch successful!');
        console.log('Data:', data);
    }
}

testFetch();
