const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: configRows, error } = await supabase
    .from('app_config')
    .select('*')
    .eq('key', 'bsc.kpis.definitions')
    .maybeSingle();

  if (error) {
    console.error("Error:", error);
    return;
  }

  if (configRows) {
    const val = JSON.parse(configRows.value);
    console.log("CTY KPI Definitions in DB:");
    console.log(JSON.stringify(val.CTY, null, 2));
  } else {
    console.log("No config found in database.");
  }
}

run();
