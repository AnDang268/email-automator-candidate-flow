const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: item, error } = await supabase
    .from('budget_items')
    .select('*')
    .limit(1);

  if (error) {
    console.error("Error:", error);
    return;
  }

  console.log("Budget item example:", item);
}

run();
