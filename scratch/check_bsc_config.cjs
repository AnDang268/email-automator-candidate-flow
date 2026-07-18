const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: bscConfigs, error } = await supabase
    .from('app_config')
    .select('*')
    .eq('key', 'bsc_kpi_configuration');

  if (error) {
    console.error("Error:", error);
    return;
  }

  if (bscConfigs.length > 0) {
    console.log("Config in DB:", JSON.stringify(bscConfigs[0].value, null, 2));
  } else {
    console.log("No config found in database.");
  }
}

run();
