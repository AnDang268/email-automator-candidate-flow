const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkCompanies() {
  const { data, error } = await supabase.from("company_info").select("*");

  if (error) {
    console.error("Error fetching companies:", error);
    process.exit(1);
  }

  console.log("--- Company Info Rows ---");
  data.forEach((c) => {
    console.log({
      id: c.id,
      company_name: c.company_name,
      company_logo_url: c.company_logo_url,
      is_default: c.is_default,
      is_active: c.is_active,
    });
  });

  // Let's also check what surveys exist and what company_id they are linked to
  const { data: surveys, error: surveyError } = await supabase
    .from("surveys")
    .select("id, title, settings");

  if (surveyError) {
    console.error("Error fetching surveys:", surveyError);
    process.exit(1);
  }

  console.log("\n--- Surveys and settings ---");
  surveys.forEach((s) => {
    console.log({
      id: s.id,
      title: s.title,
      settings: s.settings,
    });
  });
}

checkCompanies();
