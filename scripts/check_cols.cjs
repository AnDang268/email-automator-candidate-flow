const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function check() {
  const tables = ['dim_products', 'dim_customers', 'dim_product_groups', 'dim_customer_groups'];
  for (const table of tables) {
    try {
      const { data, error } = await supabase.from(table).select('*').limit(1);
      if (error) {
        console.error(`Error ${table}:`, error.message);
      } else if (data && data.length > 0) {
        console.log(`${table} columns:`, Object.keys(data[0]));
      } else {
        // Try to insert a dummy record or just get column names via RPC if available
        // But select '*' with limit 1 is usually enough to see schema if data exists.
        console.log(`${table}: No data to inspect columns.`);
      }
    } catch (e) {
      console.error(`Catch error ${table}:`, e.message);
    }
  }
}
check();
