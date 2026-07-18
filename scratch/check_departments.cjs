const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || '', 
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || ''
);

async function main() {
  const { data: depts, error } = await supabase
    .from('departments')
    .select('*');

  if (error) {
    console.error("Error fetching departments:", error);
    return;
  }

  console.log("Departments list:");
  console.log(JSON.stringify(depts, null, 2));
}

main();
