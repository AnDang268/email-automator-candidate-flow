import { Pool } from 'pg';
import * as dotenv from 'dotenv';
dotenv.config();

// Usually Supabase provides a direct connection string in SUPABASE_DB_URL or we can guess from URL
const dbUrl = process.env.VITE_SUPABASE_URL
  ? process.env.VITE_SUPABASE_URL.replace('https://', 'postgres://postgres:').replace('.supabase.co', '.supabase.co:5432/postgres')
  : '';

// Instead of pg, let's just make a REST API call to supabase to get a row and see its keys.
import { supabase } from '../src/integrations/supabase/client';

async function checkSchemas() {
  const tables = ['dim_products', 'dim_customers', 'dim_product_groups', 'dim_customer_groups'];

  for (const table of tables) {
    const { data, error } = await supabase
      .from(table as any)
      .select('*')
      .limit(1);

    if (error) {
      console.error(`Error fetching ${table}:`, error);
      continue;
    }

    if (data && data.length > 0) {
      console.log(`\nColumns in ${table}:`, Object.keys(data[0]));
    } else {
      console.log(`\nNo data in ${table} to inspect columns.`);
    }
  }
}

checkSchemas();
