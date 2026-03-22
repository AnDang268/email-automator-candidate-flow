import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function run() {
  const { error } = await supabase.rpc('exec_sql', {
    sql_string: `
      ALTER TABLE sale_order_details ADD COLUMN IF NOT EXISTS item_status TEXT;
      ALTER TABLE sale_order_details ADD COLUMN IF NOT EXISTS notes TEXT;
    `
  });
  if (error) {
    if (error.message.includes('function "exec_sql" does not exist')) {
      // Fallback if no exec_sql rpc is available
      console.log('Needs manual column addition or other RPC');
    } else {
      console.error(error);
    }
  } else {
    console.log('Migration successful');
  }
}
run();
