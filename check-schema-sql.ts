
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseServiceKey!);

async function checkSchema() {
    console.log('Checking schema via SQL...');
    const { data, error } = await supabase.rpc('exec_sql', {
        sql_query: `
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'user_resources';
    `
    });

    if (error) {
        console.error('SQL Error:', error);
    } else {
        console.log('Columns:', data);
    }
}

checkSchema();
