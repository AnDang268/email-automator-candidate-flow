import { Pool } from 'pg';
import * as dotenv from 'dotenv';
dotenv.config();

// Usually Supabase provides a direct connection string in SUPABASE_DB_URL or we can guess from URL
const dbUrl = process.env.VITE_SUPABASE_URL 
  ? process.env.VITE_SUPABASE_URL.replace('https://', 'postgres://postgres:').replace('.supabase.co', '.supabase.co:5432/postgres')
  : '';

// Instead of pg, let's just make a REST API call to supabase to get a row and see its keys.
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function check() {
  const { data, error } = await supabase.from('sale_order_details').select('*').limit(1);
  if (error) console.error(error);
  else {
    console.log('Columns in sale_order_details:', data && data.length ? Object.keys(data[0]) : 'No data');
  }
}
check();
