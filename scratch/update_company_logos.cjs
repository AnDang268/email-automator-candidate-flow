const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function updateLogos() {
  console.log("Updating Kiên Thành Tín logo...");
  const { data: d1, error: e1 } = await supabase
    .from("company_info")
    .update({ company_logo_url: "/logo-ktt-do.png" })
    .eq("id", "company-default-001")
    .select();
  if (e1) console.error("Error updating KTT:", e1);
  else console.log("KTT updated:", d1);

  console.log("Updating T-FLEX logo...");
  const { data: d2, error: e2 } = await supabase
    .from("company_info")
    .update({ company_logo_url: "/logo-tflex.png" })
    .eq("id", "company-default-002")
    .select();
  if (e2) console.error("Error updating TFLEX:", e2);
  else console.log("TFLEX updated:", d2);

  // Update system_settings if it exists
  try {
    console.log("Updating system_settings key ktt_logo_url...");
    const { data: d3, error: e3 } = await supabase
      .from("system_settings")
      .update({ value: "/logo-ktt-do.png" })
      .eq("key", "ktt_logo_url")
      .select();
    if (e3) console.warn("Could not update system_settings ktt_logo_url:", e3.message);
    else console.log("system_settings ktt_logo_url updated:", d3);

    console.log("Updating system_settings key tflex_logo_url...");
    const { data: d4, error: e4 } = await supabase
      .from("system_settings")
      .update({ value: "/logo-tflex.png" })
      .eq("key", "tflex_logo_url")
      .select();
    if (e4) console.warn("Could not update system_settings tflex_logo_url:", e4.message);
    else console.log("system_settings tflex_logo_url updated:", d4);
  } catch (err) {
    console.warn("system_settings update skipped or errored:", err);
  }
}

updateLogos();
